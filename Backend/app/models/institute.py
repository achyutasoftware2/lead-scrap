
from datetime import datetime, timezone

from sqlalchemy import (
    String,
    Integer,
    DateTime,
    Text,
    Boolean,
    ForeignKey,
    UniqueConstraint,
    Index
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Institute(Base):

    __tablename__ = "institutes"

    __table_args__ = (
        UniqueConstraint(
            "source_name",
            "source_record_id",
            name="uq_institute_source_record"
        ),
        Index("ix_institute_type_state", "institute_type", "state"),
        Index("ix_institute_status", "lead_status"),
    )

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    # Basic Information
    institute_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
        index=True
    )

    institute_type: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        index=True
    )

    category: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    board_or_affiliation: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    # Location
    state: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        index=True
    )

    district: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True,
        index=True
    )

    city: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    address: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    pincode: Mapped[str | None] = mapped_column(
        String(10),
        nullable=True
    )

    # Contact Information
    phone: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True
    )

    email: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    website: Mapped[str | None] = mapped_column(
        String(500),
        nullable=True
    )

    contact_person: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    designation: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    # Lead Management
    lead_score: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False
    )

    lead_priority: Mapped[str] = mapped_column(
        String(20),
        default="low",
        nullable=False
    )

    lead_status: Mapped[str] = mapped_column(
        String(30),
        default="new",
        nullable=False,
        index=True
    )

    assigned_to_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("admins.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    # Data Source
    source_name: Mapped[str | None] = mapped_column(
        String(100),
        nullable=True
    )

    source_record_id: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    source_url: Mapped[str | None] = mapped_column(
        String(1000),
        nullable=True
    )

    # Verification
    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    needs_review: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False
    )

    # Business Intelligence (Optional)
    student_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    staff_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    branch_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    establishment_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    department_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    courses_offered: Mapped[str | None] = mapped_column(Text, nullable=True)
    admission_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    hostel_available: Mapped[bool | None] = mapped_column(Boolean, nullable=True)

    # Digital Infrastructure (Optional)
    has_website: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    has_online_admission: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    has_student_portal: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    has_parent_portal: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    has_online_fee_payment: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    has_management_software: Mapped[bool | None] = mapped_column(Boolean, nullable=True)
    existing_software_name: Mapped[str | None] = mapped_column(String(150), nullable=True)
    website_last_updated: Mapped[str | None] = mapped_column(String(100), nullable=True)

    # Timestamps
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )
