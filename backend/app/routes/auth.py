"""Authentication API routes: Register, Login, OAuth2 Token, Refresh Rotation, Logout, Reset, and Legacy Session."""

import hmac
import uuid
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.auth_models import (
    AdminAuthStatusResponse,
    AdminLoginRequest,
    AuthTokenResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    GenericMessageResponse,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    SessionTokenResponse,
)
from app.models.user_models import UserOut, UserRecord
from app.services.auth_service import AuthServiceError, auth_service
from app.services.password_service import PasswordServiceError, password_service
from app.services.user_service import user_service
from app.utils.auth import (
    TOKEN_TTL_ADMIN_SECONDS,
    TOKEN_TTL_CITIZEN_SECONDS,
    AuthPrincipal,
    create_signed_token,
    get_optional_principal,
    verify_password,
)
from app.utils.config import get_settings
from app.utils.permissions import (
    ACCESS_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    bearer_scheme,
    get_current_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


def _set_auth_cookies(
    response: Response,
    access_token: str,
    access_max_age: int,
    refresh_token: str,
    refresh_max_age: int,
) -> None:
    settings = get_settings()
    secure_cookie = settings.environment.strip().lower() == "production"
    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        samesite="lax",
        secure=secure_cookie,
        max_age=access_max_age,
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        samesite="lax",
        secure=secure_cookie,
        max_age=refresh_max_age,
        path="/api/auth",
    )


def _clear_auth_cookies(response: Response) -> None:
    response.delete_cookie(key=ACCESS_COOKIE_NAME, path="/", samesite="lax")
    response.delete_cookie(key=REFRESH_COOKIE_NAME, path="/api/auth", samesite="lax")


