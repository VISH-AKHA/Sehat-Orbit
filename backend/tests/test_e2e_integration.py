import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.security import reset_rate_limiter
from app.main import app


def test_facility_compare_endpoint_and_404():
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/facilities/compare",
            json={
                "facility_ids": [
                    "fac-hosp-govt-mpnagar-bpl",
                    "fac-aam-kolar-bpl",
                    "fac-hosp-pvt-hoshangabad-bpl",
                ],
                "lat": 23.2332,
                "lng": 77.4343,
            },
        )
        assert res.status_code == 200
        data = res.json()
        assert data["total"] == 3
        assert "never depend on paid subscriptions" in data["disclaimer"].lower()

        missing = client.post(
            "/api/v1/facilities/compare",
            json={"facility_ids": ["fac-aam-kolar-bpl", "missing-id"]},
        )
        assert missing.status_code == 404


def test_duplicate_guidance_session_prevented_and_payment_removed():
    reset_rate_limiter()
    email_a = f"e2ea-{uuid.uuid4().hex[:8]}@example.com"

    with TestClient(app) as client:
        tok_a = client.post(
            "/api/v1/auth/register",
            json={"full_name": "E2E A", "email": email_a, "password": "Password123!"},
        ).json()["access_token"]

        headers_a = {"Authorization": f"Bearer {tok_a}"}

        first = client.post(
            "/api/v1/guidance/sessions",
            headers=headers_a,
            json={
                "topic": "Cataract Surgery",
                "area_type": "urban",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "request_sponsorship": False,
            },
        )
        assert first.status_code == 201
        sid = first.json()["id"]
        assert first.json()["fee_inr"] == 0
        assert first.json()["payment_status"] == "free"

        # Duplicate session for same topic+district blocked (409)
        dup = client.post(
            "/api/v1/guidance/sessions",
            headers=headers_a,
            json={
                "topic": "Cataract Surgery",
                "area_type": "urban",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "request_sponsorship": False,
            },
        )
        assert dup.status_code == 409

        # Payment endpoints must no longer exist
        assert (
            client.get(
                f"/api/v1/guidance/sessions/{sid}/payment-status",
                headers=headers_a,
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/v1/payments/create-order",
                headers=headers_a,
                json={"target_type": "patient_guidance_session", "reference_id": sid},
            ).status_code
            == 404
        )
