from urllib.parse import urlparse


class LeadScoringService:
    """
    Configurable rule-based lead scoring engine (0-100) tailored for ERP sales.
    Institutes with a valid phone number and no existing website/digital system
    are scored high because they represent strong greenfield ERP opportunities.
    """

    DEFAULT_WEIGHTS = {
        "has_phone": 45,
        "no_website_opportunity": 25,
        "has_website": 15,
        "has_address_or_location": 15,
        "has_board_or_category": 10,
        "has_email": 5,
    }

    @classmethod
    def calculate_score(cls, record: dict, weights: dict | None = None) -> tuple[int, str]:
        w = weights or cls.DEFAULT_WEIGHTS
        score = 0

        # 1. Direct contactability (Phone is essential for ERP sales)
        if record.get("phone"):
            score += w.get("has_phone", 45)

        # 2. Digital maturity signal: no website = strong greenfield ERP need
        has_valid_website = False
        if record.get("website"):
            parsed = urlparse(str(record["website"]))
            if parsed.netloc:
                has_valid_website = True

        if not has_valid_website:
            score += w.get("no_website_opportunity", 25)
        else:
            score += w.get("has_website", 15)

        # 3. Location / Address completeness
        if record.get("address") or record.get("city") or record.get("pincode"):
            score += w.get("has_address_or_location", 15)

        # 4. Institute classification
        if record.get("board_or_affiliation") or record.get("category"):
            score += w.get("has_board_or_category", 10)

        # 5. Email bonus
        if record.get("email"):
            score += w.get("has_email", 5)

        score = max(0, min(100, score))

        if score >= 80:
            priority = "high"
        elif score >= 50:
            priority = "medium"
        else:
            priority = "low"

        return score, priority
