from contextlib import asynccontextmanager
import time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.admin import router as admin_router
from app.api.assistant import router as assistant_router
from app.api.auth import router as auth_router
from app.api.business import router as business_router
from app.api.costs import router as costs_router
from app.api.facilities import router as facilities_router
from app.api.health import router as health_router
from app.api.institution import router as institution_router
from app.api.planner import router as planner_router
from app.api.profile import router as profile_router
from app.api.referrals import router as referrals_router
from app.api.reports import router as reports_router
from app.api.schemes import router as schemes_router
from app.core.config import get_settings
from app.core.logging_config import configure_cloudwatch_logging
from app.db.seed_admin import seed_admin_if_empty
from app.db.seed_business import seed_business_if_empty
from app.db.seed_facilities import seed_facilities_if_empty
from app.db.seed_schemes_and_costs import seed_schemes_and_costs_if_empty

settings = get_settings()
cw_logger = configure_cloudwatch_logging()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed_facilities_if_empty()
    seed_schemes_and_costs_if_empty()
    seed_admin_if_empty()
    seed_business_if_empty()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description="Better Healthcare. Smarter Decisions. For Everyone.",
    lifespan=lifespan,
)

_allowed_origins = [
    origin.strip().rstrip("/")
    for origin in settings.frontend_origin.split(",")
    if origin.strip()
]
if "http://127.0.0.1:3000" not in _allowed_origins:
    _allowed_origins.append("http://127.0.0.1:3000")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.middleware("http")
async def cloudwatch_request_logging_middleware(request: Request, call_next):
    start = time.monotonic()
    try:
        response = await call_next(request)
        duration_ms = round((time.monotonic() - start) * 1000, 2)
        level = cw_logger.warning if response.status_code >= 500 else cw_logger.info
        level(
            "http_request",
            extra={
                "extra_fields": {
                    "method": request.method,
                    "path": request.url.path,
                    "status_code": response.status_code,
                    "duration_ms": duration_ms,
                }
            },
        )
        return response
    except Exception as exc:
        duration_ms = round((time.monotonic() - start) * 1000, 2)
        cw_logger.error(
            "http_unhandled_error",
            extra={
                "extra_fields": {
                    "method": request.method,
                    "path": request.url.path,
                    "duration_ms": duration_ms,
                    "error_type": type(exc).__name__,
                }
            },
            exc_info=True,
        )
        raise

app.include_router(health_router, prefix="/api/v1")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(profile_router, prefix="/api/v1")
app.include_router(facilities_router, prefix="/api/v1")
app.include_router(schemes_router, prefix="/api/v1")
app.include_router(costs_router, prefix="/api/v1")
app.include_router(assistant_router, prefix="/api/v1")
app.include_router(referrals_router, prefix="/api/v1")
app.include_router(planner_router, prefix="/api/v1")
app.include_router(admin_router, prefix="/api/v1")
app.include_router(business_router, prefix="/api/v1")
app.include_router(institution_router, prefix="/api/v1")
app.include_router(reports_router, prefix="/api/v1")


@app.get("/")
def root() -> dict:
    return {
        "name": "Sehat Orbit",
        "tagline": "Better Healthcare. Smarter Decisions. For Everyone.",
        "docs": "/docs",
        "health": "/api/v1/health",
    }
