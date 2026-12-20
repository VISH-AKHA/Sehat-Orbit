from typing import Optional
from fastapi import APIRouter, HTTPException, Query
from app.schemas.scheme import (
    EligibilityCheckRequest,
    EligibilityCheckResponse,
    SchemeListResponse,
    SchemeOut,
)
from app.services.scheme_service import (
    evaluate_scheme_eligibility,
    get_scheme_by_id,
    list_schemes,
)

router = APIRouter(prefix="/schemes", tags=["Government Schemes"])


@router.get("", response_model=SchemeListResponse)
def get_schemes(
    search: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    level: Optional[str] = Query(None, pattern="^(central|state)$"),
    active_only: bool = Query(True),
) -> SchemeListResponse:
    items = list_schemes(
        search=search, state=state, level=level, active_only=active_only
    )
    return SchemeListResponse(
        items=[SchemeOut(**item) for item in items],
        total=len(items),
    )


@router.get("/{scheme_id}", response_model=SchemeOut)
def get_scheme_detail(scheme_id: str) -> SchemeOut:
    item = get_scheme_by_id(scheme_id)
    if not item:
        raise HTTPException(status_code=404, detail="Scheme not found")
    return SchemeOut(**item)


@router.post("/check-eligibility", response_model=EligibilityCheckResponse)
def check_scheme_eligibility(
    payload: EligibilityCheckRequest,
) -> EligibilityCheckResponse:
    matches = evaluate_scheme_eligibility(payload)
    return EligibilityCheckResponse(matches=matches, total=len(matches))
