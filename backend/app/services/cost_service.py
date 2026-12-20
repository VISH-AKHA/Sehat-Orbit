from typing import List, Optional
from app.db.database import get_connection, row_to_cost_dict
from app.schemas.cost import CostEstimateRequest
from app.services.facility_service import search_facilities


def get_procedures_metadata() -> dict:
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM procedure_costs").fetchall()
        items = [row_to_cost_dict(r) for r in rows]
    finally:
        conn.close()

    proc_map = {}
    cities = set()
    states = set()
    for item in items:
        proc_map[item["procedure_name"]] = item["specialty"]
        cities.add(item["city"])
        states.add(item["state"])

    procedures = [
        {"procedure_name": k, "specialty": v} for k, v in sorted(proc_map.items())
    ]
    return {
        "procedures": procedures,
        "cities": sorted(cities),
        "states": sorted(states),
        "is_demo_dataset": True,
    }


def estimate_procedure_cost(req: CostEstimateRequest) -> Optional[dict]:
    """Transparent rule-based cost comparison using demo procedure_costs data."""
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM procedure_costs WHERE LOWER(procedure_name) = LOWER(?)",
            (req.procedure_name.strip(),),
        ).fetchall()
        matches = [row_to_cost_dict(r) for r in rows]
    finally:
        conn.close()

    if not matches:
        return None

    city_norm = req.city.strip().lower() if req.city else None
    state_norm = req.state.strip().lower() if req.state else None

    if city_norm:
        city_matches = [m for m in matches if m["city"].lower() == city_norm]
        if not city_matches:
            # Never silently fall back to an unrelated city
            return None
    elif state_norm:
        city_matches = [m for m in matches if m["state"].lower() == state_norm]
        if not city_matches:
            return None
    else:
        default_city = "Bhopal" if any(m["city"] == "Bhopal" for m in matches) else matches[0]["city"]
        city_matches = [m for m in matches if m["city"] == default_city]

    gov_row = next(
        (m for m in city_matches if m["facility_category"] == "government"), None
    )
    pvt_row = next(
        (m for m in city_matches if m["facility_category"] == "private"), None
    )

    selected_city = city_matches[0]["city"]
    selected_state = city_matches[0]["state"]
    specialty = city_matches[0]["specialty"]

    def to_range(row: Optional[dict]) -> Optional[dict]:
        if not row:
            return None
        mid = round((row["min_cost_inr"] + row["max_cost_inr"]) / 2)
        return {
            "facility_category": row["facility_category"],
            "city": row["city"],
            "state": row["state"],
            "min_cost_inr": row["min_cost_inr"],
            "max_cost_inr": row["max_cost_inr"],
            "midpoint_inr": mid,
            "ayushman_covered": row["ayushman_covered"],
            "source": row["source"],
            "last_verified_date": row["last_verified_date"],
            "is_demo": row["is_demo"],
        }

    gov_range = to_range(gov_row)
    pvt_range = to_range(pvt_row)

    gov_mid = gov_range["midpoint_inr"] if gov_range else 0
    pvt_mid = pvt_range["midpoint_inr"] if pvt_range else 0

    # Transparent rule-based component split (60% procedure/OT, 25% stay/OPD, 15% diagnostics/meds)
    breakdown = [
        {
            "component": "Procedure / Doctor Fee",
            "government_inr": round(gov_mid * 0.55),
            "private_inr": round(pvt_mid * 0.60),
        },
        {
            "component": "Diagnostics & Labs",
            "government_inr": round(gov_mid * 0.25),
            "private_inr": round(pvt_mid * 0.20),
        },
        {
            "component": "Medicines & Consumables",
            "government_inr": gov_mid - round(gov_mid * 0.55) - round(gov_mid * 0.25),
            "private_inr": pvt_mid - round(pvt_mid * 0.60) - round(pvt_mid * 0.20),
        },
    ]

    ayushman_covered = bool(
        (gov_row and gov_row["ayushman_covered"])
        or (pvt_row and pvt_row["ayushman_covered"])
    )
    savings: Optional[int] = None
    if ayushman_covered and req.has_ayushman_card and pvt_mid > 0:
        savings = pvt_mid
        scheme_note = (
            "If eligible under verified AB-PMJAY rules and treated at an empanelled "
            "hospital, cashless coverage may reduce out-of-pocket hospitalization cost."
        )
    elif ayushman_covered:
        scheme_note = (
            "This procedure is commonly covered under PM-JAY / public maternity "
            "schemes for eligible beneficiaries at empanelled facilities."
        )
    else:
        scheme_note = (
            "Outpatient diagnostics are generally not covered by PM-JAY hospitalization "
            "packages; public PHCs/CHCs/hospitals often provide subsidized rates."
        )

    # Reuse existing facility discovery service to connect relevant facilities
    related = search_facilities(
        area_type=req.area_type,
        district=selected_city,
        ayushman_only=req.has_ayushman_card and ayushman_covered,
    )[:4]

    return {
        "procedure_name": city_matches[0]["procedure_name"],
        "specialty": specialty,
        "selected_city": selected_city,
        "selected_state": selected_state,
        "government_range": gov_range,
        "private_range": pvt_range,
        "breakdown": breakdown,
        "scheme_guidance_note": scheme_note,
        "estimated_ayushman_savings_inr": savings,
        "related_facilities": related,
        "is_demo": True,
    }
