
import csv
import re
from pathlib import Path


class CBSESARASScraper:

    COLUMN_ALIASES = {
        "school_code": [
            "affiliationnumber",
            "affiliationno",
            "schoolcode",
            "school_code",
            "code",
        ],
        "institute_name": [
            "schoolname",
            "nameofschool",
            "institutionname",
            "name",
        ],
        "state": [
            "state",
            "statename",
        ],
        "district": [
            "district",
            "districtname",
        ],
        "city": [
            "city",
            "cityname",
            "town",
        ],
        "address": [
            "address",
            "schooladdress",
        ],
        "pincode": [
            "pincode",
            "postalcode",
            "pin",
        ],
        "website": [
            "website",
            "schoolwebsite",
            "web",
        ],
    }

    @staticmethod
    def normalize_header(value):
        return re.sub(r"[^a-z0-9]", "", value.lower().strip())

    def get_column_mapping(self, fieldnames):

        normalized = {
            self.normalize_header(name): name
            for name in fieldnames
            if name
        }

        mapping = {}

        for field, aliases in self.COLUMN_ALIASES.items():

            for alias in aliases:

                if alias in normalized:
                    mapping[field] = normalized[alias]
                    break

        required = {
            "school_code",
            "institute_name",
            "state",
            "district",
        }

        missing = required - set(mapping)

        if missing:
            raise ValueError(
                f"Required CBSE columns missing: {', '.join(sorted(missing))}"
            )

        return mapping

    def import_csv(self, file_path, state, district, city=None):

        path = Path(file_path)

        if not path.exists():
            raise FileNotFoundError(
                f"CSV file not found: {path}"
            )

        results = []

        with path.open(
            "r",
            encoding="utf-8-sig",
            newline=""
        ) as file:

            reader = csv.DictReader(file)

            if not reader.fieldnames:
                raise ValueError("CBSE SARAS CSV has no header")

            mapping = self.get_column_mapping(reader.fieldnames)

            for row in reader:

                def get_value(field):

                    column = mapping.get(field)

                    if not column:
                        return ""

                    return (row.get(column) or "").strip()

                code = get_value("school_code")
                name = get_value("institute_name")
                row_state = get_value("state")
                row_district = get_value("district")

                if not code or not name:
                    continue

                if row_state.lower() != state.strip().lower():
                    continue

                if row_district.lower() != district.strip().lower():
                    continue

                row_city = get_value("city") or city or ""

                results.append({
                    "institute_name": name,
                    "institute_type": "school",
                    "category": "CBSE Affiliated School",
                    "board_or_affiliation": "CBSE",
                    "state": row_state,
                    "district": row_district,
                    "city": row_city,
                    "address": get_value("address") or None,
                    "pincode": get_value("pincode") or None,
                    "website": get_value("website") or None,
                    "source_name": "cbse_saras",
                    "source_record_id": code,
                    "source_url": "https://saras.cbse.gov.in/",
                    "is_verified": False,
                })

        return results
