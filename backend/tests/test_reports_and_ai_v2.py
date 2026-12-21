import io
import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from PIL import Image
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app


def _reg_patient(client: TestClient, prefix: str) -> str:
    email = f"{prefix}-{uuid.uuid4().hex[:8]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"full_name": prefix, "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_ai_assistant_contextual_faq_and_followups():
    with TestClient(app) as client:
        for lang, msg in [
            ("en", "I have a fever since yesterday"),
            ("hi", "मुझे कल से बुखार है"),
            ("hinglish", "Mujhe kal se bukhar hai"),
        ]:
            res = client.post(
                "/api/v1/assistant/chat",
                json={"message": msg, "language": lang, "district": "Bhopal"},
            )
            assert res.status_code == 200
            data = res.json()
            assert data["safety_status"] == "safe"
            assert len(data["follow_up_questions"]) >= 2
            assert data["recommended_specialty"] is not None

        # Safety still blocks diagnosis/prescriptions
        unsafe = client.post(
            "/api/v1/assistant/chat",
            json={"message": "Prescribe tablet dosage in mg for fever", "language": "en"},
        )
        assert unsafe.status_code == 200
        assert unsafe.json()["safety_status"] == "restricted"

        # Breathing difficulties triggers emergency escalation
        breathing = client.post(
            "/api/v1/assistant/chat",
            json={"message": "I have cough and breathing difficulties", "language": "en"},
        )
        assert breathing.status_code == 200
        assert breathing.json()["safety_status"] == "emergency"


def test_medical_report_upload_security_reminder_and_delete():
    reset_rate_limiter()
    with TestClient(app) as client:
        # Unauthenticated -> 401
        assert client.get("/api/v1/reports").status_code == 401

        tok_a = _reg_patient(client, "repA")
        tok_b = _reg_patient(client, "repB")
        headers_a = {"Authorization": f"Bearer {tok_a}"}
        headers_b = {"Authorization": f"Bearer {tok_b}"}

        # Admin cannot access patient reports (403)
        settings = get_settings()
        adm_tok = client.post(
            "/api/v1/auth/login",
            json={
                "email": settings.admin_bootstrap_email,
                "password": settings.admin_bootstrap_password,
            },
        ).json()["access_token"]
        assert (
            client.get(
                "/api/v1/reports", headers={"Authorization": f"Bearer {adm_tok}"}
            ).status_code
            == 403
        )

        # Create valid PNG in memory
        buf = io.BytesIO()
        Image.new("RGB", (80, 80), color="white").save(buf, format="PNG")
        png_bytes = buf.getvalue()

        # Missing consent -> 400
        no_consent = client.post(
            "/api/v1/reports/upload",
            headers=headers_a,
            data={"consent_accepted": "false"},
            files={"file": ("lab.png", png_bytes, "image/png")},
        )
        assert no_consent.status_code == 400

        # Invalid extension / spoofed content -> 400
        bad_file = client.post(
            "/api/v1/reports/upload",
            headers=headers_a,
            data={"consent_accepted": "true"},
            files={"file": ("evil.txt", b"hello", "text/plain")},
        )
        assert bad_file.status_code == 400

        # Valid PNG upload -> 201, manual_review_needed (never invents values)
        ok_png = client.post(
            "/api/v1/reports/upload",
            headers=headers_a,
            data={"consent_accepted": "true"},
            files={"file": ("cbc_scan.png", png_bytes, "image/png")},
        )
        assert ok_png.status_code == 201
        rep_id = ok_png.json()["id"]
        assert ok_png.json()["extraction_status"] == "manual_review_needed"
        assert ok_png.json()["extracted_tests"] == []

        # User B cannot view or delete User A's report (403)
        assert (
            client.get(f"/api/v1/reports/{rep_id}", headers=headers_b).status_code
            == 403
        )
        assert (
            client.delete(f"/api/v1/reports/{rep_id}", headers=headers_b).status_code
            == 403
        )

        # Create follow-up reminder from report -> synced to planner
        rem = client.post(
            f"/api/v1/reports/{rep_id}/create-reminder",
            headers=headers_a,
            json={
                "title": "Follow-up CBC Review",
                "due_at": "2026-12-28T10:00",
                "notes": "Bring report",
            },
        )
        assert rem.status_code == 201
        planner = client.get("/api/v1/planner", headers=headers_a).json()
        assert any(r["title"] == "Follow-up CBC Review" for r in planner["reminders"])

        # Hard delete report
        deleted = client.delete(f"/api/v1/reports/{rep_id}", headers=headers_a)
        assert deleted.status_code == 200
        assert (
            client.get(f"/api/v1/reports/{rep_id}", headers=headers_a).status_code
            == 404
        )
