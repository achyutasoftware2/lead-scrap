
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.api.auth import get_current_admin
from app.models.admin import Admin
from app.models.institute import Institute
from app.models.lead_activity import LeadActivity

from app.schemas.institute import (
    InstituteCreate,
    InstituteUpdate,
    InstituteResponse
)

from app.services.institute_service import (
    create_institute,
    get_institute_by_id,
    get_all_institutes,
    update_institute,
    delete_institute
)


router = APIRouter(
    prefix="/api/institutes",
    tags=["Institute Management"]
)


class StatusUpdateRequest(BaseModel):
    lead_status: str
    note: Optional[str] = None
    followup_type: Optional[str] = None
    followup_at: Optional[str] = None


@router.get("/my-leads")
def get_my_assigned_leads(
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    leads = db.scalars(
        select(Institute)
        .where(Institute.assigned_to_id == current_admin.id)
        .order_by(Institute.id.desc())
    ).all()
    lead_ids = [l.id for l in leads]
    latest_notes: dict[int, str | None] = {}
    if lead_ids:
        acts = db.scalars(
            select(LeadActivity)
            .where(LeadActivity.institute_id.in_(lead_ids), LeadActivity.note.is_not(None))
            .order_by(LeadActivity.id.desc())
        ).all()
        for a in acts:
            if a.institute_id not in latest_notes:
                latest_notes[a.institute_id] = a.note

    return {
        "total": len(leads),
        "data": [
            {
                "id": l.id,
                "institute_name": l.institute_name,
                "institute_type": l.institute_type,
                "state": l.state,
                "city": l.city,
                "phone": l.phone,
                "website": l.website,
                "lead_status": l.lead_status,
                "lead_priority": l.lead_priority,
                "latest_followup": latest_notes.get(l.id),
            }
            for l in leads
        ],
    }


@router.patch("/{institute_id}/status")
def update_lead_status_with_activity(
    institute_id: int,
    payload: StatusUpdateRequest,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    lead = db.get(Institute, institute_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found.")

    if getattr(current_admin, "role", "admin") == "user" and lead.assigned_to_id != current_admin.id:
        raise HTTPException(status_code=403, detail="You can only update leads assigned to you.")

    old_status = lead.lead_status
    lead.lead_status = payload.lead_status
    details = []
    if payload.followup_type:
        details.append(f"Type: {payload.followup_type}")
    if payload.followup_at:
        details.append(f"At: {payload.followup_at}")
    if payload.note:
        details.append(payload.note)
    full_note = " | ".join(details) if details else None

    db.add(LeadActivity(
        institute_id=lead.id,
        user_id=current_admin.id,
        old_status=old_status,
        new_status=payload.lead_status,
        note=full_note,
    ))
    db.commit()
    return {"message": "Status updated.", "id": lead.id, "lead_status": lead.lead_status}


# Create Institute
@router.post(
    "",
    response_model=InstituteResponse,
    status_code=status.HTTP_201_CREATED
)
def add_institute(
    institute_data: InstituteCreate,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    try:
        return create_institute(db, institute_data)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error)
        )


# Get All Institutes with Search and Filters
@router.get("")
def list_institutes(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),

    search: Optional[str] = None,
    institute_type: Optional[str] = None,
    state: Optional[str] = None,
    district: Optional[str] = None,
    lead_status: Optional[str] = None,
    lead_priority: Optional[str] = None,

    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    result = get_all_institutes(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        institute_type=institute_type,
        state=state,
        district=district,
        lead_status=lead_status,
        lead_priority=lead_priority
    )
    items = result.get("data") or []
    lead_ids = [item.id if hasattr(item, "id") else item.get("id") for item in items]
    latest_notes: dict[int, str | None] = {}
    if lead_ids:
        acts = db.scalars(
            select(LeadActivity)
            .where(LeadActivity.institute_id.in_(lead_ids), LeadActivity.note.is_not(None))
            .order_by(LeadActivity.id.desc())
        ).all()
        for a in acts:
            if a.institute_id not in latest_notes:
                latest_notes[a.institute_id] = a.note

    enriched = []
    for item in items:
        if hasattr(item, "__dict__"):
            d = {c.name: getattr(item, c.name) for c in item.__table__.columns}
        else:
            d = dict(item)
        d["latest_followup"] = latest_notes.get(d["id"])
        enriched.append(d)

    result["data"] = enriched
    return result


@router.get("/table")
def list_institutes_for_table(
    draw: int = Query(default=0, ge=0),
    start: int = Query(default=0, ge=0),
    length: int = Query(default=10, ge=1, le=100),
    search_value: str = Query(default="", alias="search[value]", max_length=200),
    order_column: int = Query(default=0, alias="order[0][column]", ge=0, le=7),
    order_direction: str = Query(default="asc", alias="order[0][dir]"),
    institute_type: Optional[str] = None,
    lead_status: Optional[str] = None,
    lead_priority: Optional[str] = None,
    assigned_to_id: Optional[int] = None,
    followup_date: Optional[str] = None,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin),
):
    if order_direction not in ("asc", "desc"):
        raise HTTPException(status_code=400, detail="Invalid sort direction.")

    sort_columns = {
        0: "institute_name",
        1: "institute_type",
        2: "city",
        3: "phone",
        4: "email",
        5: "lead_priority",
        6: "lead_status",
    }
    result = get_all_institutes(
        db=db,
        skip=start,
        limit=length,
        search=search_value.strip() or None,
        institute_type=institute_type,
        lead_status=lead_status,
        lead_priority=lead_priority,
        sort_by=sort_columns.get(order_column, "created_at"),
        sort_direction=order_direction,
    )
    users_list = db.scalars(select(Admin)).all()
    user_map = {u.id: u.username for u in users_list}
    rows = result.get("data") or []
    lead_ids = [item.id if hasattr(item, "id") else item.get("id") for item in rows]
    latest_notes: dict[int, str | None] = {}
    if lead_ids:
        acts = db.scalars(
            select(LeadActivity)
            .where(LeadActivity.institute_id.in_(lead_ids), LeadActivity.note.is_not(None))
            .order_by(LeadActivity.id.desc())
        ).all()
        for a in acts:
            if a.institute_id not in latest_notes:
                latest_notes[a.institute_id] = a.note

    enriched_rows = []
    for item in rows:
        d = {c.name: getattr(item, c.name) for c in item.__table__.columns} if hasattr(item, "__table__") else dict(item)
        if assigned_to_id is not None and d.get("assigned_to_id") != assigned_to_id:
            continue
        note_val = latest_notes.get(d["id"])
        if followup_date and (not note_val or f"At: {followup_date}" not in note_val):
            continue
        d["assigned_username"] = user_map.get(d.get("assigned_to_id"))
        d["latest_followup"] = note_val
        enriched_rows.append(d)

    return {
        "draw": draw,
        "recordsTotal": result["records_total"],
        "recordsFiltered": len(enriched_rows) if (assigned_to_id is not None or followup_date) else result["total"],
        "data": enriched_rows,
    }


# Get Institute by ID
@router.get(
    "/{institute_id}",
    response_model=InstituteResponse
)
def get_institute(
    institute_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    institute = get_institute_by_id(db, institute_id)

    if not institute:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Institute not found"
        )

    latest_act = db.scalar(
        select(LeadActivity)
        .where(LeadActivity.institute_id == institute.id, LeadActivity.note.is_not(None))
        .order_by(LeadActivity.id.desc())
        .limit(1)
    )
    data = {c.name: getattr(institute, c.name) for c in institute.__table__.columns}
    data["latest_followup"] = latest_act.note if latest_act else None
    return data


# Update Institute
@router.put(
    "/{institute_id}",
    response_model=InstituteResponse
)
def edit_institute(
    institute_id: int,
    institute_data: InstituteUpdate,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    try:
        institute = update_institute(
            db,
            institute_id,
            institute_data
        )

        if not institute:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Institute not found"
            )

        return institute

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=str(error)
        )


# Delete Institute
@router.delete("/{institute_id}")
def remove_institute(
    institute_id: int,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    deleted = delete_institute(db, institute_id)

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Institute not found"
        )

    return {
        "message": "Institute deleted successfully"
    }
