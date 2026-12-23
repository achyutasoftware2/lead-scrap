
import os
import requests
from app.core.config import settings
from typing import Optional


PLACES_URL = "https://places.googleapis.com/v1/places:searchText"

FIELD_MASK = (
    "places.id,"
    "places.displayName,"
    "places.formattedAddress,"
    "places.nationalPhoneNumber,"
    "places.internationalPhoneNumber,"
    "places.websiteUri,"
    "places.googleMapsUri,"
    "nextPageToken"
)


class GoogleMapsScraper:

    def __init__(self):

        self.api_key = settings.GOOGLE_MAPS_API_KEY

        if not self.api_key:
            raise ValueError(
                "GOOGLE_MAPS_API_KEY is missing in .env"
            )

        self.headers = {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": self.api_key,
            "X-Goog-FieldMask": FIELD_MASK,
        }

    def search_places(
        self,
        state: str,
        district: str,
        city: str,
        institute_type: str = "all",
        max_pages: int = 3,
    ):

        categories = {
            "school": ["schools"],
            "college": ["colleges"],
            "coaching": ["coaching institutes"],
            "all": [
                "schools",
                "colleges",
                "coaching institutes",
            ],
        }

        if institute_type not in categories:
            raise ValueError("Invalid institute type")

        results = []
        seen_ids = set()

        for category in categories[institute_type]:

            query = (
                f"{category} in {city}, "
                f"{district}, {state}, India"
            )

            page_token: Optional[str] = None

            for _ in range(max_pages):

                payload = {
                    "textQuery": query,
                    "pageSize": 20,
                    "regionCode": "IN",
                    "languageCode": "en",
                }

                if page_token:
                    payload["pageToken"] = page_token

                try:
                    response = requests.post(
                        PLACES_URL,
                        headers=self.headers,
                        json=payload,
                        timeout=30,
                    )

                    response.raise_for_status()

                    data = response.json()

                except requests.RequestException as exc:
                    raise RuntimeError(
                        f"Google Places request failed: {exc}"
                    ) from exc

                for place in data.get("places", []):

                    place_id = place.get("id")

                    if not place_id or place_id in seen_ids:
                        continue

                    seen_ids.add(place_id)

                    type_map = {
                        "schools": "school",
                        "colleges": "college",
                        "coaching institutes": "coaching",
                    }
                    results.append({
                        "place_id": place_id,
                        "institute_name": (
                            place.get("displayName", {})
                            .get("text")
                        ),
                        "institute_type": type_map.get(category, "school"),
                        "address": place.get(
                            "formattedAddress"
                        ),
                        "phone": place.get("nationalPhoneNumber") or place.get("internationalPhoneNumber"),
                        "website": place.get("websiteUri"),
                        "source_name": "google_maps",
                        "source_url": place.get(
                            "googleMapsUri"
                        ),
                    })

                page_token = data.get("nextPageToken")

                if not page_token:
                    break

        # These are temporary API results.
        # Do not persist Places content in the CRM database.
        return results
