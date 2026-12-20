import math
from typing import List, Optional, Tuple
from app.db.database import get_connection, row_to_facility_dict

PRIMARY_RURAL_TYPES = {"ayushman_arogya_mandir", "phc", "chc"}


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    d_lat = math.radians(lat2 - lat1)
    d_lng = math.radians(lng2 - lng1)
    a = (
        math.sin(d_lat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(d_lng / 2) ** 2
    )
    return round(2 * r * math.asin(math.sqrt(a)), 2)


def get_filter_metadata() -> dict:
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM facilities").fetchall()
        facilities = [row_to_facility_dict(r) for r in rows]
    finally:
        conn.close()

    types = sorted({f["facility_type"] for f in facilities})
    specialties = sorted({s for f in facilities for s in f["specialties"]})
    services = sorted({s for f in facilities for s in f["services"]})
    districts = sorted({f["district"] for f in facilities})
    states = sorted({f["state"] for f in facilities})
    return {
        "facility_types": types,
        "specialties": specialties,
        "services": services,
        "districts": districts,
        "states": states,
    }


def get_facility_by_id(
    facility_id: str, lat: Optional[float] = None, lng: Optional[float] = None
) -> Optional[dict]:
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM facilities WHERE id = ?", (facility_id,)
        ).fetchone()
    finally:
        conn.close()

    if not row:
        return None
    item = row_to_facility_dict(row)
    if lat is not None and lng is not None:
        item["distance_km"] = haversine_km(lat, lng, item["lat"], item["lng"])
    return item


def search_facilities(
    area_type: str = "rural",
    lat: Optional[float] = None,
    lng: Optional[float] = None,
    state: Optional[str] = None,
    district: Optional[str] = None,
    facility_type: Optional[str] = None,
    specialty: Optional[str] = None,
    service: Optional[str] = None,
    max_distance_km: Optional[float] = None,
    max_fee_inr: Optional[int] = None,
    ayushman_only: bool = False,
    emergency_only: bool = False,
    search: Optional[str] = None,
) -> List[dict]:
    conn = get_connection()
    try:
        rows = conn.execute("SELECT * FROM facilities").fetchall()
        all_items = [row_to_facility_dict(r) for r in rows]
    finally:
        conn.close()

    results: List[Tuple[tuple, dict]] = []
    q = search.strip().lower() if search else None
    district_norm = district.strip().lower() if district else None
    state_norm = state.strip().lower() if state else None

    for item in all_items:
        if lat is not None and lng is not None:
            dist = haversine_km(lat, lng, item["lat"], item["lng"])
            item["distance_km"] = dist
        else:
            dist = None
            item["distance_km"] = None

        # Location filtering:
        # For urban users, match selected city/district across the whole city (or within max_distance_km).
        # For rural users, if no GPS is given, filter by district/state when provided.
        if district_norm and not (lat is not None and lng is not None):
            if item["district"].lower() != district_norm:
                continue
        elif state_norm and not (lat is not None and lng is not None):
            if item["state"].lower() != state_norm:
                continue

        if max_distance_km is not None and dist is not None and dist > max_distance_km:
            continue

        if facility_type and item["facility_type"] != facility_type:
            continue

        if specialty and not any(
            specialty.lower() in sp.lower() for sp in item["specialties"]
        ):
            continue

        if service and not any(
            service.lower() in sv.lower() for sv in item["services"]
        ):
            continue

        if max_fee_inr is not None:
            fee = item.get("consultation_fee_inr")
            if fee is None or fee > max_fee_inr:
                continue

        if ayushman_only and not item["ayushman_empanelled"]:
            continue

        if emergency_only and not item["emergency_available"]:
            continue

        if q:
            haystack = " ".join(
                [
                    item["name"],
                    item["address"],
                    item["district"],
                    item["facility_type"],
                    " ".join(item["specialties"]),
                    " ".join(item["services"]),
                ]
            ).lower()
            if q not in haystack:
                continue

        # Personalization & sorting
        if area_type == "rural":
            is_primary_rural = item["facility_type"] in PRIMARY_RURAL_TYPES
            is_govt = item["ownership"] == "government"
            tier_rank = 0 if is_primary_rural else (1 if is_govt else 2)
            dist_rank = dist if dist is not None else 9999.0

            if is_primary_rural:
                item["recommendation_reason"] = "Rural primary-care priority"
            elif is_govt:
                item["recommendation_reason"] = "Government healthcare centre"
            else:
                item["recommendation_reason"] = "Specialist / private option"

            sort_key = (tier_rank, dist_rank, -(item["rating"] or 0.0))
        else:
            # Urban: discover across the whole selected city; rank city match & rating
            city_match = (
                0
                if (district_norm and item["district"].lower() == district_norm)
                else 1
            )
            rating_score = -(item["rating"] or 0.0)
            dist_rank = dist if dist is not None else 9999.0

            if item["facility_type"] == "doctor":
                item["recommendation_reason"] = f"City specialist in {item['district']}"
            elif item["ayushman_empanelled"]:
                item["recommendation_reason"] = f"Ayushman-empanelled in {item['district']}"
            else:
                item["recommendation_reason"] = f"Verified demo listing in {item['district']}"

            sort_key = (city_match, rating_score, dist_rank)

        results.append((sort_key, item))

    results.sort(key=lambda pair: pair[0])
    return [pair[1] for pair in results]
