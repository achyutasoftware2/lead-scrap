
from datetime import datetime, timedelta
from sqlalchemy import select, func, desc
from sqlalchemy.orm import Session

from app.models.institute import Institute
from app.models.scraper_log import ScraperLog


def get_dashboard_statistics(db: Session, start_date: str | None = None, end_date: str | None = None):

    date_conditions = []
    if start_date:
        date_conditions.append(Institute.created_at >= datetime.fromisoformat(start_date))
    if end_date:
        date_conditions.append(Institute.created_at < datetime.fromisoformat(end_date) + timedelta(days=1))

    def count_records(*conditions):
        query = select(func.count(Institute.id))
        all_conds = (*date_conditions, *conditions)
        if all_conds:
            query = query.where(*all_conds)

        return db.scalar(query) or 0

    # ==============================
    # INSTITUTE STATISTICS
    # ==============================

    total_leads = count_records()

    total_schools = count_records(
        Institute.institute_type == "school"
    )

    total_colleges = count_records(
        Institute.institute_type == "college"
    )

    total_coaching = count_records(
        Institute.institute_type == "coaching"
    )

    # ==============================
    # PRIORITY STATISTICS
    # ==============================

    high_priority = count_records(
        Institute.lead_priority == "high"
    )

    medium_priority = count_records(
        Institute.lead_priority == "medium"
    )

    low_priority = count_records(
        Institute.lead_priority == "low"
    )

    # ==============================
    # LEAD STATUS STATISTICS
    # ==============================

    new_leads = count_records(
        Institute.lead_status == "new"
    )

    contacted_leads = count_records(
        Institute.lead_status == "contacted"
    )

    interested_leads = count_records(
        Institute.lead_status == "interested"
    )

    follow_up_leads = count_records(
        Institute.lead_status == "follow_up"
    )

    converted_leads = count_records(
        Institute.lead_status == "converted"
    )

    not_interested_leads = count_records(
        Institute.lead_status == "not_interested"
    )

    conversion_rate = (
        round((converted_leads / total_leads) * 100, 2)
        if total_leads > 0
        else 0
    )

    # ==============================
    # SCRAPER STATISTICS
    # ==============================

    total_scraping_jobs = db.scalar(
        select(func.count(ScraperLog.id))
    ) or 0

    completed_jobs = db.scalar(
        select(func.count(ScraperLog.id)).where(
            ScraperLog.status == "completed"
        )
    ) or 0

    running_jobs = db.scalar(
        select(func.count(ScraperLog.id)).where(
            ScraperLog.status == "running"
        )
    ) or 0

    failed_jobs = db.scalar(
        select(func.count(ScraperLog.id)).where(
            ScraperLog.status == "failed"
        )
    ) or 0

    total_discovered = db.scalar(
        select(func.coalesce(func.sum(ScraperLog.total_discovered), 0))
    ) or 0

    total_processed = db.scalar(
        select(func.coalesce(func.sum(ScraperLog.total_processed), 0))
    ) or 0

    total_new_leads = db.scalar(
        select(func.coalesce(func.sum(ScraperLog.new_leads), 0))
    ) or 0

    total_duplicates = db.scalar(
        select(func.coalesce(func.sum(ScraperLog.duplicate_leads), 0))
    ) or 0

    total_failed_records = db.scalar(
        select(func.coalesce(func.sum(ScraperLog.failed_records), 0))
    ) or 0

    # Latest scraping job
    latest_job = db.scalar(
        select(ScraperLog).order_by(
            desc(ScraperLog.created_at)
        ).limit(1)
    )

    latest_scrape = None

    if latest_job:
        latest_scrape = {
            "job_id": latest_job.id,
            "state": latest_job.state,
            "district": latest_job.district,
            "city": latest_job.city,
            "institute_type": latest_job.institute_type,
            "status": latest_job.status,
            "new_leads": latest_job.new_leads,
            "created_at": latest_job.created_at,
            "completed_at": latest_job.completed_at
        }

    # ==============================
    # FINAL RESPONSE
    # ==============================

    return {
        "total_leads": total_leads,

        "institute_types": {
            "schools": total_schools,
            "colleges": total_colleges,
            "coaching": total_coaching
        },

        "priority": {
            "high": high_priority,
            "medium": medium_priority,
            "low": low_priority
        },

        "lead_status": {
            "new": new_leads,
            "contacted": contacted_leads,
            "interested": interested_leads,
            "follow_up": follow_up_leads,
            "converted": converted_leads,
            "not_interested": not_interested_leads
        },

        "converted_leads": converted_leads,
        "conversion_rate": conversion_rate,

        "scraper_statistics": {
            "total_jobs": total_scraping_jobs,
            "completed_jobs": completed_jobs,
            "running_jobs": running_jobs,
            "failed_jobs": failed_jobs,
            "total_discovered": total_discovered,
            "total_processed": total_processed,
            "new_leads": total_new_leads,
            "duplicate_leads": total_duplicates,
            "failed_records": total_failed_records,
            "latest_scrape": latest_scrape
        }
    }
