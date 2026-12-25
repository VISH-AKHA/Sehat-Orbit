import io
import json
import os
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import List, Optional, Tuple

from fastapi import HTTPException, UploadFile, status
from PIL import Image
from pypdf import PdfReader

from app.core.config import get_settings
from app.core.security import record_audit_log
from app.db.database import get_connection, init_db
from app.schemas.referral_planner import ReminderCreate
from app.schemas.report import ReportReminderCreateRequest, ReportReviewRequest
from app.services.aws_s3_service import (
    build_s3_report_key,
    delete_report_from_s3,
    download_report_from_s3,
    generate_report_presigned_url,
    is_s3_enabled,
    upload_report_to_s3,
)
from app.services.planner_service import create_reminder

_DEFAULT_UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads" / "reports"
_ENV_UPLOAD_DIR = os.getenv("UPLOAD_DIR") or get_settings().upload_dir
UPLOAD_DIR = Path(_ENV_UPLOAD_DIR).expanduser() if _ENV_UPLOAD_DIR else _DEFAULT_UPLOAD_DIR
MAX_FILE_BYTES = 5 * 1024 * 1024  # 5 MB
_OCR_ENGINE = None


def _run_ocr_on_image_bytes(image_bytes: bytes) -> str:
    """Run local RapidOCR on image bytes if available; return extracted text or ''."""
    global _OCR_ENGINE
    try:
        if _OCR_ENGINE is None:
            from rapidocr_onnxruntime import RapidOCR
            _OCR_ENGINE = RapidOCR()
        result, _ = _OCR_ENGINE(image_bytes)
        if not result:
            return ""
        return "\n".join(line[1] for line in result if len(line) >= 2 and line[1])
    except Exception:
        return ""

ALLOWED_EXTENSIONS = {
    ".pdf": "application/pdf",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
}

COMMON_TEST_EXPLANATIONS = {
    "hemoglobin": ("Hemoglobin", "carries oxygen in red blood cells"),
    "hb": ("Hemoglobin", "carries oxygen in red blood cells"),
    "wbc": ("WBC Count", "white blood cells that help fight infection"),
    "rbc": ("RBC Count", "red blood cells that carry oxygen"),
    "platelet": ("Platelets", "blood cells that help with clotting"),
    "glucose": ("Blood Glucose", "blood sugar level"),
    "fasting": ("Fasting Blood Sugar", "blood sugar measured after fasting"),
    "hba1c": ("HbA1c", "3-month average blood sugar indicator"),
    "creatinine": ("Creatinine", "a marker used to check kidney filtration"),
    "cholesterol": ("Total Cholesterol", "blood lipid / fat level"),
    "tsh": ("TSH", "thyroid-stimulating hormone"),
}


def _validate_magic_bytes(ext: str, content: bytes) -> bool:
    if ext == ".pdf":
        return content.startswith(b"%PDF")
    if ext == ".png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if ext in {".jpg", ".jpeg"}:
        return content.startswith(b"\xff\xd8\xff")
    return False


def _parse_report_text(raw_text: str) -> Tuple[Optional[str], List[dict], Optional[str], Optional[str]]:
    """Extract only explicitly present dates, test values/units, and follow-up lines."""
    date_match = re.search(
        r"\b(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})\b", raw_text
    )
    report_date = date_match.group(1) if date_match else None

    tests: List[dict] = []
    seen_names = set()
    skip_keywords = ("date", "follow", "review", "revisit", "consult", "phone", "mobile", "patient", "age", "id")
    test_pattern = re.compile(
        r"(?im)^([A-Za-z][A-Za-z0-9\s\(\)/-]{1,35})[:\-\s]+(\d+(?:\.\d+)?)\s*(g/dL|mg/dL|%|/cumm|10\^3/uL|mIU/L|U/L|mmol/L)?$"
    )
    for line in raw_text.splitlines():
        stripped = line.strip()
        low = stripped.lower()
        if any(k in low for k in skip_keywords):
            continue
        m = test_pattern.match(stripped)
        if not m:
            continue
        name = m.group(1).strip()
        val = m.group(2).strip()
        unit = (m.group(3) or "").strip()
        if name.lower() not in seen_names and len(tests) < 12:
            seen_names.add(name.lower())
            tests.append({"test_name": name, "value": val, "unit": unit})

    follow_up_instructions = None
    follow_up_date = None
    for line in raw_text.splitlines():
        low = line.lower()
        if any(k in low for k in ["follow up", "follow-up", "revisit", "review after", "repeat", "consult"]):
            follow_up_instructions = line.strip()[:220]
            f_date = re.search(
                r"\b(\d{4}-\d{2}-\d{2}|\d{2}[/-]\d{2}[/-]\d{4})\b", line
            )
            if f_date:
                follow_up_date = f_date.group(1)
            break

    return report_date, tests, follow_up_instructions, follow_up_date


