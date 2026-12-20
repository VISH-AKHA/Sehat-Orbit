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


def test_duplicate_guidance_payment_prevented_and_status_verified():
    reset_rate_limiter()
    email_a = f"e2ea-{uuid.uuid4().hex[:8]}@example.com"
    email_b = f"e2eb-{uuid.uuid4().hex[:8]}@example.com"

    with TestClient(app) as client:
        tok_a = client.post(
            "/api/v1/auth/register",
            json={"full_name": "E2E A", "email": email_a, "password": "Password123!"},
        ).json()["access_token"]
        tok_b = client.post(
            "/api/v1/auth/register",
            json={"full_name": "E2E B", "email": email_b, "password": "Password123!"},
        ).json()["access_token"]

        headers_a = {"Authorization": f"Bearer {tok_a}"}
        headers_b = {"Authorization": f"Bearer {tok_b}"}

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
        assert first.json()["fee_inr"] == 30

        # Duplicate paid session for same topic+district blocked (409)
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

        # Backend payment verification works for owner, blocked (404) for User B
        verify_ok = client.get(
            f"/api/v1/guidance/sessions/{sid}/payment-status",
            headers=headers_a,
        )
        assert verify_ok.status_code == 200
        assert verify_ok.json()["verified_by_backend"] is True
        assert verify_ok.json()["fee_inr"] == 30

        verify_other = client.get(
            f"/api/v1/guidance/sessions/{sid}/payment-status",
            headers=headers_b,
        )
        assert verify_other.status_code == 404
