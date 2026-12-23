from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.admin import Admin
from app.models.institute import Institute


def distribute_unassigned_leads_equally(db: Session) -> int:
    """
    Distributes all unassigned leads (assigned_to_id IS NULL) equally
    among active users (role == 'user') in pure round-robin order.
    """
    users = db.scalars(
        select(Admin).where(Admin.role == "user", Admin.is_active == True).order_by(Admin.id)
    ).all()

    if not users:
        return 0

    unassigned = db.scalars(
        select(Institute).where(Institute.assigned_to_id.is_(None)).order_by(Institute.id)
    ).all()

    if not unassigned:
        return 0

    for idx, lead in enumerate(unassigned):
        lead.assigned_to_id = users[idx % len(users)].id

    db.commit()
    return len(unassigned)
