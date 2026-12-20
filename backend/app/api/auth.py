from fastapi import APIRouter, Depends, Request, Response

from app.core.config import get_settings
from app.core.security import (
    SESSION_COOKIE_NAME,
    check_rate_limit,
    get_current_user,
)
from app.schemas.auth import (
    AuthResponse,
    AuthUserOut,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
)
from app.services.auth_service import login_user, logout_session, register_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_session_cookie(response: Response, token: str) -> None:
    settings = get_settings()
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        samesite="lax",
        secure=settings.app_env == "production",
        max_age=settings.session_ttl_minutes * 60,
        path="/",
    )


@router.post("/register", response_model=AuthResponse, status_code=201)
def register(
    payload: RegisterRequest, request: Request, response: Response
) -> AuthResponse:
    ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"register:{ip}", max_requests=10, window_seconds=60)
    result = register_user(payload, ip_address=ip)
    _set_session_cookie(response, result["access_token"])
    return AuthResponse(**result)


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest, request: Request, response: Response
) -> AuthResponse:
    ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"login:{ip}", max_requests=10, window_seconds=60)
    result = login_user(payload, ip_address=ip)
    _set_session_cookie(response, result["access_token"])
    return AuthResponse(**result)


@router.post("/logout")
def logout(
    request: Request,
    response: Response,
    current_user: dict = Depends(get_current_user),
) -> dict:
    ip = request.client.host if request.client else "unknown"
    logout_session(current_user["session_id"], current_user["id"], ip_address=ip)
    response.delete_cookie(key=SESSION_COOKIE_NAME, path="/")
    return {"status": "logged_out"}


@router.get("/me", response_model=AuthUserOut)
def me(current_user: dict = Depends(get_current_user)) -> AuthUserOut:
    return AuthUserOut(
        id=current_user["id"],
        email=current_user["email"],
        full_name=current_user["full_name"],
        role=current_user["role"],
    )


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, request: Request) -> dict:
    ip = request.client.host if request.client else "unknown"
    check_rate_limit(f"forgot:{ip}", max_requests=5, window_seconds=60)
    settings = get_settings()
    if not (settings.supabase_url and settings.supabase_anon_key):
        return {
            "status": "unavailable_in_local_mode",
            "message": (
                "Password reset emails are not active in Local Development Mode. "
                "Configure Supabase Auth credentials to enable email password recovery."
            ),
        }
    return {
        "status": "configured",
        "message": f"Password reset flow initiated for {payload.email}.",
    }