def _build_summaries(
    tests: List[dict],
    report_date: Optional[str],
    follow_up_instructions: Optional[str],
    extraction_status: str,
) -> Tuple[str, str]:
    if extraction_status == "manual_review_needed":
        en = (
            "Your image report was securely uploaded, but automated OCR for scanned images "
            "is not installed in this local environment. Please review your physical report "
            "and confirm any follow-up date below—Sehat Orbit never invents missing values."
        )
        hi = (
            "आपकी रिपोर्ट फोटो सुरक्षित रूप से अपलोड हो गई है, लेकिन इस लोकल सिस्टम में स्कैन की गई "
            "फोटो पढ़ने के लिए OCR उपलब्ध नहीं है। कृपया अपनी रिपोर्ट देखकर नीचे फॉलो-अप तिथि स्वयं दर्ज करें—"
            "सेहत ऑर्बिट कोई भी मान या तिथि अपने मन से नहीं बनाता।"
        )
        return en, hi

    if not tests:
        en = (
            "Your PDF report was uploaded and scanned. No structured lab values were automatically "
            "detected. You can still review follow-up instructions or add a reminder manually."
        )
        hi = (
            "आपकी PDF रिपोर्ट अपलोड और स्कैन की गई। कोई स्पष्ट लैब मान स्वतः नहीं मिला। "
            "आप नीचे फॉलो-अप निर्देश देखकर मैन्युअल रूप से रिमाइंडर जोड़ सकते हैं।"
        )
        return en, hi

    explained_en = []
    explained_hi = []
    for t in tests[:5]:
        t_low = t["test_name"].lower()
        desc = next(
            (v[1] for k, v in COMMON_TEST_EXPLANATIONS.items() if k in t_low),
            "recorded laboratory parameter",
        )
        unit_str = f" {t['unit']}" if t["unit"] else ""
        explained_en.append(f"{t['test_name']} ({t['value']}{unit_str} — {desc})")
        explained_hi.append(f"{t['test_name']}: {t['value']}{unit_str}")

    date_note_en = f" Report date: {report_date}." if report_date else ""
    date_note_hi = f" रिपोर्ट तिथि: {report_date}।" if report_date else ""
    fu_en = f" Documented follow-up: {follow_up_instructions}." if follow_up_instructions else ""
    fu_hi = f" फॉलो-अप निर्देश: {follow_up_instructions}।" if follow_up_instructions else ""

    en = (
        f"Extracted values from your report:{date_note_en} "
        + "; ".join(explained_en)
        + f".{fu_en} Please share these results with a qualified doctor for medical interpretation."
    )
    hi = (
        f"आपकी रिपोर्ट से प्राप्त प्रमुख मान:{date_note_hi} "
        + "; ".join(explained_hi)
        + f"।{fu_hi} सटीक चिकित्सकीय सलाह के लिए कृपया डॉक्टर को रिपोर्ट दिखाएं।"
    )
    return en, hi


