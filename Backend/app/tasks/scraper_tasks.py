import logging
import threading
from datetime import datetime, timezone
from pathlib import Path

from app.database.connection import SessionLocal
from app.models.scraper_log import ScraperLog
from app.scraper.aishe_scraper import AISHEScraper
from app.scraper.cbse_saras_scraper import CBSESARASScraper
from app.scraper.google_maps_scraper import GoogleMapsScraper
from app.scraper.osm_overpass_scraper import OSMOverpassScraper
from app.scraper.udise_scraper import UDISEScraper
from app.services.scraper_service import ScraperService

logger = logging.getLogger("erp.scraper")
DATA_DIR = Path(__file__).resolve().parents[2] / "data"


def _run_source_for_state(source: str, state: str) -> tuple[list[dict], str | None]:
    """
    Runs a single permitted source for the given state.
    Returns (records, error_message).
    """
    try:
        if source == "osm_overpass":
            records = OSMOverpassScraper().discover_by_state(state=state, institute_type="all", limit=120)
            return records, None

        if source == "google_maps":
            raw_records = GoogleMapsScraper().search_places(
                state=state,
                district=state,
                city=state,
                institute_type="all",
                max_pages=1,
            )
            normalized = []
            for r in raw_records:
                normalized.append({
                    "institute_name": r.get("institute_name") or r.get("name"),
                    "institute_type": r.get("institute_type") or "school",
                    "state": r.get("state") or state,
                    "district": r.get("district") or state,
                    "city": r.get("city"),
                    "address": r.get("address") or r.get("formatted_address"),
                    "phone": r.get("phone"),
                    "website": r.get("website"),
                    "source_name": "google_maps",
                    "source_record_id": r.get("source_record_id") or r.get("place_id"),
                    "source_url": r.get("source_url"),
                    "is_verified": True,
                })
            return normalized, None

        if source in ("udise", "aishe", "cbse_saras"):
            if not DATA_DIR.exists():
                return [], f"Authorized dataset directory not found: {DATA_DIR}"

            matching_files = list(DATA_DIR.rglob(f"*{source}*.csv"))
            logger.info("[Scraper] Source=%s State=%s MatchedFiles=%s", source, state, [str(f) for f in matching_files])
            if not matching_files:
                return [], f"No authorized {source.upper()} CSV dataset found in Backend/data/"

            all_records: list[dict] = []
            for file_path in matching_files:
                if source == "udise":
                    all_records.extend(UDISEScraper().import_csv(str(file_path), state=state, district=""))
                elif source == "aishe":
                    all_records.extend(AISHEScraper().import_csv(str(file_path), state=state, district=""))
                elif source == "cbse_saras":
                    all_records.extend(CBSESARASScraper().import_csv(str(file_path), state=state, district=""))
            logger.info("[Scraper] Source=%s ExtractedRecords=%d", source, len(all_records))
            return all_records, None

        if source == "justdial":
            return [], "Justdial automated scraping is disabled (requires explicit authorization/API)."

        return [], f"Source '{source}' is not configured for persistent CRM storage."
    except Exception as exc:
        logger.exception("[Scraper] Source=%s failed with error: %s", source, exc)
        return [], str(exc)


def execute_scraper_job(job_id: int) -> None:
    """
    Background worker that executes a ScraperLog job across all selected sources.
    Updates job status and source-wise results in MySQL.
    """
    db = SessionLocal()
    try:
        log = db.get(ScraperLog, job_id)
        if not log:
            return

        log.status = "running"
        log.started_at = datetime.now(timezone.utc)
        db.commit()

        total_discovered = 0
        total_processed = 0
        new_leads = 0
        duplicate_leads = 0
        updated_leads = 0
        failed_records = 0
        source_results: dict = {}

        for source in log.selected_sources:
            records, err = _run_source_for_state(source, log.state)
            if err:
                source_results[source] = {
                    "status": "failed",
                    "error": err,
                    "discovered": 0,
                    "new_leads": 0,
                    "duplicate_leads": 0,
                }
                continue

            stats = ScraperService.process_records(db, records)
            total_discovered += stats["total_discovered"]
            total_processed += stats["total_processed"]
            new_leads += stats["new_leads"]
            duplicate_leads += stats["duplicate_leads"]
            updated_leads += stats["updated_leads"]
            failed_records += stats["failed_records"]

            source_results[source] = {
                "status": "completed",
                **stats,
            }

        log.total_discovered = total_discovered
        log.total_processed = total_processed
        log.new_leads = new_leads
        log.duplicate_leads = duplicate_leads
        log.updated_leads = updated_leads
        log.failed_records = failed_records
        log.source_results = source_results
        log.status = "completed"
        log.completed_at = datetime.now(timezone.utc)
        db.commit()

    except Exception as exc:
        db.rollback()
        log = db.get(ScraperLog, job_id)
        if log:
            log.status = "failed"
            log.error_message = str(exc)
            log.completed_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        db.close()


def start_scraper_job_async(job_id: int) -> None:
    """Launch scraper job in a daemon thread so FastAPI returns immediately."""
    thread = threading.Thread(target=execute_scraper_job, args=(job_id,), daemon=True)
    thread.start()
