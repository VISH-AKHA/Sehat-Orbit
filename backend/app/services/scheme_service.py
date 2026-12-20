from typing import List, Optional
from app.db.database import get_connection, row_to_scheme_dict
from app.schemas.scheme import EligibilityCheckRequest


def list_schemes(
    search: Optional[str] = None,
    state: Optional[str] = None,
    level: Optional[str] = None,
    active_only: bool = True,
) -> List[dict]:
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM government_schemes").fetchall()
        items = [row_to_scheme_dict(r) for r in rows]
    finally:
        conn.close()

    q = search.strip().lower() if search else None
    state_norm = state.strip().lower() if state else None
    filtered: List[dict] = []

    for item in items:
        if active_only and not item["is_active"]:
            continue
        if level and item["level"] != level:
            continue
        if state_norm:
            states_lower = [s.lower() for s in item["state_applicability"]]
            if "all india" not in states_lower and state_norm not in states_lower:
                continue
        if q:
            haystack = " ".join(
                [
                    item["name"],
                    item.get("name_hi") or "",
                    item["short_code"],
                    item["description"],
                    item["benefits_summary"],
                    " ".join(item["state_applicability"]),
                ]
            ).lower()
            if q not in haystack:
                continue
        filtered.append(item)

    return filtered


def get_scheme_by_id(scheme_id: str) -> Optional[dict]:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM government_schemes WHERE id = ?", (scheme_id,)
        ).fetchone()
    finally:
        conn.close()
    return row_to_scheme_dict(row) if row else None


def evaluate_scheme_eligibility(req: EligibilityCheckRequest) -> List[dict]:
    """Rule-based indicative guidance; never guarantees eligibility or approval."""
    schemes = list_schemes(state=req.state, active_only=True)
    matches: List[dict] = []

    for scheme in schemes:
        rules = scheme.get("eligibility_rules", {})
        is_universal = bool(rules.get("universal"))
        maternal_only = bool(rules.get("maternal_only"))
        income_max = rules.get("income_max_inr")
        senior_age = rules.get("senior_citizen_age")

        if maternal_only and not req.is_pregnant_or_maternal:
            continue

        if is_universal:
            status = "universal_access"
            note = (
                "Open access for residents without income limits at participating "
                "public health facilities."
            )
        elif req.has_ayushman_card and scheme["short_code"] in {
            "AB-PMJAY",
            "MP-NIRAMAYAM",
        }:
            status = "likely_eligible"
            note = (
                "You indicated an existing Ayushman card; verify active e-KYC "
                "and hospital empanelment on the official NHA portal."
            )
        elif senior_age and req.age is not None and req.age >= senior_age:
            status = "likely_eligible"
            note = (
                f"Age {req.age} meets the {senior_age}+ senior citizen criterion "
                "under expanded PM-JAY guidance. Verify via official portal."
            )
        elif (
            income_max is not None
            and req.annual_income_inr is not None
            and req.annual_income_inr <= income_max
            and req.has_ration_or_samagra_id
        ):
            status = "likely_eligible"
            note = (
                "Your entered income and Ration/Samagra ID may align with scheme "
                "criteria. Confirm your family record on the official portal."
            )
        elif maternal_only and req.is_pregnant_or_maternal:
            status = "likely_eligible"
            note = (
                "Maternal care schemes support institutional deliveries at "
                "government or accredited centres. Confirm with your local ASHA/PHC."
            )
        else:
            status = "check_criteria"
            note = (
                "Review the official eligibility criteria and verify your family "
                "record on the government portal."
            )

        matches.append(
            {
                "scheme": scheme,
                "indicative_status": status,
                "guidance_note": note,
            }
        )

    order = {"universal_access": 0, "likely_eligible": 1, "check_criteria": 2}
    matches.sort(key=lambda m: order.get(m["indicative_status"], 3))
    return matches
