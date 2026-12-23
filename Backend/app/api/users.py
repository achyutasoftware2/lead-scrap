from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, func, desc
from sqlalchemy.orm import Session

from app.api.auth import get_current_admin
from app.core.security import hash_password
from app.database.connection import get_db
from app.models.admin import Admin
from app.models.institute import Institute
from app.models.lead_activity import LeadActivity
from app.services.distribution_service import distribute_unassigned_leads_equally

router = APIRouter(prefix="/api/users", tags=["Users"])


class CreateUserRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


def _require_admin(current_admin: Admin):
    role = (getattr(current_admin, "role", None) or "admin").strip().lower()
    if role == "user":
        raise HTTPException(status_code=403, detail="Admin access required.")


@router.get("")
def list_users(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    users = db.scalars(select(Admin).where(Admin.role == "user").order_by(desc(Admin.id))).all()
    result = []
    for u in users:
        assigned_count = db.scalar(
            select(func.count(Institute.id)).where(Institute.assigned_to_id == u.id)
        ) or 0
        result.append({
            "id": u.id,
            "username": u.username,
            "email": u.email,
            "is_active": u.is_active,
            "assigned_leads": assigned_count,
            "created_at": u.created_at,
        })
    return {"users": result}


@router.post("")
def create_user(
    payload: CreateUserRequest,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    existing = db.scalar(
        select(Admin).where(
            (Admin.username == payload.username.strip()) | (Admin.email == payload.email.strip().lower())
        )
    )
    if existing:
        raise HTTPException(status_code=400, detail="Username or email already exists.")

    user = Admin(
        username=payload.username.strip(),
        email=payload.email.strip().lower(),
        hashed_password=hash_password(payload.password),
        role="user",
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    distributed = distribute_unassigned_leads_equally(db)

    return {
        "message": "User created successfully.",
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "role": user.role,
        },
        "newly_distributed_leads": distributed,
    }


@router.post("/distribute-leads")
def trigger_distribution(
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    count = distribute_unassigned_leads_equally(db)
    return {"message": f"Distributed {count} unassigned leads equally.", "distributed": count}


@router.get("/activities")
def list_user_activities(
    limit: int = 30,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    rows = db.execute(
        select(LeadActivity, Institute.institute_name, Admin.username)
        .join(Institute, LeadActivity.institute_id == Institute.id)
        .outerjoin(Admin, LeadActivity.user_id == Admin.id)
        .order_by(desc(LeadActivity.created_at))
        .limit(limit)
    ).all()

    return {
        "activities": [
            {
                "id": act.id,
                "institute_id": act.institute_id,
                "institute_name": inst_name,
                "username": uname or "User",
                "old_status": act.old_status,
                "new_status": act.new_status,
                "note": act.note,
                "created_at": act.created_at,
            }
            for act, inst_name, uname in rows
        ]
    }


@router.patch("/{user_id}/toggle-active")
def toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    user = db.get(Admin, user_id)
    if not user or user.role != "user":
        raise HTTPException(status_code=404, detail="User not found.")

    user.is_active = not user.is_active
    db.commit()
    return {
        "message": f"User {user.username} is now {'Active' if user.is_active else 'Inactive'}.",
        "is_active": user.is_active,
    }


@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    user = db.get(Admin, user_id)
    if not user or user.role != "user":
        raise HTTPException(status_code=404, detail="User not found.")

    db.delete(user)
    db.commit()
    redistributed = distribute_unassigned_leads_equally(db)
    return {"message": f"User {user.username} deleted. {redistributed} leads redistributed equally."}


class UpdateUserRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=100)
    email: str = Field(..., min_length=5, max_length=255)


@router.put("/{user_id}")
def update_user(
    user_id: int,
    payload: UpdateUserRequest,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    user = db.get(Admin, user_id)
    if not user or user.role != "user":
        raise HTTPException(status_code=404, detail="User not found.")

    new_username = payload.username.strip()
    new_email = payload.email.strip().lower()

    dup = db.scalar(
        select(Admin).where(
            Admin.id != user_id,
            (Admin.username == new_username) | (Admin.email == new_email),
        )
    )
    if dup:
        raise HTTPException(status_code=400, detail="Username or email already in use.")

    user.username = new_username
    user.email = new_email
    db.commit()
    return {"message": "User updated successfully."}


@router.get("/{user_id}/details")
def get_user_details(
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    user = db.get(Admin, user_id)
    if not user or user.role != "user":
        raise HTTPException(status_code=404, detail="User not found.")

    leads = db.scalars(
        select(Institute).where(Institute.assigned_to_id == user.id).order_by(desc(Institute.id))
    ).all()

    acts = db.execute(
        select(LeadActivity, Institute.institute_name)
        .join(Institute, LeadActivity.institute_id == Institute.id)
        .where(LeadActivity.user_id == user.id)
        .order_by(desc(LeadActivity.created_at))
        .limit(50)
    ).all()

    return {
        "user": {
            "id": user.id,
            "username": user.username,
            "email": user.email,
            "is_active": user.is_active,
        },
        "leads": [
            {
                "id": l.id,
                "institute_name": l.institute_name,
                "institute_type": l.institute_type,
                "state": l.state,
                "phone": l.phone,
                "lead_status": l.lead_status,
            }
            for l in leads
        ],
        "activities": [
            {
                "id": a.id,
                "institute_name": inst_name,
                "old_status": a.old_status,
                "new_status": a.new_status,
                "note": a.note,
                "created_at": a.created_at,
            }
            for a, inst_name in acts
        ],
    }


@router.get("/converted-stats")
def get_user_converted_stats(
    mode: str = "all",
    value: str = "",
    db: Session = Depends(get_db),
    current_admin: Admin = Depends(get_current_admin),
):
    _require_admin(current_admin)
    users = db.scalars(select(Admin).where(Admin.role == "user").order_by(Admin.username)).all()

    conditions = [LeadActivity.new_status == "converted"]
    if mode == "day" and value:
        start_dt = datetime.fromisoformat(value)
        end_dt = start_dt + timedelta(days=1)
        conditions.extend([LeadActivity.created_at >= start_dt, LeadActivity.created_at < end_dt])
    elif mode == "month" and value:
        year, month = map(int, value.split("-"))
        start_dt = datetime(year, month, 1)
        end_dt = datetime(year + (1 if month == 12 else 0), (1 if month == 12 else month + 1), 1)
        conditions.extend([LeadActivity.created_at >= start_dt, LeadActivity.created_at < end_dt])

    rows = db.execute(
        select(LeadActivity.user_id, func.count(LeadActivity.id))
        .where(*conditions)
        .group_by(LeadActivity.user_id)
    ).all()
    counts = {uid: cnt for uid, cnt in rows if uid is not None}

    return {
        "stats": [
            {
                "id": u.id,
                "username": u.username,
                "converted_count": counts.get(u.id, 0),
            }
            for u in users
        ]
    }
