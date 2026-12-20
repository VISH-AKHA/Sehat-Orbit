import json
from datetime import datetime, timezone
from app.db.database import get_connection, init_db

HYPOTHETICAL_PLANS = [
    {
        "id": "plan-basic-free",
        "code": "BASIC_FREE",
        "name": "Basic Listing",
        "monthly_price_inr": 0,
        "features": [
            "Public discovery listing (ethical non-paid ranking)",
            "Standard facility address & services",
            "Eligible for verification review",
        ],
    },
    {
        "id": "plan-pro-999",
        "code": "PRO_999",
        "name": "Professional (Hypothetical)",
        "monthly_price_inr": 999,
        "features": [
            "Facility profile & department management portal",
            "Aggregated privacy-protected analytics",
            "Engagement & referral impression reports",
            "No search ranking boost (strictly ethical ranking)",
        ],
    },
    {
        "id": "plan-adv-2499",
        "code": "ADV_2499",
        "name": "Advanced (Hypothetical)",
        "monthly_price_inr": 2499,
        "features": [
            "Multi-department service updates",
            "Appointment enquiry management (when enabled)",
            "Monthly engagement & cost transparency reports",
            "No search ranking boost (strictly ethical ranking)",
        ],
    },
]

DEMO_SPONSORSHIPS = [
    {
        "id": "spons-rural-csr",
        "name": "Sehat Orbit Rural & Underserved Sponsorship Pool (Demo)",
        "sponsor_type": "csr",
        "total_quota": 500,
        "used_quota": 0,
    }
]


def seed_business_if_empty() -> None:
    init_db()
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        for p in HYPOTHETICAL_PLANS:
            conn.execute(
                """
                INSERT OR IGNORE INTO subscription_plans (
                    id, code, name, monthly_price_inr, features,
                    is_hypothetical_pricing, is_active, created_at
                ) VALUES (?, ?, ?, ?, ?, 1, 1, ?)
                """,
                (
                    p["id"],
                    p["code"],
                    p["name"],
                    p["monthly_price_inr"],
                    json.dumps(p["features"]),
                    now,
                ),
            )

        for s in DEMO_SPONSORSHIPS:
            conn.execute(
                """
                INSERT OR IGNORE INTO sponsored_access_programs (
                    id, name, sponsor_type, total_quota, used_quota, is_active, created_at
                ) VALUES (?, ?, ?, ?, ?, 1, ?)
                """,
                (
                    s["id"],
                    s["name"],
                    s["sponsor_type"],
                    s["total_quota"],
                    s["used_quota"],
                    now,
                ),
            )
        conn.commit()
    finally:
        conn.close()
