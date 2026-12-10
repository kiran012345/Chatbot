"""Reusable FastAPI authentication & Role-Based Access Control (RBAC) dependencies."""

from dataclasses import dataclass
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.user_repository import user_repository
from app.models.user_models import UserRecord
from app.utils.auth import AuthPrincipal, decode_signed_token
from app.utils.security import decode_access_token

ACCESS_COOKIE_NAME = "coop_access_token"
REFRESH_COOKIE_NAME = "coop_refresh_token"

bearer_scheme = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class ResolvedToken:
    principal: AuthPrincipal
    user_id: int | None
    jti: str | None
    exp: int | None


def _extract_raw_token(
    request: Request | None,
    credentials: HTTPAuthorizationCredentials | None,
) -> str | None:
    if credentials and credentials.credentials:
        return credentials.credentials.strip()
    if request is not None:
        cookie_tok = request.cookies.get(ACCESS_COOKIE_NAME)
        if cookie_tok:
            return cookie_tok.strip()
    return None


def resolve_token_with_db(raw_token: str, db: Session) -> ResolvedToken | None:
    """Validate JWT access token (or legacy signed token) against revocation & active status."""
    jwt_payload = decode_access_token(raw_token)
    if jwt_payload is not None:
        jti = jwt_payload.get("jti")
        if user_repository.is_jti_revoked(db, jti):
            return None

        sub = str(jwt_payload.get("sub", "")).strip()
        role = str(jwt_payload.get("role", "")).strip()
        uid = jwt_payload.get("uid")
        if not sub or role not in ("citizen", "admin", "super_admin"):
            return None

        resolved_uid: int | None = None
        if uid is not None:
            try:
                resolved_uid = int(uid)
            except (TypeError, ValueError):
                return None
            user = user_repository.get_by_id(db, resolved_uid)
            if not user or not user.is_active:
                return None
            # Trust authoritative DB role rather than stale claim if user exists
            role = user.role

        return ResolvedToken(
            principal=AuthPrincipal(subject=sub, role=role),
            user_id=resolved_uid,
            jti=jti,
            exp=jwt_payload.get("exp"),
        )

    # Backward compatibility for legacy Task 8-10 signed tokens
    legacy = decode_signed_token(raw_token)
    if legacy is not None:
        return ResolvedToken(principal=legacy, user_id=None, jti=None, exp=None)
    return None


def get_optional_principal(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthPrincipal | None:
    """Return authenticated principal if a valid Bearer/cookie token exists, else None."""
    raw = _extract_raw_token(request, credentials)
    if not raw:
        return None
    resolved = resolve_token_with_db(raw, db)
    return resolved.principal if resolved else None


def require_authenticated_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthPrincipal:
    """Require any valid, active citizen, admin, or super_admin session."""
    raw = _extract_raw_token(request, credentials)
    if not raw:
        raise HTTPException(
            status_code=401,
            detail="Authentication required. Please log in to continue.",
        )
    resolved = resolve_token_with_db(raw, db)
    if resolved is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid, expired, or logged-out authentication token.",
        )
    return resolved.principal


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> UserRecord:
    """Require an authenticated registered user backed by a database UserRecord."""
    raw = _extract_raw_token(request, credentials)
    if not raw:
        raise HTTPException(
            status_code=401,
            detail="Authentication required. Please log in to continue.",
        )
    resolved = resolve_token_with_db(raw, db)
    if resolved is None or resolved.user_id is None:
        raise HTTPException(
            status_code=401,
            detail="Valid registered user account session required.",
        )
    user = user_repository.get_by_id(db, resolved.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=401,
            detail="User account is inactive or unavailable.",
        )
    return user


def require_admin(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthPrincipal:
    """Require an active administrator or super_administrator principal."""
    raw = _extract_raw_token(request, credentials)
    if not raw:
        raise HTTPException(
            status_code=401,
            detail="Administrator authentication required.",
        )
    resolved = resolve_token_with_db(raw, db)
    if resolved is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired administrator token.",
        )
    if resolved.principal.role not in ("admin", "super_admin"):
        raise HTTPException(
            status_code=403,
            detail="Forbidden: administrator privileges are required for this endpoint.",
        )
    return resolved.principal


def require_super_admin(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> AuthPrincipal:
    """Strictly require an active super_admin principal."""
    raw = _extract_raw_token(request, credentials)
    if not raw:
        raise HTTPException(
            status_code=401,
            detail="Super administrator authentication required.",
        )
    resolved = resolve_token_with_db(raw, db)
    if resolved is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired super administrator token.",
        )
    if resolved.principal.role != "super_admin":
        raise HTTPException(
            status_code=403,
            detail="Forbidden: super administrator privileges are required.",
        )
    return resolved.principal
