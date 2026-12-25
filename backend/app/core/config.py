from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "Sehat Orbit API"
    app_version: str = "0.1.0"
    app_env: str = "development"
    backend_port: int = 8000
    frontend_origin: str = "http://localhost:3000"

    # Auth & Session Security (local development fallback secret; override in .env!)
    auth_secret_key: str = "dev-only-change-me-in-production-sehat-orbit"
    session_ttl_minutes: int = 120
    admin_bootstrap_email: str = "admin@sehatorbit.local"
    admin_bootstrap_password: str = "AdminOrbit#2026"

    # Supabase / PostgreSQL (optional during local foundation/mock mode)
    supabase_url: str = ""
    supabase_anon_key: str = ""
    supabase_service_role_key: str = ""
    supabase_jwt_secret: str = ""
    database_url: str = ""

    # Persistent SQLite & Upload Storage (optional overrides for Render Persistent Disk)
    sqlite_db_path: str = ""
    upload_dir: str = ""

    # LLM configuration
    llm_provider: str = "mock"
    llm_api_key: str = ""
    llm_model: str = "gemini-2.5-flash"

    # Optional SMTP Email Notifications for Appointments & Reminders
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""
    smtp_use_tls: bool = True

    # Optional AWS S3 Report Storage (leave S3_REPORTS_BUCKET blank for ₹0 local storage)
    aws_region: str = "ap-south-1"
    s3_reports_bucket: str = ""
    s3_reports_prefix: str = "medical-reports"
    s3_presigned_ttl_seconds: int = 300

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


@lru_cache
def get_settings() -> Settings:
    return Settings()
