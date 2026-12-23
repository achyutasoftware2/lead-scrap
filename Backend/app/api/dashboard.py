
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.api.auth import get_current_admin

from app.services.dashboard_service import (
    get_dashboard_statistics
)


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard"]
)


@router.get("/stats")
def dashboard_stats(
    start_date: str | None = None,
    end_date: str | None = None,
    db: Session = Depends(get_db),
    current_admin=Depends(get_current_admin)
):
    return get_dashboard_statistics(db, start_date=start_date, end_date=end_date)
