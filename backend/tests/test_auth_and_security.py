import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient
from app.core.security import create_session_token, reset_rate_limiter
from app.db.database import get_connection
from app.main import app


def _unique_email(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}@example.com"


def test_register_login_me_and_logout_flow():
    reset_rate_limiter()
    email = _unique_email("patient")
    with TestClient(app) as client:
        # Register
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Aarav Sharma",
                "email": email,
                "password": "StrongPassword123",
            },
        )
        assert reg.status_code == 201
        reg_data = reg.json()
        assert reg_data["user"]["role"] == "patient"
        assert "sehat_session" in reg.cookies

        # Duplicate email blocked
        dup = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Aarav Duplicate",
                "email": email,
                "password": "StrongPassword123",
            },
        )
        assert dup.status_code == 409

        # Protected /me works with HttpOnly cookie
        me = client.get("/api/v1/auth/me")
        assert me.status_code == 200
        assert me.json()["email"] == email

        # Logout revokes session
        out = client.post("/api/v1/auth/logout")
        assert out.status_code == 200

        # Subsequent /me must fail with 401
        after_out = client.get("/api/v1/auth/me")
        assert after_out.status_code == 401

        # Re-login works
        login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "StrongPassword123"},
        )
        assert login.status_code == 200
        assert client.get("/api/v1/auth/me").status_code == 200


def test_cannot_self_register_as_admin_or_weak_password():
    reset_rate_limiter()
    with TestClient(app) as client:
        bad_role = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Attacker",
                "email": _unique_email("admin"),
                "password": "StrongPassword123",
                "role": "admin",
            },
        )
        assert bad_role.status_code == 422

        weak_pw = client.post(
            "/api/v1/auth/register",
            json={
                "full_name": "Weak",
                "email": _unique_email("weak"),
                "password": "123",
            },
        )
        assert weak_pw.status_code == 422


def test_unauthorised_and_expired_session_rejected():
    reset_rate_limiter()
    with TestClient(app) as client:
        # Unauthenticated profile access -> 401
        assert client.get("/api/v1/profile").status_code == 401
        assert client.put("/api/v1/profile", json={"full_name": "X"}).status_code == 401

        # Expired token -> 401
        expired_token = create_session_token("fake-user", "fake-sid", "patient", ttl_minutes=-5)
        res = client.get(
            "/api/v1/auth/me",
            headers={"Authorization": f"Bearer {expired_token}"},
        )
        assert res.status_code == 401


def test_ownership_and_rbac_checks_and_location_consent():
    reset_rate_limiter()
    email_a = _unique_email("usera")
    email_b = _unique_email("userb")

    with TestClient(app) as client:
        reg_a = client.post(
            "/api/v1/auth/register",
            json={"full_name": "User A", "email": email_a, "password": "Password123!"},
        ).json()
        token_a = reg_a["access_token"]

        reg_b = client.post(
            "/api/v1/auth/register",
            json={"full_name": "User B", "email": email_b, "password": "Password123!"},
        ).json()
        user_b_id = reg_b["user"]["id"]

        # User A cannot read User B's profile
        forbidden = client.get(
            f"/api/v1/profile/{user_b_id}",
            headers={"Authorization": f"Bearer {token_a}"},
        )
        assert forbidden.status_code == 403

        # Location consent=False strips GPS coordinates
        upd = client.put(
            "/api/v1/profile",
            headers={"Authorization": f"Bearer {token_a}"},
            json={
                "full_name": "User A",
                "age_range": "18_35",
                "preferred_language": "hi",
                "area_type": "rural",
                "state": "Madhya Pradesh",
                "district": "Bhopal",
                "lat": 23.25,
                "lng": 77.41,
                "location_consent": False,
                "consent_accepted": True,
                "onboarding_completed": True,
            },
        )
        assert upd.status_code == 200
        assert upd.json()["lat"] is None
        assert upd.json()["lng"] is None


def test_rate_limiting_and_audit_logs():
    reset_rate_limiter()
    email = _unique_email("ratelimit")
    with TestClient(app) as client:
        client.post(
            "/api/v1/auth/register",
            json={"full_name": "Rate User", "email": email, "password": "Password123!"},
        )
        for _ in range(10):
            client.post(
                "/api/v1/auth/login",
                json={"email": email, "password": "WrongPassword"},
            )
        blocked = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": "WrongPassword"},
        )
        assert blocked.status_code == 429

    conn = get_connection()
    try:
        count = conn.execute("SELECT COUNT(*) FROM audit_logs").fetchone()[0]
        assert count >= 2
    finally:
        conn.close()
