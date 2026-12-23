
import re
from typing import Any


class DataCleaner:

    @staticmethod
    def clean_text(value: Any) -> str | None:
        """Remove extra spaces and normalize text."""
        if value is None:
            return None

        value = str(value).strip()
        value = re.sub(r"\s+", " ", value)

        return value if value else None

    @staticmethod
    def clean_phone(value: Any) -> str | None:
        """Normalize phone number (takes first valid number if multiple are separated)."""
        if not value:
            return None

        first_part = re.split(r"[,;/|]", str(value))[0]
        digits = re.sub(r"\D", "", first_part)

        if len(digits) < 7:
            return None

        return digits[:15]

    @staticmethod
    def clean_email(value: Any) -> str | None:
        """Validate basic email format."""
        if not value:
            return None

        email = str(value).strip().lower()

        pattern = r"^[^@\s]+@[^@\s]+\.[^@\s]+$"

        return email if re.match(pattern, email) else None

    @staticmethod
    def clean_website(value: Any) -> str | None:
        """Normalize website URL."""
        if not value:
            return None

        website = str(value).strip()

        if not website:
            return None

        if not website.startswith(("http://", "https://")):
            website = "https://" + website

        return website

    @staticmethod
    def clean_institute_type(value: Any) -> str:
        """Normalize institute type."""
        value = str(value or "").strip().lower()

        mapping = {
            "school": "school",
            "schools": "school",
            "college": "college",
            "colleges": "college",
            "coaching": "coaching",
            "coaching institute": "coaching",
            "coaching institutes": "coaching",
        }

        return mapping.get(value, value)

    @classmethod
    def clean_record(cls, record: dict) -> dict:
        """Clean one institute record."""

        cleaned = record.copy()

        text_fields = [
            "institute_name",
            "category",
            "board_or_affiliation",
            "state",
            "district",
            "city",
            "address",
            "contact_person",
            "designation",
            "source_name",
            "source_record_id",
        ]

        for field in text_fields:
            if field in cleaned:
                cleaned[field] = cls.clean_text(cleaned[field])

        cleaned["institute_type"] = cls.clean_institute_type(
            cleaned.get("institute_type")
        )

        cleaned["phone"] = cls.clean_phone(cleaned.get("phone"))
        cleaned["email"] = cls.clean_email(cleaned.get("email"))
        cleaned["website"] = cls.clean_website(cleaned.get("website"))

        cleaned["is_verified"] = bool(cleaned.get("is_verified", False))

        return cleaned

    @staticmethod
    def is_valid_record(record: dict) -> bool:
        """Check minimum required fields."""

        required_fields = [
            "institute_name",
            "institute_type",
            "state",
            "district",
            "source_name",
            "source_record_id",
        ]

        for field in required_fields:
            if not record.get(field):
                return False

        if record["institute_type"] not in {
            "school", "college", "coaching"
        }:
            return False

        return True

    @classmethod
    def clean_records(cls, records: list[dict]) -> tuple[list[dict], int]:
        """Clean records and remove invalid/duplicate entries."""

        valid_records = []
        seen = set()
        rejected_count = 0

        for record in records:
            cleaned = cls.clean_record(record)

            if not cls.is_valid_record(cleaned):
                rejected_count += 1
                continue

            # Source-specific identity
            unique_key = (
                cleaned["source_name"].lower(),
                cleaned["source_record_id"].lower(),
            )

            if unique_key in seen:
                continue

            seen.add(unique_key)
            valid_records.append(cleaned)

        return valid_records, rejected_count
