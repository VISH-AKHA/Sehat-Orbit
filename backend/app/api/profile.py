from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.core.security import require_patient_or_caregiver
from app.schemas.auth import PatientProfileOut, PatientProfilePayload
from app.services.auth_service import get_patient_profile, upsert_patient_profile

router = APIRouter(prefix="/profile", tags=["Patient Profile"])


@router.get("", response_model=PatientProfileOut)
def read_own_profile(
    current_user: dict = Depends(require_patient_or_caregiver),
) -> PatientProfileOut:
    return PatientProfileOut(**get_patient_profile(current_user["id"]))


@router.put("", response_model=PatientProfileOut)
def update_own_profile(
    payload: PatientProfilePayload,
    request: Request,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> PatientProfileOut:
    ip = request.client.host if request.client else "unknown"
    return PatientProfileOut(
        **upsert_patient_profile(current_user["id"], payload, ip_address=ip)
    )


@router.get("/{target_user_id}", response_model=PatientProfileOut)
def read_profile_by_id(
    target_user_id: str,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> PatientProfileOut:
    if target_user_id != current_user["id"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to access another patient's profile.",
        )
    return PatientProfileOut(**get_patient_profile(current_user["id"]))
