
from typing import Literal

from pydantic import BaseModel, Field, field_validator


ScraperSource = Literal[
    "google_maps",
    "udise",
    "aishe",
    "justdial",
    "cbse_saras",
    "sulekha",
]

InstituteType = Literal[
    "all",
    "school",
    "college",
    "coaching",
]


class ScraperStartRequest(BaseModel):

    state: str = Field(
        min_length=2,
        max_length=100
    )

    district: str = Field(
        min_length=2,
        max_length=100
    )

    city: str = Field(
        min_length=2,
        max_length=100
    )

    institute_type: InstituteType = "all"

    sources: list[ScraperSource] = Field(
        min_length=1,
        max_length=6
    )

    @field_validator("state", "district", "city")
    @classmethod
    def clean_location(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Location cannot be empty")

        return value

    @field_validator("sources")
    @classmethod
    def remove_duplicate_sources(cls, value):
        return list(dict.fromkeys(value))


class ScraperStartResponse(BaseModel):

    message: str

    job_id: int

    status: str


class ScraperStatusResponse(BaseModel):

    job_id: int

    state: str

    district: str

    city: str

    institute_type: str

    selected_sources: list[str]

    status: str

    total_discovered: int

    total_processed: int

    new_leads: int

    duplicate_leads: int

    updated_leads: int

    failed_records: int
