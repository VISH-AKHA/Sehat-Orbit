import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.config import get_settings
from app.core.security import reset_rate_limiter
from app.main import app


def test_subscription_plans_and_ethical_non_paid_ranking():
    with TestClient(app) as client:
        plans = client.get("/api/v1/business/plans")
        assert plans.status_code == 200
        data = plans.json()
        assert len(data["items"]) == 3
        prices = [p["monthly_price_inr"] for p in data["items"]]
        assert prices == [0, 999, 2499]
        assert all(p["is_hypothetical_pricing"] is True for p in data["items"])
        assert "never influence" in data["disclaimer"].lower()

        # Verify rural discovery still prioritizes primary/govt facilities over paid private options
        disc = client.get(
            "/api/v1/facilities",
            params={"area_type": "rural", "district": "Bhopal"},
        )
        assert disc.status_code == 200
        first = disc.json()["items"][0]
        assert first["ownership"] == "government"


def test_guidance_sessions_paid_pending_and_sponsored_free():
    reset_rate_limiter()
    email = f"guid-{uuid.uuid4().hex[:8]}@example.com"
    with TestClient(app) as client:
        reg = client.post(
            "/api/v1/auth/register",
            json={"full_name": "Guid User", "email": email, "password": "Password123!"},
        )
        headers = {"Authorization": f"Bearer {reg.json()['access_token']}"}

        # Optional ₹39 session -> pending_integration (no fake payment gateway)
        paid = client.post(
            "/api/v1/guidance/sessions",
            headers=headers,
            json={
                "topic": "Normal Delivery",
                "area_type": "rural",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "request_sponsorship": False,
            },
        )
        assert paid.status_code == 201
        assert paid.json()["fee_inr"] == 30
        assert paid.json()["payment_status"] == "pending_integration"

        # Sponsored free access -> ₹0
        spons = client.post(
            "/api/v1/guidance/sessions",
            headers=headers,
            json={
                "topic": "Cardiology",
                "area_type": "rural",
                "district": "Bhopal",
                "state": "Madhya Pradesh",
                "request_sponsorship": True,
            },
        )
        assert spons.status_code == 201
        assert spons.json()["is_sponsored"] is True
        assert spons.json()["fee_inr"] == 0
        assert spons.json()["payment_status"] == "sponsored"

        # Admin business analytics isolated from patients (403) and accessible to admin (200)
        assert (
            client.get("/api/v1/admin/business-analytics", headers=headers).status_code
            == 403
        )

        settings = get_settings()
        adm = client.post(
            "/api/v1/auth/login",
            json={
                "email": settings.admin_bootstrap_email,
                "password": settings.admin_bootstrap_password,
            },
        )
        adm_headers = {"Authorization": f"Bearer {adm.json()['access_token']}"}
        biz = client.get("/api/v1/admin/business-analytics", headers=adm_headers)
        assert biz.status_code == 200
        b_data = biz.json()
        assert b_data["paid_guidance_sessions_count"] >= 1
        assert b_data["sponsored_guidance_sessions_count"] >= 1
        assert "actual_revenue_inr" in b_data
        assert "projected_revenue_inr" in b_data
