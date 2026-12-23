
from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, ConfigDict, Field, EmailStr


InstituteType = Literal["school", "college", "coaching"]
LeadPriority = Literal["low", "medium", "high"]

LeadStatus = Literal[
    "new",
    "contacted",
    "interested",
    "follow_up",
    "converted",
    "not_interested"
]


class InstituteCreate(BaseModel):
    institute_name: str = Field(min_length=2, max_length=255)
    institute_type: InstituteType

    category: Optional[str] = None
    board_or_affiliation: Optional[str] = None

    state: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    pincode: Optional[str] = None

    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    website: Optional[str] = None

    contact_person: Optional[str] = None
    designation: Optional[str] = None

    lead_score: int = Field(default=0, ge=0, le=100)
    lead_priority: LeadPriority = "medium"
    lead_status: LeadStatus = "new"

    source_name: Optional[str] = None
    source_record_id: Optional[str] = None
    source_url: Optional[str] = None

    is_verified: bool = False


class InstituteUpdate(BaseModel):
    institute_name: Optional[str] = Field(default=None, min_length=2, max_length=255)
    institute_type: Optional[InstituteType] = None

    category: Optional[str] = None
    board_or_affiliation: Optional[str] = None

    state: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    pincode: Optional[str] = None

    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    website: Optional[str] = None

    contact_person: Optional[str] = None
    designation: Optional[str] = None

    lead_score: Optional[int] = Field(default=None, ge=0, le=100)
    lead_priority: Optional[LeadPriority] = None
    lead_status: Optional[LeadStatus] = None

    is_verified: Optional[bool] = None


class InstituteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    institute_name: str
    institute_type: str

    category: Optional[str] = None
    board_or_affiliation: Optional[str] = None

    state: Optional[str] = None
    district: Optional[str] = None
    city: Optional[str] = None
    address: Optional[str] = None
    pincode: Optional[str] = None

    phone: Optional[str] = None
    email: Optional[EmailStr] = None
    website: Optional[str] = None

    contact_person: Optional[str] = None
    designation: Optional[str] = None

    lead_score: int
    lead_priority: str
    lead_status: str

    source_name: Optional[str] = None
    source_record_id: Optional[str] = None
    source_url: Optional[str] = None

    is_verified: bool
    latest_followup: Optional[str] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
