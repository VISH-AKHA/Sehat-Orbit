from typing import Optional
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
    return FacilityListResponse(
        items=[FacilityOut(**item) for item in items],
        total=len(items),
        area_type=area_type,
    )


@router.get("/meta/filters", response_model=FacilityFilterMeta)
def facility_filter_metadata() -> FacilityFilterMeta:
    return FacilityFilterMeta(**get_filter_metadata())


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
    return FacilityOut(**item)
