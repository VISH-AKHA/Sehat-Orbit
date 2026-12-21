import hashlib
import hmac
import json
import sys
import uuid
from pathlib import Path
from unittest.mock import MagicMock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app
from app.services.payment_service import SANDBOX_SIGNING_SECRET


def _register_patient(client: TestClient, prefix: str) -> str:
    email = f"{prefix}-{uuid.uuid4().hex[:8]}@example.com"
    res = client.post(
        "/api/v1/auth/register",
        json={"full_name": prefix, "email": email, "password": "Password123!"},
    )
    assert res.status_code == 201
    return res.json()["access_token"]


def test_gemini_payload_and_timeout_fallback(monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.setenv("LLM_API_KEY", "test-gemini-key")
    monkeypatch.setenv("LLM_MODEL", "gemini-2.5-flash")
    get_settings.cache_clear()

    try:
        mock_resp = MagicMock()
        mock_resp.raise_for_status.return_value = None
        mock_resp.json.return_value = {
            "candidates": [{"content": {"parts": [{"text": "Consult a general physician for persistent fever."}]}}]
        }
        with patch("app.services.assistant_service.httpx.Client") as mock_client:
            mock_client.return_value.__enter__.return_value.post.return_value = mock_resp
            with TestClient(app) as client:
                res = client.post(
                    "/api/v1/assistant/chat",
                    json={
                        "message": "What should I do for fever?",
                        "language": "en",
                        "district": "Bhopal",
                        "history": [{"role": "user", "content": "Hi"}],
                    },
                )
                assert res.status_code == 200
                data = res.json()
                assert data["mode"] == "live_llm"
                assert data["provider"] == "gemini"
                sent_json = mock_client.return_value.__enter__.return_value.post.call_args.kwargs["json"]
                assert "system_instruction" in sent_json
                assert len(sent_json["contents"]) == 2

        # Timeout/error gracefully falls back to FAQ demo mode
        with patch("app.services.assistant_service.httpx.Client") as mock_client:
            mock_client.return_value.__enter__.return_value.post.side_effect = TimeoutError("timeout")
            with TestClient(app) as client:
                res = client.post(
                    "/api/v1/assistant/chat",
                    json={"message": "I have fever", "language": "en", "district": "Bhopal"},
                )
                assert res.status_code == 200
                assert res.json()["mode"] == "demo_fallback"
    finally:
        monkeypatch.delenv("LLM_PROVIDER", raising=False)
        monkeypatch.delenv("LLM_API_KEY", raising=False)
        monkeypatch.delenv("LLM_MODEL", raising=False)
        get_settings.cache_clear()


def test_openstreetmap_geocode_with_local_fallback():
    with TestClient(app) as client:
        with patch("app.api.facilities.httpx.Client") as mock_client:
            mock_client.return_value.__enter__.return_value.get.side_effect = TimeoutError("offline")
            res = client.get("/api/v1/facilities/geocode", params={"q": "MP Nagar Bhopal"})
            assert res.status_code == 200
            data = res.json()
            assert data["source"] == "local_fallback"
            assert 22.9 <= data["lat"] <= 23.5


def test_razorpay_test_mode_only_and_webhook_hmac(monkeypatch):
    reset_rate_limiter()
    with TestClient(app) as client:
        tok = _register_patient(client, "whuser")
        headers = {"Authorization": f"Bearer {tok}"}

        sess = client.post(
            "/api/v1/guidance/sessions",
            headers=headers,
            json={"topic": "General Physician", "area_type": "rural", "district": "Bhopal"},
        ).json()

        # Live keys must be rejected when Test Mode only is enforced
        monkeypatch.setenv("RAZORPAY_KEY_ID", "rzp_live_blocked123")
        get_settings.cache_clear()
        try:
            blocked = client.post(
                "/api/v1/payments/create-order",
                headers=headers,
                json={"target_type": "patient_guidance_session", "reference_id": sess["id"]},
            )
            assert blocked.status_code == 400
        finally:
            monkeypatch.delenv("RAZORPAY_KEY_ID", raising=False)
            get_settings.cache_clear()

        order = client.post(
            "/api/v1/payments/create-order",
            headers=headers,
            json={"target_type": "patient_guidance_session", "reference_id": sess["id"]},
        ).json()

        body = json.dumps(
            {
                "event": "payment.captured",
                "payload": {"payment": {"entity": {"id": "pay_wh_001", "order_id": order["order_id"]}}},
            }
        ).encode("utf-8")

        # Invalid webhook signature -> 400
        bad_wh = client.post(
            "/api/v1/payments/webhook",
            content=body,
            headers={"X-Razorpay-Signature": "invalid"},
        )
        assert bad_wh.status_code == 400

        # Valid webhook signature -> 200 & reconciles session
        sig = hmac.new(SANDBOX_SIGNING_SECRET.encode("utf-8"), body, hashlib.sha256).hexdigest()
        ok_wh = client.post(
            "/api/v1/payments/webhook",
            content=body,
            headers={"X-Razorpay-Signature": sig},
        )
        assert ok_wh.status_code == 200
        assert ok_wh.json()["received"] is True


def test_planner_email_notification_disabled_and_smtp_mock(monkeypatch):
    reset_rate_limiter()
    with TestClient(app) as client:
        tok = _register_patient(client, "notif")
        headers = {"Authorization": f"Bearer {tok}"}

        rem = client.post(
            "/api/v1/planner/reminders",
            headers=headers,
            json={"reminder_type": "followup", "title": "OPD Checkup", "due_at": "2026-12-25T10:00:00"},
        ).json()

        # Without SMTP config -> safe disabled_local_mode
        res1 = client.post(f"/api/v1/planner/reminders/{rem['id']}/notify", headers=headers)
        assert res1.status_code == 200
        assert res1.json()["status"] == "disabled_local_mode"

        # With SMTP config -> sends via smtplib.SMTP
        monkeypatch.setenv("SMTP_HOST", "smtp.example.com")
        monkeypatch.setenv("SMTP_FROM_EMAIL", "noreply@sehatorbit.local")
        get_settings.cache_clear()
        try:
            with patch("app.services.notification_service.smtplib.SMTP") as mock_smtp:
                res2 = client.post(f"/api/v1/planner/reminders/{rem['id']}/notify", headers=headers)
                assert res2.status_code == 200
                assert res2.json()["sent"] is True
                assert mock_smtp.return_value.__enter__.return_value.send_message.called
        finally:
            monkeypatch.delenv("SMTP_HOST", raising=False)
            monkeypatch.delenv("SMTP_FROM_EMAIL", raising=False)
            get_settings.cache_clear()