async def upload_and_analyse_report(
    user_id: str,
    file: UploadFile,
    consent_accepted: bool,
    ip_address: Optional[str],
) -> dict:
    if not consent_accepted:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit patient consent is required before uploading a medical report.",
        )

    orig_name = file.filename or "report"
    ext = Path(orig_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF, JPG, and PNG medical reports are supported.",
        )

    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")
    if len(content) > MAX_FILE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="File size exceeds the 5 MB limit.",
        )
    if not _validate_magic_bytes(ext, content):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match the declared PDF/JPG/PNG format.",
        )

    report_id = f"rep-{uuid.uuid4().hex[:10]}"
    use_s3 = is_s3_enabled()
    if use_s3:
        s3_key = build_s3_report_key(user_id, report_id, ext)
        stored_filename = f"s3://{s3_key}"
        stored_path = None
    else:
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
        stored_filename = f"{report_id}{ext}"
        stored_path = UPLOAD_DIR / stored_filename
        stored_path.write_bytes(content)

    report_date: Optional[str] = None
    tests: List[dict] = []
    follow_up_instructions: Optional[str] = None
    follow_up_date: Optional[str] = None
    extraction_status = "extracted"

    if ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(content))
            raw_text = "\n".join(page.extract_text() or "" for page in reader.pages[:10])
            if not raw_text.strip():
                # Fallback to OCR on embedded images inside scanned PDFs
                ocr_chunks = []
                for page in reader.pages[:5]:
                    for img_file in getattr(page, "images", []):
                        txt = _run_ocr_on_image_bytes(img_file.data)
                        if txt:
                            ocr_chunks.append(txt)
                raw_text = "\n".join(ocr_chunks)
                if raw_text.strip():
                    extraction_status = "ocr_extracted_unconfirmed"
            if raw_text.strip():
                report_date, tests, follow_up_instructions, follow_up_date = _parse_report_text(raw_text)
            else:
                extraction_status = "manual_review_needed"
        except Exception:
            extraction_status = "manual_review_needed"
    else:
        try:
            img = Image.open(io.BytesIO(content))
            img.verify()
        except Exception:
            if stored_path is not None:
                stored_path.unlink(missing_ok=True)
            raise HTTPException(status_code=400, detail="Invalid or corrupted image file.")
        ocr_text = _run_ocr_on_image_bytes(content)
        if ocr_text.strip():
            report_date, tests, follow_up_instructions, follow_up_date = _parse_report_text(ocr_text)
            extraction_status = "ocr_extracted_unconfirmed"
        else:
            extraction_status = "manual_review_needed"

    if use_s3:
        upload_report_to_s3(stored_filename[5:], content, ALLOWED_EXTENSIONS[ext])

    summary_en, summary_hi = _build_summaries(
        tests, report_date, follow_up_instructions, extraction_status
    )
    now = datetime.now(timezone.utc).isoformat()
    mime_type = ALLOWED_EXTENSIONS[ext]

    init_db()
    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO medical_reports (
                id, user_id, original_filename, stored_filename, mime_type,
                file_size_bytes, consent_accepted, report_date, extracted_tests,
                follow_up_instructions, follow_up_date, summary_en, summary_hi,
                extraction_status, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                report_id,
                user_id,
                Path(orig_name).name[:120],
                stored_filename,
                mime_type,
                len(content),
                1,
                report_date,
                json.dumps(tests),
                follow_up_instructions,
                follow_up_date,
                summary_en,
                summary_hi,
                extraction_status,
                now,
            ),
        )
        conn.commit()
    finally:
        conn.close()

    record_audit_log("report_upload", "success", user_id=user_id, ip_address=ip_address, detail=report_id)
    return get_report_by_id(user_id, report_id)


def _row_to_report(row) -> dict:
    return {
        "id": row["id"],
        "user_id": row["user_id"],
        "original_filename": row["original_filename"],
        "mime_type": row["mime_type"],
        "file_size_bytes": row["file_size_bytes"],
        "consent_accepted": bool(row["consent_accepted"]),
        "report_date": row["report_date"],
        "extracted_tests": json.loads(row["extracted_tests"]),
        "follow_up_instructions": row["follow_up_instructions"],
        "follow_up_date": row["follow_up_date"],
        "summary_en": row["summary_en"],
        "summary_hi": row["summary_hi"],
        "extraction_status": row["extraction_status"],
        "created_at": row["created_at"],
    }


def list_user_reports(user_id: str) -> List[dict]:
    init_db()
    conn = get_connection()
    try:
        rows = conn.execute(
            "SELECT * FROM medical_reports WHERE user_id = ? ORDER BY created_at DESC",
            (user_id,),
        ).fetchall()
        return [_row_to_report(r) for r in rows]
    finally:
        conn.close()


