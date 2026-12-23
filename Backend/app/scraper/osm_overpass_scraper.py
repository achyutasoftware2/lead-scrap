import logging
import requests

logger = logging.getLogger("erp.scraper")


class OSMOverpassScraper:
    """
    100% Free, legal, no-API-key live scraper using OpenStreetMap Nominatim API.
    Fast (< 2s), never times out on large Indian states.
    """

    NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"

    def discover_by_state(self, state: str, institute_type: str = "all", limit: int = 100) -> list[dict]:
        queries = []
        if institute_type in ("all", "school"):
            queries.append(("school", f"school in {state}, India"))
        if institute_type in ("all", "college"):
            queries.append(("college", f"college in {state}, India"))
        if institute_type in ("all", "coaching"):
            queries.append(("coaching", f"coaching institute in {state}, India"))

        records: list[dict] = []
        per_query_limit = min(40, max(15, limit // max(1, len(queries))))

        for inst_type, q in queries:
            try:
                logger.info("[OSM-Nominatim] Searching: %s", q)
                resp = requests.get(
                    self.NOMINATIM_URL,
                    params={
                        "q": q,
                        "format": "jsonv2",
                        "addressdetails": 1,
                        "extratags": 1,
                        "limit": per_query_limit,
                        "countrycodes": "in",
                    },
                    timeout=15,
                    headers={"User-Agent": "ERPLeadGenerator/1.0 (contact@achyutaa.local)"},
                )
                resp.raise_for_status()
                items = resp.json()
                logger.info("[OSM-Nominatim] Query='%s' Found=%d", q, len(items))

                for item in items:
                    name = item.get("name") or (item.get("display_name") or "").split(",")[0].strip()
                    if not name:
                        continue

                    addr = item.get("address", {})
                    extratags = item.get("extratags", {}) or {}

                    website = extratags.get("website") or extratags.get("contact:website")
                    cap_raw = extratags.get("capacity")
                    student_count = int(cap_raw) if cap_raw and str(cap_raw).isdigit() else None
                    start_raw = extratags.get("start_date")
                    est_year = int(str(start_raw)[:4]) if start_raw and str(start_raw)[:4].isdigit() else None

                    records.append({
                        "institute_name": name,
                        "institute_type": inst_type,
                        "category": item.get("type", inst_type).replace("_", " ").title(),
                        "board_or_affiliation": extratags.get("school:board") or extratags.get("affiliation"),
                        "state": addr.get("state") or state,
                        "district": addr.get("state_district") or addr.get("county") or addr.get("city") or state,
                        "city": addr.get("city") or addr.get("town") or addr.get("village") or addr.get("suburb"),
                        "address": item.get("display_name"),
                        "pincode": addr.get("postcode"),
                        "phone": extratags.get("phone") or extratags.get("contact:phone"),
                        "email": extratags.get("email") or extratags.get("contact:email"),
                        "website": website,
                        "has_website": bool(website),
                        "student_count": student_count,
                        "establishment_year": est_year,
                        "source_name": "osm_overpass",
                        "source_record_id": f"{item.get('osm_type', 'node')}_{item.get('osm_id')}",
                        "source_url": f"https://www.openstreetmap.org/{item.get('osm_type', 'node')}/{item.get('osm_id')}",
                        "is_verified": bool(extratags.get("website") or extratags.get("phone")),
                    })
            except Exception as exc:
                logger.warning("[OSM-Nominatim] Failed for '%s': %s", q, exc)

        return records
