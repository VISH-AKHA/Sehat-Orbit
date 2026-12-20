from fastapi import APIRouter, Depends, Request, Response

from app.api.auth import _set_session_cookie
from app.core.security import check_rate_limit, require_institution
from app.schemas.institution import (
    EnquiryCreateRequest,
    EnquiryStatusUpdate,
    InstitutionFacilityUpdateRequest,
    InstitutionRegisterRequest,
    PlanSelectRequest,
    StaffCreateRequest,
)
from app.services.institution_service import (
    add_institution_staff,
    create_facility_enquiry,
    get_full_institution_portal,
    list_institution_enquiries,
    list_institution_staff,
    register_institution,
    select_institution_plan,
    submit_facility_for_verification,
    update_enquiry_status,
    update_institution_facility,
)

router = APIRouter(tags=["Institutional Portal"])


@router.post("/institution/register", status_code=201)
def institution_register(
    payload: InstitutionRegisterRequest, request: Request, response: Response
) -> dict:
    ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"inst_reg:{ip}", max_requests=10, window_seconds=60)
    result = register_institution(payload, ip)
    _set_session_cookie(response, result["access_token"])
    return result


@router.get("/institution/portal")
def institution_portal(current_user: dict = Depends(require_institution)) -> dict:
    return get_full_institution_portal(current_user["id"])


@router.put("/institution/facility")
def institution_update_facility(
    payload: InstitutionFacilityUpdateRequest,
    request: Request,
    current_user: dict = Depends(require_institution),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return update_institution_facility(current_user["id"], payload, ip)


@router.post("/institution/facility/submit-verification")
def institution_submit_verification(
    request: Request,
    current_user: dict = Depends(require_institution),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return submit_facility_for_verification(current_user["id"], ip)


@router.get("/institution/staff")
def institution_staff_list(current_user: dict = Depends(require_institution)) -> dict:
    items = list_institution_staff(current_user["id"])
    return {"items": items, "total": len(items)}


@router.post("/institution/staff", status_code=201)
def institution_staff_add(
    payload: StaffCreateRequest,
    request: Request,
    current_user: dict = Depends(require_institution),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return add_institution_staff(current_user["id"], payload, ip)


@router.post("/institution/subscription/select")
def institution_select_plan(
    payload: PlanSelectRequest,
    request: Request,
    current_user: dict = Depends(require_institution),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return select_institution_plan(current_user["id"], payload.plan_code, ip)


@router.post("/facilities/{facility_id}/enquiries", status_code=201)
def submit_facility_enquiry(
    facility_id: str, payload: EnquiryCreateRequest
) -> dict:
    return create_facility_enquiry(facility_id, payload)


@router.get("/institution/enquiries")
def institution_enquiries_list(
    current_user: dict = Depends(require_institution),
) -> dict:
    items = list_institution_enquiries(current_user["id"])
    return {"items": items, "total": len(items)}


@router.patch("/institution/enquiries/{enquiry_id}")
def institution_enquiry_update(
    enquiry_id: str,
    payload: EnquiryStatusUpdate,
    current_user: dict = Depends(require_institution),
) -> dict:
    return update_enquiry_status(current_user["id"], enquiry_id, payload.status)
