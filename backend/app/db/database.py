import json
import os
import sqlite3
from pathlib import Path

from app.core.config import get_settings

_DEFAULT_DB_PATH = Path(__file__).resolve().parents[2] / "sehat_orbit.db"
_ENV_DB_PATH = os.getenv("SQLITE_DB_PATH") or get_settings().sqlite_db_path
DB_PATH = Path(_ENV_DB_PATH).expanduser() if _ENV_DB_PATH else _DEFAULT_DB_PATH


def get_connection() -> sqlite3.Connection:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    """Create local SQLite tables if they do not exist."""
    conn = get_connection()
    try:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS facilities (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                facility_type TEXT NOT NULL,
                ownership TEXT NOT NULL,
                address TEXT NOT NULL,
                district TEXT NOT NULL,
                state TEXT NOT NULL,
                pincode TEXT,
                lat REAL NOT NULL,
                lng REAL NOT NULL,
                phone TEXT,
                specialties TEXT NOT NULL DEFAULT '[]',
                services TEXT NOT NULL DEFAULT '[]',
                consultation_fee_inr INTEGER,
                emergency_available INTEGER NOT NULL DEFAULT 0,
                ambulance_available INTEGER NOT NULL DEFAULT 0,
                ayushman_empanelled INTEGER NOT NULL DEFAULT 0,
                tier_level TEXT NOT NULL DEFAULT 'primary',
                rating REAL DEFAULT 4.0,
                opening_hours TEXT DEFAULT '09:00 AM - 05:00 PM',
                is_verified INTEGER NOT NULL DEFAULT 0,
                is_demo INTEGER NOT NULL DEFAULT 1,
                verification_status TEXT NOT NULL DEFAULT 'pending',
                verification_notes TEXT NOT NULL DEFAULT '',
                submitted_by_user_id TEXT,
                updated_at TEXT
            )
            """
        )
        # Safe additive migrations for existing SQLite files
        existing_cols = {
            r[1] for r in conn.execute("PRAGMA table_info(facilities)").fetchall()
        }
        for col_name, col_def in [
            ("verification_status", "TEXT NOT NULL DEFAULT 'pending'"),
            ("verification_notes", "TEXT NOT NULL DEFAULT ''"),
            ("submitted_by_user_id", "TEXT"),
            ("updated_at", "TEXT"),
            ("source_url", "TEXT"),
            ("last_verified_date", "TEXT"),
        ]:
            if col_name not in existing_cols:
                conn.execute(f"ALTER TABLE facilities ADD COLUMN {col_name} {col_def}")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS government_schemes (
                id TEXT PRIMARY KEY,
                short_code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                name_hi TEXT,
                level TEXT NOT NULL,
                state_applicability TEXT NOT NULL DEFAULT '[]',
                description TEXT NOT NULL,
                description_hi TEXT,
                benefits_summary TEXT NOT NULL,
                benefits_summary_hi TEXT,
                coverage_amount_inr INTEGER NOT NULL DEFAULT 0,
                eligibility_criteria TEXT NOT NULL DEFAULT '[]',
                eligibility_rules TEXT NOT NULL DEFAULT '{}',
                required_documents TEXT NOT NULL DEFAULT '[]',
                source_url TEXT NOT NULL,
                application_url TEXT NOT NULL,
                helpline TEXT,
                last_verified_date TEXT NOT NULL,
                is_active INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS procedure_costs (
                id TEXT PRIMARY KEY,
                procedure_name TEXT NOT NULL,
                specialty TEXT NOT NULL,
                facility_category TEXT NOT NULL,
                city TEXT NOT NULL,
                state TEXT NOT NULL,
                min_cost_inr INTEGER NOT NULL,
                max_cost_inr INTEGER NOT NULL,
                ayushman_covered INTEGER NOT NULL DEFAULT 0,
                source TEXT NOT NULL,
                last_verified_date TEXT NOT NULL,
                is_demo INTEGER NOT NULL DEFAULT 1
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                id TEXT PRIMARY KEY,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                full_name TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'patient',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                expires_at TEXT NOT NULL,
                revoked INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS patient_profiles (
                user_id TEXT PRIMARY KEY,
                full_name TEXT NOT NULL DEFAULT '',
                age_range TEXT NOT NULL DEFAULT '',
                preferred_language TEXT NOT NULL DEFAULT 'en',
                area_type TEXT NOT NULL DEFAULT 'rural',
                state TEXT NOT NULL DEFAULT '',
                district TEXT NOT NULL DEFAULT '',
                pincode TEXT NOT NULL DEFAULT '',
                lat REAL,
                lng REAL,
                location_consent INTEGER NOT NULL DEFAULT 0,
                accessibility_preferences TEXT NOT NULL DEFAULT '{}',
                healthcare_preferences TEXT NOT NULL DEFAULT '{}',
                consent_accepted INTEGER NOT NULL DEFAULT 0,
                onboarding_completed INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS audit_logs (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                action TEXT NOT NULL,
                status TEXT NOT NULL,
                ip_address TEXT,
                detail TEXT,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS appointments (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                title TEXT NOT NULL,
                facility_name TEXT NOT NULL,
                facility_id TEXT,
                purpose TEXT NOT NULL,
                scheduled_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'upcoming',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS planner_reminders (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                reminder_type TEXT NOT NULL,
                title TEXT NOT NULL,
                due_at TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                is_completed INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        # Phase 9: Hybrid B2B2C Business Model Tables
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS subscription_plans (
                id TEXT PRIMARY KEY,
                code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL,
                monthly_price_inr INTEGER NOT NULL DEFAULT 0,
                features TEXT NOT NULL DEFAULT '[]',
                is_hypothetical_pricing INTEGER NOT NULL DEFAULT 1,
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS institutional_accounts (
                id TEXT PRIMARY KEY,
                facility_id TEXT NOT NULL,
                owner_user_id TEXT NOT NULL,
                organisation_name TEXT NOT NULL DEFAULT '',
                registration_number TEXT NOT NULL DEFAULT '',
                contact_email TEXT NOT NULL DEFAULT '',
                contact_phone TEXT NOT NULL DEFAULT '',
                institution_type TEXT NOT NULL,
                approval_status TEXT NOT NULL DEFAULT 'pending',
                status TEXT NOT NULL DEFAULT 'active',
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(facility_id) REFERENCES facilities(id) ON DELETE CASCADE,
                FOREIGN KEY(owner_user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        inst_cols = {
            r[1] for r in conn.execute("PRAGMA table_info(institutional_accounts)").fetchall()
        }
        for col_name, col_def in [
            ("organisation_name", "TEXT NOT NULL DEFAULT ''"),
            ("registration_number", "TEXT NOT NULL DEFAULT ''"),
            ("contact_email", "TEXT NOT NULL DEFAULT ''"),
            ("contact_phone", "TEXT NOT NULL DEFAULT ''"),
            ("approval_status", "TEXT NOT NULL DEFAULT 'pending'"),
        ]:
            if col_name not in inst_cols:
                conn.execute(f"ALTER TABLE institutional_accounts ADD COLUMN {col_name} {col_def}")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS institutional_staff (
                id TEXT PRIMARY KEY,
                institutional_account_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                staff_role TEXT NOT NULL DEFAULT 'viewer',
                created_at TEXT NOT NULL,
                FOREIGN KEY(institutional_account_id) REFERENCES institutional_accounts(id) ON DELETE CASCADE,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS appointment_enquiries (
                id TEXT PRIMARY KEY,
                facility_id TEXT NOT NULL,
                patient_name TEXT NOT NULL,
                contact_phone TEXT NOT NULL,
                preferred_date TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL DEFAULT 'enquiry_received',
                created_at TEXT NOT NULL,
                FOREIGN KEY(facility_id) REFERENCES facilities(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS institutional_subscriptions (
                id TEXT PRIMARY KEY,
                institutional_account_id TEXT NOT NULL,
                plan_id TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'active',
                starts_at TEXT NOT NULL,
                ends_at TEXT,
                created_at TEXT NOT NULL,
                FOREIGN KEY(institutional_account_id) REFERENCES institutional_accounts(id) ON DELETE CASCADE,
                FOREIGN KEY(plan_id) REFERENCES subscription_plans(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sponsored_access_programs (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                sponsor_type TEXT NOT NULL,
                total_quota INTEGER NOT NULL DEFAULT 100,
                used_quota INTEGER NOT NULL DEFAULT 0,
                is_active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS patient_guidance_sessions (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                topic TEXT NOT NULL,
                area_type TEXT NOT NULL,
                district TEXT NOT NULL,
                is_sponsored INTEGER NOT NULL DEFAULT 0,
                sponsorship_program_id TEXT,
                fee_inr INTEGER NOT NULL DEFAULT 39,
                payment_status TEXT NOT NULL DEFAULT 'pending_integration',
                summary_payload TEXT NOT NULL DEFAULT '{}',
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY(sponsorship_program_id) REFERENCES sponsored_access_programs(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS sponsorship_redemptions (
                id TEXT PRIMARY KEY,
                program_id TEXT NOT NULL,
                user_id TEXT NOT NULL,
                session_id TEXT NOT NULL,
                redeemed_at TEXT NOT NULL,
                FOREIGN KEY(program_id) REFERENCES sponsored_access_programs(id),
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE,
                FOREIGN KEY(session_id) REFERENCES patient_guidance_sessions(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS payment_transactions (
                id TEXT PRIMARY KEY,
                user_id TEXT,
                institutional_account_id TEXT,
                transaction_type TEXT NOT NULL,
                reference_id TEXT,
                amount_inr INTEGER NOT NULL,
                currency TEXT NOT NULL DEFAULT 'INR',
                status TEXT NOT NULL DEFAULT 'pending_integration',
                gateway_provider TEXT NOT NULL DEFAULT 'not_configured',
                gateway_order_id TEXT,
                gateway_payment_id TEXT,
                gateway_signature TEXT,
                is_simulated INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                updated_at TEXT
            )
            """
        )
        pay_cols = {
            r[1] for r in conn.execute("PRAGMA table_info(payment_transactions)").fetchall()
        }
        for col_name, col_def in [
            ("reference_id", "TEXT"),
            ("gateway_order_id", "TEXT"),
            ("gateway_payment_id", "TEXT"),
            ("gateway_signature", "TEXT"),
            ("is_simulated", "INTEGER NOT NULL DEFAULT 1"),
            ("updated_at", "TEXT"),
        ]:
            if col_name not in pay_cols:
                conn.execute(f"ALTER TABLE payment_transactions ADD COLUMN {col_name} {col_def}")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS invoices (
                id TEXT PRIMARY KEY,
                institutional_account_id TEXT NOT NULL,
                subscription_id TEXT NOT NULL,
                invoice_number TEXT NOT NULL UNIQUE,
                amount_inr INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'draft',
                issued_at TEXT NOT NULL,
                FOREIGN KEY(institutional_account_id) REFERENCES institutional_accounts(id),
                FOREIGN KEY(subscription_id) REFERENCES institutional_subscriptions(id)
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS revenue_records (
                id TEXT PRIMARY KEY,
                stream TEXT NOT NULL,
                amount_inr INTEGER NOT NULL,
                is_actual INTEGER NOT NULL DEFAULT 0,
                period_month TEXT NOT NULL,
                notes TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS institutional_analytics (
                id TEXT PRIMARY KEY,
                facility_id TEXT NOT NULL,
                period_month TEXT NOT NULL,
                profile_views INTEGER NOT NULL DEFAULT 0,
                discovery_impressions INTEGER NOT NULL DEFAULT 0,
                referral_clicks INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                FOREIGN KEY(facility_id) REFERENCES facilities(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS medical_reports (
                id TEXT PRIMARY KEY,
                user_id TEXT NOT NULL,
                original_filename TEXT NOT NULL,
                stored_filename TEXT NOT NULL,
                mime_type TEXT NOT NULL,
                file_size_bytes INTEGER NOT NULL,
                consent_accepted INTEGER NOT NULL DEFAULT 0,
                report_date TEXT,
                extracted_tests TEXT NOT NULL DEFAULT '[]',
                follow_up_instructions TEXT,
                follow_up_date TEXT,
                summary_en TEXT NOT NULL,
                summary_hi TEXT NOT NULL,
                extraction_status TEXT NOT NULL DEFAULT 'extracted',
                created_at TEXT NOT NULL,
                FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_reports_user ON medical_reports(user_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_inst_acct_owner ON institutional_accounts(owner_user_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_guidance_user ON patient_guidance_sessions(user_id)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_rev_period ON revenue_records(period_month, is_actual)")
        conn.commit()
    finally:
        conn.close()


def row_to_facility_dict(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "name": row["name"],
        "facility_type": row["facility_type"],
        "ownership": row["ownership"],
        "address": row["address"],
        "district": row["district"],
        "state": row["state"],
        "pincode": row["pincode"],
        "lat": row["lat"],
        "lng": row["lng"],
        "phone": row["phone"],
        "specialties": json.loads(row["specialties"]),
        "services": json.loads(row["services"]),
        "consultation_fee_inr": row["consultation_fee_inr"],
        "emergency_available": bool(row["emergency_available"]),
        "ambulance_available": bool(row["ambulance_available"]),
        "ayushman_empanelled": bool(row["ayushman_empanelled"]),
        "tier_level": row["tier_level"],
        "rating": row["rating"],
        "opening_hours": row["opening_hours"],
        "is_verified": bool(row["is_verified"]),
        "is_demo": bool(row["is_demo"]),
        "verification_status": row["verification_status"] if "verification_status" in row.keys() else "pending",
        "verification_notes": row["verification_notes"] if "verification_notes" in row.keys() else "",
        "submitted_by_user_id": row["submitted_by_user_id"] if "submitted_by_user_id" in row.keys() else None,
        "updated_at": row["updated_at"] if "updated_at" in row.keys() else None,
        "source_url": row["source_url"] if "source_url" in row.keys() else None,
        "last_verified_date": row["last_verified_date"] if "last_verified_date" in row.keys() else None,
    }


def row_to_scheme_dict(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "short_code": row["short_code"],
        "name": row["name"],
        "name_hi": row["name_hi"],
        "level": row["level"],
        "state_applicability": json.loads(row["state_applicability"]),
        "description": row["description"],
        "description_hi": row["description_hi"],
        "benefits_summary": row["benefits_summary"],
        "benefits_summary_hi": row["benefits_summary_hi"],
        "coverage_amount_inr": row["coverage_amount_inr"],
        "eligibility_criteria": json.loads(row["eligibility_criteria"]),
        "eligibility_rules": json.loads(row["eligibility_rules"]),
        "required_documents": json.loads(row["required_documents"]),
        "source_url": row["source_url"],
        "application_url": row["application_url"],
        "helpline": row["helpline"],
        "last_verified_date": row["last_verified_date"],
        "is_active": bool(row["is_active"]),
    }


def row_to_cost_dict(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "procedure_name": row["procedure_name"],
        "specialty": row["specialty"],
        "facility_category": row["facility_category"],
        "city": row["city"],
        "state": row["state"],
        "min_cost_inr": row["min_cost_inr"],
        "max_cost_inr": row["max_cost_inr"],
        "ayushman_covered": bool(row["ayushman_covered"]),
        "source": row["source"],
        "last_verified_date": row["last_verified_date"],
        "is_demo": bool(row["is_demo"]),
    }
