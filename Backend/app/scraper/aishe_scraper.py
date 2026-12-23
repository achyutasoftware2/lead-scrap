
import csv
import re
from pathlib import Path


class AISHEScraper:

    COLUMN_ALIASES = {
        "aishe_code": [
            "aishecode",
            "aishe_code",
            "code",
        ],
        "institute_name": [
            "name",
            "institutionname",
            "nameofinstitution",
            "collegename",
            "institution_name",
        ],
        "state": [
            "state",
            "statename",
            "state_name",
        ],
        "district": [
            "district",
            "districtname",
            "district_name",
        ],
        "category": [
            "institutioncategory",
            "institutiontype",
            "category",
            "type",
        ],
        "city": [
            "city",
            "cityname",
        ],
        "website": [
            "website",
            "institutionwebsite",
            "web_site",
        ],
        "address": [
            "address",
            "institutionaddress",
        ],
    }

    @staticmethod
    def normalize_header(value):
        return re.sub(
            r"[^a-z0-9]",
            "",
            value.lower().strip()
        )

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
            "aishe_code",
            "institute_name",
            "state",
            "district",
        }

        missing = required - set(mapping)

        if missing:
            raise ValueError(
                f"Missing required AISHE columns: {sorted(missing)}"
            )

        return mapping

    def import_csv(
        self,
        file_path: str,
        state: str,
        district: str,
        city: str | None = None,
    ):

        path = Path(file_path)

        if not path.exists():
            raise FileNotFoundError(
                f"AISHE dataset not found: {path}"
            )

        results = []

        with path.open(
            "r",
            encoding="utf-8-sig",
            newline=""
        ) as file:

            reader = csv.DictReader(file)

            if not reader.fieldnames:
                raise ValueError("AISHE CSV has no header")

            mapping = self.get_column_mapping(
                reader.fieldnames
            )

            for row in reader:

                def get_value(field):
                    column = mapping.get(field)

                    if not column:
                        return ""

                    return (
                        row.get(column) or ""
                    ).strip()

                row_state = get_value("state")
                row_district = get_value("district")

                if row_state.casefold() != state.strip().casefold():
                    continue

                if row_district.casefold() != district.strip().casefold():
                    continue

                code = get_value("aishe_code")
                name = get_value("institute_name")

                if not code or not name:
                    continue

                category = get_value("category")

                # This importer is intended for college records.
                # University and standalone records are not
                # automatically classified as colleges.
                results.append({

                    "institute_name": name,

                    "institute_type": "college",

                    "category": category or "Higher Education",

                    "state": row_state,

                    "district": row_district,

                    "city": (
                        get_value("city") or city or ""
                    ),

                    "address": get_value("address") or None,

                    "website": get_value("website") or None,

                    "source_name": "aishe",

                    "source_record_id": code,

                    "source_url": (
                        "https://dashboard.aishe.gov.in/"
                        "hedirectory/#/institutionDirectory"
                    ),

                    "is_verified": False,
                })

        return results