@router.post("/register", response_model=AuthTokenResponse, status_code=201, summary="Register a new citizen/member account")
def register_user(
    payload: RegisterRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Create a new ordinary user account with Argon2 password hashing and issue session cookies."""
    try:
        auth_resp, raw_refresh, refresh_ttl = auth_service.register_citizen(db, payload)
    except AuthServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    _set_auth_cookies(
        response=response,
        access_token=auth_resp.access_token,
        access_max_age=auth_resp.expires_in_seconds,
        refresh_token=raw_refresh,
        refresh_max_age=refresh_ttl,
    )
    return auth_resp


@router.post("/login", response_model=AuthTokenResponse, summary="Authenticate user and issue JWT + HttpOnly cookies")
def login_user(
    payload: LoginRequest,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Verify user email and password and issue a short-lived JWT access token and rotating refresh cookie."""
    try:
        auth_resp, raw_refresh, refresh_ttl = auth_service.authenticate_user(db, payload)
    except AuthServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    _set_auth_cookies(
        response=response,
        access_token=auth_resp.access_token,
        access_max_age=auth_resp.expires_in_seconds,
        refresh_token=raw_refresh,
        refresh_max_age=refresh_ttl,
    )
    return auth_resp


@router.post("/token", response_model=AuthTokenResponse, summary="OAuth2 Password Flow token endpoint")
def oauth2_token_login(
    response: Response,
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Standard OAuth2 Password Flow endpoint accepting form-encoded username (email) & password."""
    try:
        auth_resp, raw_refresh, refresh_ttl = auth_service.authenticate_user(
            db,
            LoginRequest(email=form_data.username, password=form_data.password, remember_me=False),
        )
    except AuthServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    _set_auth_cookies(
        response=response,
        access_token=auth_resp.access_token,
        access_max_age=auth_resp.expires_in_seconds,
        refresh_token=raw_refresh,
        refresh_max_age=refresh_ttl,
    )
    return auth_resp


@router.post("/refresh", response_model=AuthTokenResponse, summary="Rotate refresh token and renew access JWT")
def refresh_access_token(
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    """Rotate the HttpOnly refresh cookie and return a fresh short-lived access token."""
    raw_refresh = request.cookies.get(REFRESH_COOKIE_NAME)
    try:
        auth_resp, new_raw_refresh, refresh_ttl = auth_service.refresh_session(db, raw_refresh)
    except AuthServiceError as exc:
        _clear_auth_cookies(response)
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    _set_auth_cookies(
        response=response,
        access_token=auth_resp.access_token,
        access_max_age=auth_resp.expires_in_seconds,
        refresh_token=new_raw_refresh,
        refresh_max_age=refresh_ttl,
    )
    return auth_resp


@router.post("/logout", response_model=GenericMessageResponse, summary="Invalidate active session tokens and clear cookies")
def logout_user(
    request: Request,
    response: Response,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> GenericMessageResponse:
    """Revoke refresh token and current access token JTI on the server and clear auth cookies."""
    raw_access = (
        credentials.credentials.strip()
        if credentials and credentials.credentials
        else request.cookies.get(ACCESS_COOKIE_NAME)
    )
    raw_refresh = request.cookies.get(REFRESH_COOKIE_NAME)
    auth_service.logout(db, raw_access_token=raw_access, raw_refresh_token=raw_refresh)
    _clear_auth_cookies(response)
    return GenericMessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserOut, summary="Get authenticated user summary")
def get_auth_me(current_user: UserRecord = Depends(get_current_user)) -> UserOut:
    """Return the authenticated user's profile without sensitive credential fields."""
    return user_service.to_out(current_user)


@router.post("/forgot-password", response_model=ForgotPasswordResponse, summary="Request password reset instructions")
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> ForgotPasswordResponse:
    """Create a single-use time-limited reset token without disclosing account existence."""
    try:
        msg, mode, dev_token = password_service.request_password_reset(db, payload.email)
    except PasswordServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return ForgotPasswordResponse(
        message=msg,
        delivery_mode=mode,
        dev_reset_token=dev_token,
    )


@router.post("/reset-password", response_model=GenericMessageResponse, summary="Reset password using single-use reset token")
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> GenericMessageResponse:
    """Validate single-use hashed reset token, update password with Argon2, and revoke prior sessions."""
    try:
        password_service.reset_password_with_token(
            db=db,
            raw_token=payload.token,
            new_password=payload.new_password,
            confirm_password=payload.confirm_password,
        )
    except PasswordServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return GenericMessageResponse(message="Password has been reset successfully. Please sign in.")


# --- Backward-Compatible Task 8-10 Session & Env Admin Auth Routes ---

@router.post("/session", response_model=SessionTokenResponse, summary="Issue or refresh a citizen session token")
def create_citizen_session(
    principal: AuthPrincipal | None = Depends(get_optional_principal),
) -> SessionTokenResponse:
    """Issue a signed citizen session token for legacy grievance tracking compatibility."""
    if principal and principal.role == "citizen":
        token = create_signed_token(principal.subject, "citizen", TOKEN_TTL_CITIZEN_SECONDS)
        return SessionTokenResponse(token=token, role="citizen", subject=principal.subject)

    subject = f"USR-{uuid.uuid4().hex[:12].upper()}"
    token = create_signed_token(subject, "citizen", TOKEN_TTL_CITIZEN_SECONDS)
    return SessionTokenResponse(token=token, role="citizen", subject=subject)


@router.get("/admin/status", response_model=AdminAuthStatusResponse, summary="Check admin auth setup and session")
def admin_auth_status(
    principal: AuthPrincipal | None = Depends(get_optional_principal),
) -> AdminAuthStatusResponse:
    """Report whether admin auth is active via RBAC account or backend/.env without leaking secrets."""
    settings = get_settings()
    is_admin = bool(principal and principal.role in ("admin", "super_admin"))
    return AdminAuthStatusResponse(
        configured=settings.is_admin_auth_configured or is_admin,
        authenticated_as_admin=is_admin,
        subject=principal.subject if is_admin else None,
    )


@router.post("/admin/login", response_model=SessionTokenResponse, summary="Authenticate administrator")
def admin_login(payload: AdminLoginRequest) -> SessionTokenResponse:
    """Verify configured env admin credentials from backend/.env and issue an admin bearer token."""
    settings = get_settings()
    if not settings.is_admin_auth_configured:
        raise HTTPException(
            status_code=503,
            detail=(
                "Env administrator authentication is not configured. Use /api/auth/login with "
                "a provisioned admin account or set ADMIN_USERNAME and ADMIN_PASSWORD_HASH in backend/.env."
            ),
        )

    if settings.admin_access_key.strip() and payload.access_key.strip():
        if hmac.compare_digest(payload.access_key.strip(), settings.admin_access_key.strip()):
            subject = settings.admin_username.strip() or "administrator"
            token = create_signed_token(subject, "admin", TOKEN_TTL_ADMIN_SECONDS)
            return SessionTokenResponse(token=token, role="admin", subject=subject)

    if settings.admin_username.strip() and settings.admin_password_hash.strip():
        user_ok = hmac.compare_digest(payload.username.strip(), settings.admin_username.strip())
        pass_ok = verify_password(payload.password, settings.admin_password_hash.strip())
        if user_ok and pass_ok:
            subject = settings.admin_username.strip()
            token = create_signed_token(subject, "admin", TOKEN_TTL_ADMIN_SECONDS)
            return SessionTokenResponse(token=token, role="admin", subject=subject)

    raise HTTPException(status_code=401, detail="Invalid administrator credentials.")
