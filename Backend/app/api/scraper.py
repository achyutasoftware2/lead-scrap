
import os
import tempfile
import json
from io import BytesIO

from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from openpyxl.cell import WriteOnlyCell
from sqlalchemy import select, desc, asc, cast, func, or_, String
from app.models.scraper_log import ScraperLog
from pydantic import BaseModel, Field
from app.scraper.google_maps_scraper import GoogleMapsScraper





from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    UploadFile,
)
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.api.auth import get_current_admin
from app.services.scraper_service import ScraperService
from app.tasks.scraper_tasks import start_scraper_job_async


router = APIRouter(
    prefix="/api/scraper",
    tags=["Scraper"],
)


class StateScraperStartRequest(BaseModel):
    state: str = Field(..., min_length=2, max_length=100)
    institute_type: str = Field(default="all")


DEFAULT_SOURCES = ["osm_overpass", "google_maps"]


@router.post("/start")
def start_state_scraping(
    payload: StateScraperStartRequest,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """
    Start automated multi-source scraping for a selected Indian state.
    """
    state = payload.state.strip()
    if not state:
        raise HTTPException(status_code=400, detail="State is required.")

    # Prevent accidental duplicate simultaneous jobs for the same state
    active_job = db.scalar(
        select(ScraperLog).where(
            ScraperLog.state == state,
            ScraperLog.status.in_(["pending", "running"]),
        )
    )
    if active_job:
        raise HTTPException(
            status_code=409,
            detail=f"A scraping job (#{active_job.id}) is already running for {state}.",
        )

    log = ScraperLog(
        admin_id=current_admin.id,
        state=state,
        district="All",
        city="All",
        institute_type=payload.institute_type,
        selected_sources=DEFAULT_SOURCES,
        status="pending",
    )
    db.add(log)
    db.commit()
    db.refresh(log)

    start_scraper_job_async(log.id)

    return {
        "message": f"Scraping job started for {state}.",
        "job_id": log.id,
        "state": log.state,
        "status": log.status,
        "selected_sources": log.selected_sources,
    }


@router.get("/status")
def get_latest_scraper_status(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """
    Get the most recent scraper job status.
    """
    log = db.scalar(select(ScraperLog).order_by(desc(ScraperLog.id)).limit(1))
    if not log:
        return {"active": False, "job": None}

    return {
        "active": log.status in ("pending", "running"),
        "job": {
            "job_id": log.id,
            "state": log.state,
            "status": log.status,
            "selected_sources": log.selected_sources,
            "total_discovered": log.total_discovered,
            "total_processed": log.total_processed,
            "new_leads": log.new_leads,
            "duplicate_leads": log.duplicate_leads,
            "updated_leads": log.updated_leads,
            "failed_records": log.failed_records,
            "source_results": log.source_results,
            "error_message": log.error_message,
            "started_at": log.started_at,
            "completed_at": log.completed_at,
        },
    }
class GooglePlacesPreviewRequest(BaseModel):

    state: str = Field(..., min_length=2)
    district: str = Field(..., min_length=2)
    city: str = Field(..., min_length=2)

    institute_type: str = "all"

    max_pages: int = Field(default=1, ge=1, le=3)

@router.post("/import-csv")
async def import_csv(
    source: str = Form(...),
    state: str = Form(...),
    district: str = Form(...),
    city: str = Form(""),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """
    Upload authorized AISHE or UDISE CSV and import institute records.
    """

    source = source.strip().lower()
    print("DEBUG SOURCE:", repr(source))

    if source not in ["aishe", "udise"]:
        raise HTTPException(
            status_code=400,
            detail="Only AISHE and UDISE CSV imports are supported.",
        )

    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a valid CSV file.",
        )

    if not state.strip() or not district.strip():
        raise HTTPException(
            status_code=400,
            detail="State and district are required.",
        )

    temp_path = None

    try:
        content = await file.read(10 * 1024 * 1024 + 1)

        if len(content) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="CSV file must not exceed 10 MB.",
            )

        if not content:
            raise HTTPException(
                status_code=400,
                detail="Uploaded CSV file is empty.",
            )

        with tempfile.NamedTemporaryFile(
            mode="wb",
            suffix=".csv",
            delete=False,
        ) as temp_file:
            temp_file.write(content)
            temp_path = temp_file.name
        import csv

        with open(temp_path, "r", encoding="utf-8-sig", newline="") as f:
            reader = csv.reader(f)
            uploaded_headers = next(reader, [])

        print("UPLOADED FILE:", file.filename)
        print("UPLOADED HEADERS:", uploaded_headers)

        result = ScraperService.import_csv(
            db=db,
            file_path=temp_path,
            source=source,
            state=state.strip(),
            district=district.strip(),
            city=city.strip(),
            admin_id=current_admin.id,
        )

        return {
            "success": True,
            "message": "CSV import completed successfully.",
            "data": result,
        }

    except HTTPException:
        raise

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail=f"CSV import failed: {str(exc)}",
        )

    finally:
        if temp_path and os.path.exists(temp_path):
            os.remove(temp_path)

        await file.close()


