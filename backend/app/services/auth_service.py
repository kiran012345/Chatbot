"""Core authentication service: registration, Argon2 login, JWT issuance, rotation, and logout."""

from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.database.user_repository import user_repository
from app.models.auth_models import AuthTokenResponse, LoginRequest, RegisterRequest
from app.models.user_models import RefreshTokenRecord, UserRecord
from app.services.user_service import user_service
from app.utils.config import get_settings
from app.utils.languages import SUPPORTED_LANGUAGE_CODES
from app.utils.security import (
    create_access_token,
    decode_access_token,
    generate_opaque_token,
    hash_password,
    hash_token,
    validate_email_address,
    validate_optional_mobile,
    validate_password_strength,
    verify_password_hash,
)


class AuthServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class AuthService:
    """Manages account registration, authentication, token rotation, and revocation."""

    def _issue_session_tokens(
        self,
        db: Session,
        user: UserRecord,
        remember_me: bool = False,
    ) -> tuple[AuthTokenResponse, str, int]:
        settings = get_settings()
        access_token, _jti, _exp = create_access_token(
            subject=user.subject_id,
            role=user.role,
            user_id=user.id,
        )

        refresh_days = 30 if remember_me else settings.refresh_token_expire_days
        raw_refresh = generate_opaque_token(48)
        refresh_rec = RefreshTokenRecord(
            user_id=user.id,
            token_hash=hash_token(raw_refresh),
            expires_at=datetime.now(timezone.utc) + timedelta(days=refresh_days),
        )
        user_repository.create_refresh_token(db, refresh_rec)

        response = AuthTokenResponse(
            access_token=access_token,
            token_type="bearer",
            expires_in_seconds=settings.access_token_expire_minutes * 60,
            user=user_service.to_out(user),
        )
        return response, raw_refresh, refresh_days * 86400

    def register_citizen(
        self,
        db: Session,
        payload: RegisterRequest,
    ) -> tuple[AuthTokenResponse, str, int]:
        try:
            email = validate_email_address(payload.email)
            mobile = validate_optional_mobile(payload.mobile_number)
        except ValueError as exc:
            raise AuthServiceError(str(exc), status_code=400) from exc

        if payload.password != payload.confirm_password:
            raise AuthServiceError("Password and confirmation do not match.", status_code=400)

        strength_err = validate_password_strength(payload.password)
        if strength_err:
            raise AuthServiceError(strength_err, status_code=400)

        lang = payload.preferred_language.strip().lower()
        if lang not in SUPPORTED_LANGUAGE_CODES:
            raise AuthServiceError(
                f"Unsupported preferred language '{payload.preferred_language}'.",
                status_code=400,
            )

        existing = user_repository.get_by_email(db, email)
        if existing:
            raise AuthServiceError(
                "An account with this email address already exists.",
                status_code=409,
            )

        # Public registration strictly receives the ordinary citizen role
        user = UserRecord(
            full_name=payload.full_name.strip(),
            email=email,
            mobile_number=mobile,
            password_hash=hash_password(payload.password),
            role="citizen",
            user_type=payload.user_type,
            state=payload.state.strip(),
            district=payload.district.strip(),
            preferred_language=lang,
            is_active=True,
            is_verified=False,
        )
        created = user_repository.create_user(db, user)
        return self._issue_session_tokens(db, created, remember_me=False)

    def authenticate_user(
        self,
        db: Session,
        payload: LoginRequest,
    ) -> tuple[AuthTokenResponse, str, int]:
        email_norm = (payload.email or "").strip().lower()
        user = user_repository.get_by_email(db, email_norm) if email_norm else None

        # Never reveal whether an email address exists
        if not user or not verify_password_hash(payload.password, user.password_hash):
            raise AuthServiceError("Invalid email or password.", status_code=401)

        if not user.is_active:
            raise AuthServiceError(
                "This account is inactive. Please contact an administrator.",
                status_code=403,
            )

        return self._issue_session_tokens(db, user, remember_me=payload.remember_me)

    def refresh_session(
        self,
        db: Session,
        raw_refresh_token: str | None,
    ) -> tuple[AuthTokenResponse, str, int]:
        if not raw_refresh_token:
            raise AuthServiceError("Refresh token missing.", status_code=401)

        token_digest = hash_token(raw_refresh_token.strip())
        rec = user_repository.get_refresh_token_by_hash(db, token_digest)
        if not rec:
            raise AuthServiceError("Invalid refresh token.", status_code=401)

        # Detect token reuse: if already revoked, invalidate entire user refresh family
        if rec.revoked_at is not None:
            user_repository.revoke_all_user_refresh_tokens(db, rec.user_id)
            raise AuthServiceError(
                "Refresh token has already been rotated or revoked. Please sign in again.",
                status_code=401,
            )

        now = datetime.now(timezone.utc)
        if _ensure_utc(rec.expires_at) < now:
            user_repository.revoke_refresh_token(db, rec)
            raise AuthServiceError("Refresh token has expired. Please sign in again.", status_code=401)

        user = user_repository.get_by_id(db, rec.user_id)
        if not user or not user.is_active:
            user_repository.revoke_refresh_token(db, rec)
            raise AuthServiceError("User account is inactive or unavailable.", status_code=401)

        # Rotate refresh token
        settings = get_settings()
        new_raw_refresh = generate_opaque_token(48)
        new_digest = hash_token(new_raw_refresh)
        user_repository.revoke_refresh_token(db, rec, replaced_by_hash=new_digest)

        remaining_seconds = max(
            int((_ensure_utc(rec.expires_at) - now).total_seconds()),
            settings.refresh_token_expire_days * 86400,
        )
        new_rec = RefreshTokenRecord(
            user_id=user.id,
            token_hash=new_digest,
            expires_at=now + timedelta(seconds=remaining_seconds),
        )
        user_repository.create_refresh_token(db, new_rec)

        access_token, _jti, _exp = create_access_token(
            subject=user.subject_id,
            role=user.role,
            user_id=user.id,
        )
        response = AuthTokenResponse(
            access_token=access_token,
            token_type="bearer",
            expires_in_seconds=settings.access_token_expire_minutes * 60,
            user=user_service.to_out(user),
        )
        return response, new_raw_refresh, remaining_seconds

    def logout(
        self,
        db: Session,
        raw_access_token: str | None,
        raw_refresh_token: str | None,
    ) -> None:
        if raw_refresh_token:
            rec = user_repository.get_refresh_token_by_hash(db, hash_token(raw_refresh_token.strip()))
            if rec and rec.revoked_at is None:
                user_repository.revoke_refresh_token(db, rec)

        if raw_access_token:
            payload = decode_access_token(raw_access_token)
            if payload and payload.get("jti"):
                exp_ts = payload.get("exp")
                exp_dt = (
                    datetime.fromtimestamp(int(exp_ts), tz=timezone.utc)
                    if exp_ts
                    else datetime.now(timezone.utc) + timedelta(minutes=30)
                )
                user_repository.revoke_access_jti(db, str(payload["jti"]), exp_dt)


auth_service = AuthService()
