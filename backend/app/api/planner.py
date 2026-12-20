from fastapi import APIRouter, Depends

from app.core.security import require_patient_or_caregiver
from app.schemas.referral_planner import (
    AppointmentCreate,
    AppointmentOut,
    AppointmentUpdate,
    PlannerOverviewResponse,
    ReminderCreate,
    ReminderOut,
    ReminderUpdate,
)
from app.services.planner_service import (
    create_appointment,
    create_reminder,
    delete_appointment,
    get_planner_overview,
    update_appointment,
    update_reminder,
)

router = APIRouter(prefix="/planner", tags=["Personal Healthcare Planner"])


@router.get("", response_model=PlannerOverviewResponse)
def read_planner(
    current_user: dict = Depends(require_patient_or_caregiver),
) -> PlannerOverviewResponse:
    return PlannerOverviewResponse(**get_planner_overview(current_user["id"]))


@router.post("/appointments", response_model=AppointmentOut, status_code=201)
def add_appointment(
    payload: AppointmentCreate,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> AppointmentOut:
    return AppointmentOut(**create_appointment(current_user["id"], payload))


@router.put("/appointments/{appointment_id}", response_model=AppointmentOut)
def edit_appointment(
    appointment_id: str,
    payload: AppointmentUpdate,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> AppointmentOut:
    return AppointmentOut(
        **update_appointment(current_user["id"], appointment_id, payload)
    )


@router.delete("/appointments/{appointment_id}")
def remove_appointment(
    appointment_id: str,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    delete_appointment(current_user["id"], appointment_id)
    return {"status": "deleted", "id": appointment_id}


@router.post("/reminders", response_model=ReminderOut, status_code=201)
def add_reminder(
    payload: ReminderCreate,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> ReminderOut:
    return ReminderOut(**create_reminder(current_user["id"], payload))


@router.put("/reminders/{reminder_id}", response_model=ReminderOut)
def edit_reminder(
    reminder_id: str,
    payload: ReminderUpdate,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> ReminderOut:
    return ReminderOut(**update_reminder(current_user["id"], reminder_id, payload))
