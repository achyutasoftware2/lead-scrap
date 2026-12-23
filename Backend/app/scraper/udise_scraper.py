
import csv
from pathlib import Path


class UDISEScraper:

    REQUIRED_COLUMNS = {
        "udise_code",
        "school_name",
        "state",
        "district",
    }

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
                f"UDISE dataset not found: {path}"
            )

        results = []

        with path.open(
            "r",
            encoding="utf-8-sig",
            newline=""
        ) as file:

            reader = csv.DictReader(file)

            if not reader.fieldnames:
                raise ValueError("CSV has no header")

            missing = (
                self.REQUIRED_COLUMNS
                - set(reader.fieldnames)
            )

            if missing:
                raise ValueError(
                    f"Missing CSV columns: {sorted(missing)}"
                )

            for row in reader:

                row_state = (row.get("state") or "").strip()
                row_district = (
                    row.get("district") or ""
                ).strip()

                if row_state.casefold() != state.casefold():
                    continue

                if row_district.casefold() != district.casefold():
                    continue

                results.append({
                    "institute_name": (
                        row.get("school_name") or ""
                    ).strip(),

                    "institute_type": "school",

                    "state": row_state,
                    "district": row_district,

                    "city": (
                        row.get("city") or city or ""
                    ).strip(),

                    "source_name": "udise",

                    "source_record_id": (
                        row.get("udise_code") or ""
                    ).strip(),

                    "source_url": (
                        "https://kys.udiseplus.gov.in/"
                    ),
                })

        return results
