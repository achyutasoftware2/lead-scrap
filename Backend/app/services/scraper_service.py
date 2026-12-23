
import logging
from datetime import datetime, timezone
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.institute import Institute
from app.models.institute_source import InstituteSource
from app.models.scraper_log import ScraperLog

from app.scraper.data_cleaner import DataCleaner
from app.scraper.aishe_scraper import AISHEScraper
from app.scraper.udise_scraper import UDISEScraper
from app.services.duplicate_detector import DuplicateDetector
from app.services.scoring_service import LeadScoringService
from app.services.distribution_service import distribute_unassigned_leads_equally


class ScraperService:

    @staticmethod
    def process_records(db: Session, records: list[dict]) -> dict:

        cleaned_records, rejected_count = DataCleaner.clean_records(records)

        new_leads = 0
        duplicate_leads = 0
        updated_leads = 0
        failed_records = 0
        missing_phone_count = 0

        for record in cleaned_records:
            if not record.get("phone"):
                rejected_count += 1
                missing_phone_count += 1
                continue
            try:
                # 1. Check exact source_name + source_record_id
                statement = select(Institute).where(
                    Institute.source_name == record["source_name"],
                    Institute.source_record_id == record["source_record_id"],
                )
                existing = db.scalar(statement)

                if existing:
                    duplicate_leads += 1
                    continue

                # 2. Cross-source duplicate detection
                matched, match_type = DuplicateDetector.find_match(db, record)
                if matched and match_type == "exact":
                    # Preserve source provenance in institute_sources
                    src_exists = db.scalar(
                        select(InstituteSource).where(
                            InstituteSource.source_name == record["source_name"],
                            InstituteSource.source_record_id == record["source_record_id"],
                        )
                    )
                    if not src_exists:
                        db.add(InstituteSource(
                            institute_id=matched.id,
                            source_name=record["source_name"],
                            source_record_id=record["source_record_id"],
                            source_url=record.get("source_url"),
                        ))
                    # Enrich missing fields without overwriting existing good data
                    changed = False
                    for field in ("phone", "email", "website", "address", "pincode", "board_or_affiliation"):
                        if not getattr(matched, field) and record.get(field):
                            setattr(matched, field, record[field])
                            changed = True
                    if changed:
                        updated_leads += 1
                    else:
                        duplicate_leads += 1
                    continue

                # 3. Calculate automatic lead score & priority
                score, priority = LeadScoringService.calculate_score(record)

                with db.begin_nested():
                    institute = Institute(
                        institute_name=record["institute_name"],
                        institute_type=record["institute_type"],
                        category=record.get("category"),
                        board_or_affiliation=record.get("board_or_affiliation"),
                        state=record.get("state"),
                        district=record.get("district"),
                        city=record.get("city"),
                        address=record.get("address"),
                        pincode=record.get("pincode"),
                        phone=record.get("phone"),
                        email=record.get("email"),
                        website=record.get("website"),
                        contact_person=record.get("contact_person"),
                        designation=record.get("designation"),
                        lead_score=score,
                        lead_priority=priority,
                        lead_status=record.get("lead_status", "new"),
                        source_name=record.get("source_name"),
                        source_record_id=record.get("source_record_id"),
                        source_url=record.get("source_url"),
                        is_verified=record.get("is_verified", False),
                        needs_review=(match_type == "likely"),
                        student_count=record.get("student_count"),
                        staff_count=record.get("staff_count"),
                        branch_count=record.get("branch_count"),
                        establishment_year=record.get("establishment_year"),
                        department_count=record.get("department_count"),
                        courses_offered=record.get("courses_offered"),
                        admission_status=record.get("admission_status"),
                        hostel_available=record.get("hostel_available"),
                        has_website=record.get("has_website") if record.get("has_website") is not None else bool(record.get("website")),
                        has_online_admission=record.get("has_online_admission"),
                        has_student_portal=record.get("has_student_portal"),
                        has_parent_portal=record.get("has_parent_portal"),
                        has_online_fee_payment=record.get("has_online_fee_payment"),
                        has_management_software=record.get("has_management_software"),
                        existing_software_name=record.get("existing_software_name"),
                        website_last_updated=record.get("website_last_updated"),
                    )

                    db.add(institute)
                    db.flush()

                    db.add(InstituteSource(
                        institute_id=institute.id,
                        source_name=record["source_name"],
                        source_record_id=record["source_record_id"],
                        source_url=record.get("source_url"),
                    ))

                new_leads += 1

            except IntegrityError:
                duplicate_leads += 1

            except Exception as exc:
                logging.getLogger("erp.scraper").exception("[ScraperService] Failed record %s: %s", record.get("institute_name"), exc)
                failed_records += 1

        db.commit()

        if new_leads > 0:
            distribute_unassigned_leads_equally(db)

        return {
            "total_discovered": len(records),
            "total_processed": len(cleaned_records),
            "new_leads": new_leads,
            "duplicate_leads": duplicate_leads,
            "updated_leads": updated_leads,
            "failed_records": failed_records + rejected_count,
            "rejected_records": rejected_count,
            "rejection_reasons": {
                "missing_phone": missing_phone_count,
                "invalid_or_incomplete": rejected_count - missing_phone_count,
                "db_error": failed_records,
            },
        }

    @staticmethod
    def import_csv(
        db: Session,
        file_path: str,
        source: str,
        state: str,
        district: str,
        city: str = "",
        admin_id: int | None = None,
    ) -> dict:

        source = source.strip().lower()

        importers = {
            "aishe": AISHEScraper,
            "udise": UDISEScraper,
        }

        if source not in importers:
            raise ValueError("Only AISHE and UDISE CSV imports are supported.")

        institute_type = "college" if source == "aishe" else "school"

        # Create scraping history
        log = ScraperLog(
            admin_id=admin_id,
            state=state,
            district=district,
            city=city or district,
            institute_type=institute_type,
            selected_sources=[source],
            status="running",
            started_at=datetime.now(timezone.utc),
        )

        db.add(log)
        db.commit()

        if new_leads > 0:
            distribute_unassigned_leads_equally(db)
        db.refresh(log)

        try:
            importer = importers[source]()

            records = importer.import_csv(
                file_path=file_path,
                state=state,
                district=district,
                city=city,
            )

            result = ScraperService.process_records(db, records)

            log.status = "completed"
            log.total_discovered = result["total_discovered"]
            log.total_processed = result["total_processed"]
            log.new_leads = result["new_leads"]
            log.duplicate_leads = result["duplicate_leads"]
            log.updated_leads = result["updated_leads"]
            log.failed_records = result["failed_records"]
            log.source_results = {source: result}
            log.completed_at = datetime.now(timezone.utc)

            db.commit()

            return {
                "job_id": log.id,
                "source": source,
                "status": log.status,
                **result,
            }

        except Exception as exc:
            db.rollback()

            failed_log = db.get(ScraperLog, log.id)

            if failed_log:
                failed_log.status = "failed"
                failed_log.error_message = str(exc)
                failed_log.completed_at = datetime.now(timezone.utc)
                db.commit()

        if new_leads > 0:
            distribute_unassigned_leads_equally(db)

            raise

    @staticmethod
    def scrape_from_datasets(
        db: Session,
        state: str,
        district: str,
        city: str = "",
        institute_type: str = "all",
        selected_sources: list[str] | None = None,
        admin_id: int | None = None,
    ) -> dict:

        state = state.strip()
        district = district.strip()
        city = city.strip()

        institute_type = institute_type.strip().lower()

        selected_sources = selected_sources or []

        valid_sources = {"aishe", "udise"}

        if not selected_sources:
            raise ValueError("Select at least one source.")

        if not set(selected_sources).issubset(valid_sources):
            raise ValueError("Only AISHE and UDISE datasets are currently supported.")

        if institute_type not in {"school", "college", "coaching", "all"}:
            raise ValueError("Invalid institute type.")

        if "aishe" in selected_sources and institute_type not in {"college", "all"}:
            raise ValueError("AISHE supports college scraping only.")

        if "udise" in selected_sources and institute_type not in {"school", "all"}:
            raise ValueError("UDISE supports school scraping only.")

        dataset_dir = (
            Path(__file__).resolve().parents[2]
            / "data"
            / "datasets"
        )

        importers = {
            "aishe": (AISHEScraper, "aishe.csv", "college"),
            "udise": (UDISEScraper, "udise.csv", "school"),
        }

        log = ScraperLog(
            admin_id=admin_id,
            state=state,
            district=district,
            city=city or district,
            institute_type=institute_type,
            selected_sources=selected_sources,
            status="running",
            started_at=datetime.now(timezone.utc),
        )

        db.add(log)
        db.commit()

        if new_leads > 0:
            distribute_unassigned_leads_equally(db)
        db.refresh(log)

        source_results = {}
        all_records = []

        try:
            for source in selected_sources:

                importer_class, filename, source_type = importers[source]

                if institute_type not in {"all", source_type}:
                    continue

                file_path = dataset_dir / filename

                if not file_path.exists():
                    raise FileNotFoundError(
                        f"{source.upper()} dataset not found: {file_path}"
                    )

                importer = importer_class()

                records = importer.import_csv(
                    file_path=str(file_path),
                    state=state,
                    district=district,
                    city=city,
                )

                all_records.extend(records)

                source_results[source] = {
                    "total_discovered": len(records),
                }

            result = ScraperService.process_records(
                db,
                all_records
            )

            log.status = "completed"
            log.total_discovered = result["total_discovered"]
            log.total_processed = result["total_processed"]
            log.new_leads = result["new_leads"]
            log.duplicate_leads = result["duplicate_leads"]
            log.updated_leads = result["updated_leads"]
            log.failed_records = result["failed_records"]
            log.source_results = {
                "sources": source_results,
                "combined": result,
            }
            log.completed_at = datetime.now(timezone.utc)

            db.commit()

            return {
                "job_id": log.id,
                "status": log.status,
                "state": state,
                "district": district,
                "city": city,
                "institute_type": institute_type,
                "selected_sources": selected_sources,
                **result,
            }

        except Exception as exc:
            db.rollback()

            failed_log = db.get(ScraperLog, log.id)

            if failed_log:
                failed_log.status = "failed"
                failed_log.error_message = str(exc)
                failed_log.completed_at = datetime.now(timezone.utc)
                db.commit()

        if new_leads > 0:
            distribute_unassigned_leads_equally(db)

            raise
