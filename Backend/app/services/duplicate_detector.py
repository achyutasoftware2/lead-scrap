import re
from difflib import SequenceMatcher
from urllib.parse import urlparse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.institute import Institute


class DuplicateDetector:
    """
    Cross-source duplicate detection engine.
    Combines exact identifiers (phone, website domain, source_record_id)
    with normalized name + location fuzzy matching.
    """

    @staticmethod
    def normalize_name(name: str | None) -> str:
        if not name:
            return ""
        text = name.lower().strip()
        text = re.sub(r"[^a-z0-9\s]", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    @staticmethod
    def extract_domain(website: str | None) -> str | None:
        if not website:
            return None
        try:
            parsed = urlparse(website if "://" in website else f"https://{website}")
            domain = parsed.netloc.lower().replace("www.", "").strip()
            return domain or None
        except Exception:
            return None

    @classmethod
    def find_match(cls, db: Session, record: dict) -> tuple[Institute | None, str]:
        """
        Returns (matched_institute, match_type) where match_type is:
        - 'exact': high-confidence match (safe to merge/skip)
        - 'likely': medium-confidence fuzzy match (flag for review)
        - 'none': no match found
        """
        # 1. Exact phone match within same state
        phone = record.get("phone")
        state = (record.get("state") or "").strip().lower()
        if phone and len(phone) >= 10:
            stmt = select(Institute).where(Institute.phone == phone)
            candidates = db.scalars(stmt).all()
            for cand in candidates:
                if not state or (cand.state or "").strip().lower() == state:
                    return cand, "exact"

        # 2. Exact website domain match
        domain = cls.extract_domain(record.get("website"))
        if domain:
            stmt = select(Institute).where(Institute.website.ilike(f"%{domain}%"))
            cand = db.scalar(stmt)
            if cand:
                return cand, "exact"

        # 3. Normalized name + state + district/pincode fuzzy match
        norm_name = cls.normalize_name(record.get("institute_name"))
        if not norm_name or not state:
            return None, "none"

        stmt = select(Institute).where(Institute.state.ilike(state))
        if record.get("district"):
            stmt = stmt.where(Institute.district.ilike(record["district"].strip()))

        candidates = db.scalars(stmt.limit(200)).all()
        best_cand = None
        best_ratio = 0.0

        for cand in candidates:
            cand_norm = cls.normalize_name(cand.institute_name)
            if cand_norm == norm_name:
                return cand, "exact"
            ratio = SequenceMatcher(None, norm_name, cand_norm).ratio()
            if ratio > best_ratio:
                best_ratio = ratio
                best_cand = cand

        if best_cand and best_ratio >= 0.90:
            return best_cand, "exact"
        if best_cand and best_ratio >= 0.78:
            return best_cand, "likely"

        return None, "none"
