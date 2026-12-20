from typing import Optional
from fastapi import APIRouter, Depends, Query, Request

from app.core.security import require_admin
from app.schemas.admin import (
    AdminCostCreate,
    AdminCostUpdate,
    AdminFacilityCreate,
    AdminFacilityUpdate,
    AdminSchemeUpdate,
    DemoToggleRequest,
    FacilityVerifyRequest,
    RoleUpdateRequest,
)
from app.schemas.institution import InstitutionApprovalRequest
from app.services.institution_service import (
    approve_institution,
    list_all_institutions,
)
from app.services.admin_service import (
    create_admin_cost,
    create_admin_facility,
    delete_admin_facility,
    get_admin_logs,
    get_admin_overview,
    list_admin_costs,
    list_admin_facilities,
    list_admin_users,
    update_admin_cost,
    update_admin_facility,
    update_admin_scheme,
    update_user_role,
    verify_admin_facility,
)
from app.services.referral_service import get_referral_pathways
from app.services.scheme_service import list_schemes

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])


@router.get("/overview")
def admin_overview(_admin: dict = Depends(require_admin)) -> dict:
    return get_admin_overview()


@router.get("/facilities")
def admin_list_facilities(
    page: int = Query(1, ge=1),
    page_size: int = Query(10, ge=1, le=50),
    search: Optional[str] = Query(None),
    verification_status: Optional[str] = Query(None),
    is_demo: Optional[bool] = Query(None),
    _admin: dict = Depends(require_admin),
) -> dict:
    return list_admin_facilities(
        page=page,
        page_size=page_size,
        search=search,
        verification_status=verification_status,
        is_demo=is_demo,
    )


@router.post("/facilities", status_code=201)
def admin_add_facility(
    payload: AdminFacilityCreate,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return create_admin_facility(payload, admin["id"], ip)


@router.put("/facilities/{facility_id}")
def admin_edit_facility(
    facility_id: str,
    payload: AdminFacilityUpdate,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return update_admin_facility(facility_id, payload, admin["id"], ip)


@router.delete("/facilities/{facility_id}")
def admin_remove_facility(
    facility_id: str,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    delete_admin_facility(facility_id, admin["id"], ip)
    return {"status": "deleted", "id": facility_id}


@router.post("/facilities/{facility_id}/verify")
def admin_verify_facility(
    facility_id: str,
    payload: FacilityVerifyRequest,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return verify_admin_facility(facility_id, payload, admin["id"], ip)


@router.get("/costs")
def admin_list_costs(_admin: dict = Depends(require_admin)) -> dict:
    items = list_admin_costs()
    return {"items": items, "total": len(items)}


@router.post("/costs", status_code=201)
def admin_add_cost(
    payload: AdminCostCreate,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return create_admin_cost(payload, admin["id"], ip)


@router.put("/costs/{cost_id}")
def admin_edit_cost(
    cost_id: str,
    payload: AdminCostUpdate,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return update_admin_cost(cost_id, payload, admin["id"], ip)


@router.get("/schemes")
def admin_list_schemes(_admin: dict = Depends(require_admin)) -> dict:
    items = list_schemes(active_only=False)
    return {"items": items, "total": len(items)}


@router.put("/schemes/{scheme_id}")
def admin_edit_scheme(
    scheme_id: str,
    payload: AdminSchemeUpdate,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return update_admin_scheme(scheme_id, payload, admin["id"], ip)


@router.get("/referrals")
def admin_review_referrals(_admin: dict = Depends(require_admin)) -> dict:
    return get_referral_pathways().model_dump()


@router.post("/demo/toggle")
def admin_toggle_demo(
    payload: DemoToggleRequest,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    if payload.target_type == "facility":
        return update_admin_facility(
            payload.target_id,
            AdminFacilityUpdate(is_demo=payload.is_demo),
            admin["id"],
            ip,
        )
    return update_admin_cost(
        payload.target_id,
        AdminCostUpdate(is_demo=payload.is_demo),
        admin["id"],
        ip,
    )


@router.get("/users")
def admin_get_users(_admin: dict = Depends(require_admin)) -> dict:
    items = list_admin_users()
    return {"items": items, "total": len(items)}


@router.patch("/users/{user_id}/role")
def admin_change_role(
    user_id: str,
    payload: RoleUpdateRequest,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return update_user_role(user_id, payload.role, admin["id"], ip)


@router.get("/logs")
def admin_audit_logs(_admin: dict = Depends(require_admin)) -> dict:
    logs = get_admin_logs(limit=50)
    return {"items": logs, "total": len(logs)}


@router.get("/institutions")
def admin_list_institutions(_admin: dict = Depends(require_admin)) -> dict:
    items = list_all_institutions()
    return {"items": items, "total": len(items)}


@router.post("/institutions/{account_id}/approve")
def admin_approve_institution(
    account_id: str,
    payload: InstitutionApprovalRequest,
    request: Request,
    admin: dict = Depends(require_admin),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    return approve_institution(account_id, payload, admin["id"], ip)