@router.get("/history")
def get_scraper_history(
    skip: int = 0,
    limit: int = 10,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """
    Get recent scraper job history.
    """

    if skip < 0:
        raise HTTPException(
            status_code=400,
            detail="Skip cannot be negative.",
        )

    if limit < 1 or limit > 100:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 100.",
        )

    statement = (
        select(ScraperLog)
        .order_by(desc(ScraperLog.created_at))
        .offset(skip)
        .limit(limit)
    )

    logs = db.scalars(statement).all()

    total = db.scalar(
        select(func.count()).select_from(ScraperLog)
    )

    return {
        "total": total or 0,
        "skip": skip,
        "limit": limit,
        "items": [
            {
                "job_id": log.id,
                "state": log.state,
                "district": log.district,
                "city": log.city,
                "institute_type": log.institute_type,
                "selected_sources": log.selected_sources,
                "status": log.status,
                "total_discovered": log.total_discovered,
                "total_processed": log.total_processed,
                "new_leads": log.new_leads,
                "duplicate_leads": log.duplicate_leads,
                "updated_leads": log.updated_leads,
                "failed_records": log.failed_records,
                "error_message": log.error_message,
                "created_at": log.created_at,
                "started_at": log.started_at,
                "completed_at": log.completed_at,
            }
            for log in logs
        ],
    }


