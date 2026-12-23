
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    DateTime,
    Text,
    JSON,
    ForeignKey,
    Index,
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class ScraperLog(Base):

    __tablename__ = "scraper_logs"

    __table_args__ = (
        Index("ix_scraper_status_created", "status", "created_at"),
        Index("ix_scraper_location", "state", "district", "city"),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    # Admin who started scraping
    admin_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("admins.id", ondelete="SET NULL"),
        nullable=True
    )

    # Location Configuration
    state: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    district: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    city: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    # Institute Type: school / college / coaching / all
    institute_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False
    )

    # Selected scraping sources
    selected_sources: Mapped[list] = mapped_column(
        JSON,
        nullable=False
    )

    # Job Status: pending / running / completed / failed
    status: Mapped[str] = mapped_column(
        String(30),
        default="pending",
        nullable=False,
        index=True
    )

    # Scraping Statistics
    total_discovered: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    total_processed: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    new_leads: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    duplicate_leads: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    updated_leads: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    failed_records: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    # Source-wise results
    source_results: Mapped[dict | None] = mapped_column(
        JSON,
        nullable=True
    )

    # Error Details
    error_message: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    started_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )
