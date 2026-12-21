from typing import Optional
import httpx
from fastapi import APIRouter, HTTPException, Query
from app.schemas.facility import (
    FacilityCompareRequest,
    FacilityCompareResponse,
    FacilityFilterMeta,
    FacilityListResponse,
    FacilityOut,
)
from app.services.facility_service import (
    get_facility_by_id,
    get_filter_metadata,
    search_facilities,
)
from app.services.institution_service import record_facility_engagement

router = APIRouter(prefix="/facilities", tags=["Facilities"])


@router.get("", response_model=FacilityListResponse)
def list_facilities(
    area_type: str = Query("rural", pattern="^(rural|urban)$"),
    lat: Optional[float] = Query(None),
    lng: Optional[float] = Query(None),
    state: Optional[str] = Query(None),
    district: Optional[str] = Query(None),
    facility_type: Optional[str] = Query(None),
    specialty: Optional[str] = Query(None),
    service: Optional[str] = Query(None),
    max_distance_km: Optional[float] = Query(None, ge=1, le=500),
    max_fee_inr: Optional[int] = Query(None, ge=0),
    ayushman_only: bool = Query(False),
    emergency_only: bool = Query(False),
    search: Optional[str] = Query(None),
) -> FacilityListResponse:
    items = search_facilities(
        area_type=area_type,
        lat=lat,
        lng=lng,
        state=state,
        district=district,
        facility_type=facility_type,
        specialty=specialty,
        service=service,
        max_distance_km=max_distance_km,
        max_fee_inr=max_fee_inr,
        ayushman_only=ayushman_only,
        emergency_only=emergency_only,
        search=search,
    )
    record_facility_engagement(
        [item["id"] for item in items[:20]], "discovery_impressions"
    )
    return FacilityListResponse(
        items=[FacilityOut(**item) for item in items],
        total=len(items),
        area_type=area_type,
    )


@router.get("/meta/filters", response_model=FacilityFilterMeta)
def facility_filter_metadata() -> FacilityFilterMeta:
    return FacilityFilterMeta(**get_filter_metadata())


_LOCAL_GEOCODE_FALLBACK = {
    "bhopal": (23.2599, 77.4126, "Bhopal, Madhya Pradesh"),
    "kolar road": (23.1731, 77.4203, "Kolar Road, Bhopal, Madhya Pradesh"),
    "mp nagar": (23.2332, 77.4343, "MP Nagar, Bhopal, Madhya Pradesh"),
    "bairagarh": (23.2719, 77.3338, "Bairagarh, Bhopal, Madhya Pradesh"),
    "sehore": (23.2030, 77.0844, "Sehore, Madhya Pradesh"),
    "raisen": (23.3315, 77.7897, "Raisen, Madhya Pradesh"),
    "vidisha": (23.5251, 77.8081, "Vidisha, Madhya Pradesh"),
    "narmadapuram": (22.7519, 77.7289, "Narmadapuram, Madhya Pradesh"),
    "varanasi": (25.3176, 82.9739, "Varanasi, Uttar Pradesh"),
    "lucknow": (26.8467, 80.9462, "Lucknow, Uttar Pradesh"),
    "delhi": (28.6139, 77.2090, "New Delhi, Delhi"),
}


@router.get("/geocode")
def geocode_location(q: str = Query(..., min_length=2, max_length=120)) -> dict:
    """Resolve an Indian city/locality via OpenStreetMap Nominatim with local fallback."""
    cleaned = q.strip()
    try:
        with httpx.Client(timeout=6.0) as client:
            resp = client.get(
                "https://nominatim.openstreetmap.org/search",
                params={"q": f"{cleaned}, India", "format": "json", "limit": 1},
                headers={"User-Agent": "SehatOrbit/1.0 (healthcare-discovery)"},
            )
            resp.raise_for_status()
            rows = resp.json()
            if rows:
                return {
                    "query": cleaned,
                    "lat": float(rows[0]["lat"]),
                    "lng": float(rows[0]["lon"]),
                    "display_name": rows[0].get("display_name", cleaned),
                    "source": "openstreetmap_nominatim",
                }
    except Exception:
        pass

    low = cleaned.lower()
    for key, (lat, lng, label) in _LOCAL_GEOCODE_FALLBACK.items():
        if key in low:
            return {
                "query": cleaned,
                "lat": lat,
                "lng": lng,
                "display_name": label,
                "source": "local_fallback",
            }
    raise HTTPException(status_code=404, detail="Location could not be geocoded.")


@router.post("/compare", response_model=FacilityCompareResponse)
def compare_facilities(payload: FacilityCompareRequest) -> FacilityCompareResponse:
    items = []
    for fid in payload.facility_ids:
        fac = get_facility_by_id(fid, lat=payload.lat, lng=payload.lng)
        if not fac:
            raise HTTPException(
                status_code=404,
                detail=f"Facility '{fid}' not found for comparison.",
            )
        items.append(FacilityOut(**fac))
    return FacilityCompareResponse(items=items, total=len(items))


@router.get("/{facility_id}", response_model=FacilityOut)
def facility_detail(
    facility_id: str,
    lat: Optional[float] = Query(None),
    lng: Optional[float] = Query(None),
) -> FacilityOut:
    item = get_facility_by_id(facility_id, lat=lat, lng=lng)
    if not item:
        raise HTTPException(status_code=404, detail="Facility not found")
    record_facility_engagement([facility_id], "profile_views")
    return FacilityOut(**item)