@router.get("/history/table")
def get_scraper_history_table(
    draw: int = Query(default=0, ge=0),
    start: int = Query(default=0, ge=0),
    length: int = Query(default=10, ge=1, le=100),
    search_value: str = Query(default="", alias="search[value]", max_length=200),
    order_column: int = Query(default=0, alias="order[0][column]", ge=0, le=7),
    order_direction: str = Query(default="desc", alias="order[0][dir]"),
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """Return a server-side page in the format expected by DataTables."""
    if order_direction not in ("asc", "desc"):
        raise HTTPException(status_code=400, detail="Invalid sort direction.")

    total = db.scalar(select(func.count()).select_from(ScraperLog)) or 0
    filters = []
    if search_value.strip():
        search_pattern = f"%{search_value.strip()}%"
        filters.append(
            or_(
                ScraperLog.state.ilike(search_pattern),
                ScraperLog.district.ilike(search_pattern),
                ScraperLog.city.ilike(search_pattern),
                ScraperLog.institute_type.ilike(search_pattern),
                ScraperLog.status.ilike(search_pattern),
                cast(ScraperLog.id, String).ilike(search_pattern),
                cast(ScraperLog.total_discovered, String).ilike(search_pattern),
                cast(ScraperLog.new_leads, String).ilike(search_pattern),
                cast(ScraperLog.duplicate_leads, String).ilike(search_pattern),
                cast(ScraperLog.failed_records, String).ilike(search_pattern),
            )
        )

    filtered_statement = select(ScraperLog)
    if filters:
        filtered_statement = filtered_statement.where(*filters)
        filtered_total = db.scalar(
            select(func.count()).select_from(ScraperLog).where(*filters)
        ) or 0
    else:
        filtered_total = total

    sortable_columns = {
        0: ScraperLog.id,
        1: ScraperLog.state,
        2: ScraperLog.status,
        3: ScraperLog.total_discovered,
        4: ScraperLog.new_leads,
        5: ScraperLog.duplicate_leads,
        6: ScraperLog.failed_records,
    }
    sort_column = sortable_columns.get(order_column, ScraperLog.created_at)
    sort_expression = asc(sort_column) if order_direction == "asc" else desc(sort_column)
    statement = (
        filtered_statement
        .order_by(sort_expression, desc(ScraperLog.id))
        .offset(start)
        .limit(length)
    )
    logs = db.scalars(statement).all()

    return {
        "draw": draw,
        "recordsTotal": total,
        "recordsFiltered": filtered_total,
        "data": [
            {
                "job_id": log.id,
                "state": log.state,
                "status": log.status,
                "total_discovered": log.total_discovered,
                "new_leads": log.new_leads,
                "duplicate_leads": log.duplicate_leads,
                "failed_records": log.failed_records,
            }
            for log in logs
        ],
    }


@router.get("/history/export")
def export_scraper_history(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """Export all scraper jobs as an Excel workbook."""
    workbook = Workbook(write_only=True)
    worksheet = workbook.create_sheet("Scraper History")
    headers = [
        "Job ID",
        "State",
        "District",
        "City",
        "Institute Type",
        "Selected Sources",
        "Status",
        "Total Discovered",
        "Total Processed",
        "New Leads",
        "Duplicate Leads",
        "Updated Leads",
        "Failed Records",
        "Source Results",
        "Error Message",
        "Created At",
        "Started At",
        "Completed At",
    ]
    worksheet.append(headers)

    def excel_text(value):
        if value is None:
            return ""
        cell = WriteOnlyCell(worksheet, value=str(value))
        cell.data_type = "s"
        return cell

    logs = db.scalars(
        select(ScraperLog).order_by(desc(ScraperLog.created_at))
    ).yield_per(500)

    for log in logs:
        worksheet.append([
            log.id,
            excel_text(log.state),
            excel_text(log.district),
            excel_text(log.city),
            excel_text(log.institute_type),
            excel_text(", ".join(log.selected_sources or [])),
            excel_text(log.status),
            log.total_discovered,
            log.total_processed,
            log.new_leads,
            log.duplicate_leads,
            log.updated_leads,
            log.failed_records,
            excel_text(json.dumps(log.source_results, ensure_ascii=False) if log.source_results else ""),
            excel_text(log.error_message),
            excel_text(log.created_at.isoformat() if log.created_at else ""),
            excel_text(log.started_at.isoformat() if log.started_at else ""),
            excel_text(log.completed_at.isoformat() if log.completed_at else ""),
        ])

    output = BytesIO()
    workbook.save(output)
    output.seek(0)

    return StreamingResponse(
        output,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="scraper-history.xlsx"'},
    )


@router.get("/history/{job_id}")
def get_scraper_job_details(
    job_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    """
    Get details of a particular scraper job.
    """

    log = db.get(ScraperLog, job_id)

    if not log:
        raise HTTPException(
            status_code=404,
            detail="Scraper job not found.",
        )

    return {
        "job_id": log.id,
        "state": log.state,
        "district": log.district,
        "city": log.city,
        "institute_type": log.institute_type,
        "selected_sources": log.selected_sources,
        "status": log.status,
        "total_discovered": log.total_discovered,
        "total_processed": log.total_processed,
        "new_leads": log.new_leads,
        "duplicate_leads": log.duplicate_leads,
        "updated_leads": log.updated_leads,
        "failed_records": log.failed_records,
        "source_results": log.source_results,
        "error_message": log.error_message,
        "created_at": log.created_at,
        "started_at": log.started_at,
        "completed_at": log.completed_at,
    }


@router.post("/google-places-preview")
def google_places_preview(
    payload: GooglePlacesPreviewRequest,
    current_admin=Depends(get_current_admin),
):

    if payload.institute_type not in [
        "school",
        "college",
        "coaching",
        "all",
    ]:
        raise HTTPException(
            status_code=400,
            detail="Invalid institute type.",
        )

    try:

        scraper = GoogleMapsScraper()

        results = scraper.search_places(
            state=payload.state.strip(),
            district=payload.district.strip(),
            city=payload.city.strip(),
            institute_type=payload.institute_type,
            max_pages=payload.max_pages,
        )

        return {
            "success": True,
            "message": "Google Places preview completed.",
            "total_results": len(results),
            "source": "Google Places API",
            "storage_note": (
                "Temporary preview only. "
                "Do not export or permanently store Google Places content."
            ),
            "attribution": "Google Maps",
            "data": results,
        }

    except ValueError as exc:

        raise HTTPException(
            status_code=400,
            detail=str(exc),
        )

    except RuntimeError as exc:

        raise HTTPException(
            status_code=502,
            detail=str(exc),
        )

    except Exception:

        raise HTTPException(
            status_code=500,
            detail="Google Places preview failed.",
        )