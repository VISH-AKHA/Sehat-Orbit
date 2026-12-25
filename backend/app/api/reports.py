from fastapi import APIRouter, Depends, File, Form, Request, Response, UploadFile
from fastapi.responses import FileResponse

from app.core.security import require_patient_or_caregiver
from app.schemas.referral_planner import ReminderOut
from app.schemas.report import (
    MedicalReportOut,
    ReportReminderCreateRequest,
    ReportReviewRequest,
)
from app.services.report_service import (
    create_reminder_from_report,
    delete_report,
    get_report_by_id,
    get_report_file_content,
    get_report_presigned_download,
    list_user_reports,
    review_and_update_report,
    upload_and_analyse_report,
)

router = APIRouter(prefix="/reports", tags=["Medical Report Analyser"])


@router.post("/upload", response_model=MedicalReportOut, status_code=201)
async def upload_report(
    request: Request,
    file: UploadFile = File(...),
    consent_accepted: bool = Form(False),
    current_user: dict = Depends(require_patient_or_caregiver),
) -> MedicalReportOut:
    ip = request.client.host if request.client else "unknown"
    result = await upload_and_analyse_report(
        user_id=current_user["id"],
        file=file,
        consent_accepted=consent_accepted,
        ip_address=ip,
    )
    return MedicalReportOut(**result)


@router.get("")
def read_own_reports(
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    items = [MedicalReportOut(**r) for r in list_user_reports(current_user["id"])]
    return {"items": items, "total": len(items)}


@router.get("/{report_id}", response_model=MedicalReportOut)
def read_report_detail(
    report_id: str,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> MedicalReportOut:
    return MedicalReportOut(**get_report_by_id(current_user["id"], report_id))


@router.get("/{report_id}/file")
def download_own_report_file(
    report_id: str,
    current_user: dict = Depends(require_patient_or_caregiver),
):
    path, content, mime, orig_name = get_report_file_content(current_user["id"], report_id)
    if content is not None:
        return Response(
            content=content,
            media_type=mime,
            headers={"Content-Disposition": f'inline; filename="{orig_name}"'},
        )
    return FileResponse(path=path, media_type=mime, filename=orig_name)


@router.get("/{report_id}/presigned-url")
def read_report_presigned_url(
    report_id: str,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    return get_report_presigned_download(current_user["id"], report_id)


@router.put("/{report_id}/review", response_model=MedicalReportOut)
def review_report(
    report_id: str,
    payload: ReportReviewRequest,
    request: Request,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> MedicalReportOut:
    ip = request.client.host if request.client else "unknown"
    return MedicalReportOut(
        **review_and_update_report(current_user["id"], report_id, payload, ip)
    )


@router.post("/{report_id}/create-reminder", response_model=ReminderOut, status_code=201)
def create_report_followup_reminder(
    report_id: str,
    payload: ReportReminderCreateRequest,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> ReminderOut:
    return ReminderOut(
        **create_reminder_from_report(current_user["id"], report_id, payload)
    )


@router.delete("/{report_id}")
def remove_report(
    report_id: str,
    request: Request,
    current_user: dict = Depends(require_patient_or_caregiver),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    delete_report(current_user["id"], report_id, ip_address=ip)
    return {"status": "deleted", "id": report_id}
