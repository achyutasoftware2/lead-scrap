
from typing import Optional

from sqlalchemy import select, func, or_, asc, desc
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.institute import Institute
from app.schemas.institute import InstituteCreate, InstituteUpdate


def create_institute(
    db: Session,
    institute_data: InstituteCreate
):
    data = institute_data.model_dump()

    # Check duplicate source record
    if data.get("source_name") and data.get("source_record_id"):
        existing = db.scalar(
            select(Institute).where(
                Institute.source_name == data["source_name"],
                Institute.source_record_id == data["source_record_id"]
            )
        ) 

        if existing:
            raise ValueError("This institute already exists for the given source record.")

    institute = Institute(**data)

    try:
        db.add(institute)
        db.commit()
        db.refresh(institute)
        return institute

    except IntegrityError:
        db.rollback()
        raise ValueError("Duplicate institute source record found.")


def get_institute_by_id(
    db: Session,
    institute_id: int
):
    return db.scalar(
        select(Institute).where(Institute.id == institute_id)
    )


def get_all_institutes(
    db: Session,
    skip: int = 0,
    limit: int = 20,
    search: Optional[str] = None,
    institute_type: Optional[str] = None,
    state: Optional[str] = None,
    district: Optional[str] = None,
    lead_status: Optional[str] = None,
    lead_priority: Optional[str] = None,
    sort_by: str = "created_at",
    sort_direction: str = "desc",
):
    query = select(Institute)
    records_total = db.scalar(select(func.count()).select_from(Institute)) or 0

    # Search by institute name, location, phone or email
    if search and search.strip():
        search_term = f"%{search.strip()}%"

        query = query.where(
            or_(
                Institute.institute_name.ilike(search_term),
                Institute.city.ilike(search_term),
                Institute.district.ilike(search_term),
                Institute.state.ilike(search_term),
                Institute.phone.ilike(search_term),
                Institute.email.ilike(search_term)
            )
        )

    if institute_type:
        query = query.where(
            Institute.institute_type == institute_type
        )

    if state:
        query = query.where(
            Institute.state.ilike(f"%{state.strip()}%")
        )

    if district:
        query = query.where(
            Institute.district.ilike(f"%{district.strip()}%")
        )

    if lead_status:
        query = query.where(
            Institute.lead_status == lead_status
        )

    if lead_priority:
        query = query.where(
            Institute.lead_priority == lead_priority
        )

    # Total matching records before pagination
    count_query = select(func.count()).select_from(query.subquery())
    total = db.scalar(count_query) or 0

    sort_columns = {
        "created_at": Institute.created_at,
        "institute_name": Institute.institute_name,
        "institute_type": Institute.institute_type,
        "city": Institute.city,
        "phone": Institute.phone,
        "email": Institute.email,
        "lead_priority": Institute.lead_priority,
        "lead_status": Institute.lead_status,
    }
    sort_column = sort_columns.get(sort_by, Institute.created_at)
    sort_expression = asc(sort_column) if sort_direction == "asc" else desc(sort_column)

    query = (
        query
        .order_by(sort_expression, desc(Institute.id))
        .offset(skip)
        .limit(limit)
    )

    institutes = db.scalars(query).all()

    return {
        "total": total,
        "records_total": records_total,
        "skip": skip,
        "limit": limit,
        "data": institutes
    }


def update_institute(
    db: Session,
    institute_id: int,
    institute_data: InstituteUpdate
):
    institute = get_institute_by_id(db, institute_id)

    if not institute:
        return None

    update_data = institute_data.model_dump(exclude_unset=True)

    # Required fields cannot be changed to NULL
    for field in ("institute_name", "institute_type"):
        if field in update_data and update_data[field] is None:
            raise ValueError(f"{field} cannot be null.")

    for field, value in update_data.items():
        setattr(institute, field, value)

    try:
        db.commit()
        db.refresh(institute)
        return institute

    except IntegrityError:
        db.rollback()
        raise ValueError("Unable to update institute due to a duplicate record.")


def delete_institute(
    db: Session,
    institute_id: int
):
    institute = get_institute_by_id(db, institute_id)

    if not institute:
        return None

    db.delete(institute)
    db.commit()

    return True
