from fastapi import APIRouter
from app.core.config import get_settings

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check() -> dict:
    """Return service health and configuration readiness."""
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "supabase_configured": bool(settings.supabase_url and settings.supabase_anon_key),
        "llm_provider": settings.llm_provider,
        "storage_backend": "s3" if settings.s3_reports_bucket.strip() else "local",
        "aws_region": settings.aws_region,
    }