def get_report_by_id(user_id: str, report_id: str) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM medical_reports WHERE id = ?", (report_id,)
        ).fetchone()
    finally:
        conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Medical report not found.")
    if row["user_id"] != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not authorized to access another patient's medical report.",
        )
    return _row_to_report(row)


def review_and_update_report(
    user_id: str,
    report_id: str,
    payload: ReportReviewRequest,
    ip_address: Optional[str],
) -> dict:
    get_report_by_id(user_id, report_id)
    tests_list = [t.model_dump() for t in payload.extracted_tests]
    summary_en, summary_hi = _build_summaries(
        tests_list,
        payload.report_date,
        payload.follow_up_instructions,
        "user_confirmed",
    )
    conn = get_connection()
    try:
        conn.execute(
            """
            UPDATE medical_reports SET
                report_date = ?,
                extracted_tests = ?,
                follow_up_instructions = ?,
                follow_up_date = ?,
                summary_en = ?,
                summary_hi = ?,
                extraction_status = 'user_confirmed'
            WHERE id = ? AND user_id = ?
            """,
            (
                payload.report_date,
                json.dumps(tests_list),
                payload.follow_up_instructions,
                payload.follow_up_date,
                summary_en,
                summary_hi,
                report_id,
                user_id,
            ),
        )
        conn.commit()
    finally:
        conn.close()
    record_audit_log("report_review_confirm", "success", user_id=user_id, ip_address=ip_address, detail=report_id)
    return get_report_by_id(user_id, report_id)


def get_report_file_content(
    user_id: str, report_id: str
) -> Tuple[Optional[Path], Optional[bytes], str, str]:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM medical_reports WHERE id = ?", (report_id,)
        ).fetchone()
    finally:
        conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Medical report not found.")
    if row["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Unauthorized access to report file.")
    stored = row["stored_filename"]
    if stored.startswith("s3://"):
        data = download_report_from_s3(stored[5:])
        return None, data, row["mime_type"], row["original_filename"]
    path = UPLOAD_DIR / stored
    if not path.exists():
        raise HTTPException(status_code=404, detail="Stored report file missing.")
    return path, None, row["mime_type"], row["original_filename"]


def get_report_presigned_download(user_id: str, report_id: str) -> dict:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM medical_reports WHERE id = ?", (report_id,)
        ).fetchone()
    finally:
        conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Medical report not found.")
    if row["user_id"] != user_id:
        raise HTTPException(status_code=403, detail="Unauthorized access to report file.")
    stored = row["stored_filename"]
    if stored.startswith("s3://"):
        url, ttl = generate_report_presigned_url(
            stored[5:], row["original_filename"], row["mime_type"]
        )
        return {
            "url": url,
            "expires_in_seconds": ttl,
            "storage_backend": "s3",
        }
    return {
        "url": f"/api/v1/reports/{report_id}/file",
        "expires_in_seconds": None,
        "storage_backend": "local",
    }


def create_reminder_from_report(
    user_id: str, report_id: str, payload: ReportReminderCreateRequest
) -> dict:
    report = get_report_by_id(user_id, report_id)
    notes = payload.notes.strip() or (
        f"From report: {report['original_filename']}"
    )
    return create_reminder(
        user_id,
        ReminderCreate(
            reminder_type="followup",
            title=payload.title.strip(),
            due_at=payload.due_at.strip(),
            notes=notes[:240],
        ),
    )


def delete_report(user_id: str, report_id: str, ip_address: Optional[str]) -> None:
    init_db()
    conn = get_connection()
    try:
        row = conn.execute(
            "SELECT * FROM medical_reports WHERE id = ?", (report_id,)
        ).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Medical report not found.")
        if row["user_id"] != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not authorized to delete another patient's medical report.",
            )
        stored = row["stored_filename"]
        if stored.startswith("s3://"):
            delete_report_from_s3(stored[5:])
        else:
            stored_path = UPLOAD_DIR / stored
            stored_path.unlink(missing_ok=True)
        conn.execute(
            "DELETE FROM medical_reports WHERE id = ? AND user_id = ?",
            (report_id, user_id),
        )
        conn.commit()
    finally:
        conn.close()
    record_audit_log("report_delete", "success", user_id=user_id, ip_address=ip_address, detail=report_id)
