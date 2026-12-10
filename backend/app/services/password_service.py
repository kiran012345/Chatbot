"""Password reset token generation, hashing, verification, and password update workflows."""

from datetime import datetime, timedelta, timezone
import logging
from sqlalchemy.orm import Session

from app.database.user_repository import user_repository
from app.models.user_models import PasswordResetTokenRecord, UserRecord
from app.services.email_service import email_service
from app.utils.config import get_settings
from app.utils.security import (
    generate_opaque_token,
    hash_password,
    hash_token,
    validate_email_address,
    validate_password_strength,
    verify_password_hash,
)

logger = logging.getLogger("cooperative_ai.password")


class PasswordServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


class PasswordService:
    """Handles secure password changes and time-limited single-use reset tokens."""

    def change_password(
        self,
        db: Session,
        user: UserRecord,
        current_password: str,
        new_password: str,
        confirm_password: str,
    ) -> None:
        if not verify_password_hash(current_password, user.password_hash):
            raise PasswordServiceError("Current password is incorrect.", status_code=400)

        if new_password != confirm_password:
            raise PasswordServiceError("New password and confirmation do not match.", status_code=400)

        strength_err = validate_password_strength(new_password)
        if strength_err:
            raise PasswordServiceError(strength_err, status_code=400)

        if verify_password_hash(new_password, user.password_hash):
            raise PasswordServiceError(
                "New password must differ from your current password.",
                status_code=400,
            )

        user.password_hash = hash_password(new_password)
        user_repository.update_user(db, user)
        user_repository.revoke_all_user_refresh_tokens(db, user.id)

    def request_password_reset(
        self,
        db: Session,
        email: str,
    ) -> tuple[str, str, str | None]:
        """Generate a single-use reset token without disclosing whether the email exists.

        Returns (public_message, delivery_mode, dev_only_token).
        """
        settings = get_settings()
        generic_msg = (
            "If an account matches that email address, password reset instructions "
            "have been prepared."
        )
        try:
            normalized_email = validate_email_address(email)
        except ValueError as exc:
            raise PasswordServiceError(str(exc), status_code=400) from exc

        user = user_repository.get_by_email(db, normalized_email)
        is_dev = settings.environment.strip().lower() == "development"

        if not user or not user.is_active:
            delivery_mode = (
                "smtp"
                if settings.is_smtp_configured
                else ("development_only" if is_dev else "email_unconfigured")
            )
            return generic_msg, delivery_mode, None

        # Invalidate any previously issued unused tokens for this user
        user_repository.invalidate_unused_reset_tokens(db, user.id)

        raw_token = generate_opaque_token(32)
        token_digest = hash_token(raw_token)
        expires_at = datetime.now(timezone.utc) + timedelta(
            minutes=settings.reset_token_expire_minutes
        )

        rec = PasswordResetTokenRecord(
            user_id=user.id,
            token_hash=token_digest,
            expires_at=expires_at,
        )
        user_repository.create_reset_token(db, rec)

        if settings.is_smtp_configured:
            reset_body = (
                "Cooperative Connect Password Reset\n\n"
                "Use the following single-use reset token within "
                f"{settings.reset_token_expire_minutes} minutes:\n{raw_token}\n"
            )
            email_service.send_email(
                to_email=user.email,
                subject="Cooperative Connect — Password Reset Instructions",
                body=reset_body,
            )
            return generic_msg, "smtp", None

        if is_dev:
            logger.info(
                "Development-only password reset generated for user_id=%s (email configured).",
                user.id,
            )
            return generic_msg, "development_only", raw_token

        return generic_msg, "email_unconfigured", None

    def reset_password_with_token(
        self,
        db: Session,
        raw_token: str,
        new_password: str,
        confirm_password: str,
    ) -> None:
        if new_password != confirm_password:
            raise PasswordServiceError("New password and confirmation do not match.", status_code=400)

        strength_err = validate_password_strength(new_password)
        if strength_err:
            raise PasswordServiceError(strength_err, status_code=400)

        token_digest = hash_token(raw_token.strip())
        rec = user_repository.get_reset_token_by_hash(db, token_digest)
        now = datetime.now(timezone.utc)

        if not rec or rec.used_at is not None or _ensure_utc(rec.expires_at) < now:
            raise PasswordServiceError(
                "This password reset link or token is invalid or has expired.",
                status_code=400,
            )

        user = user_repository.get_by_id(db, rec.user_id)
        if not user or not user.is_active:
            raise PasswordServiceError(
                "This password reset link or token is invalid or has expired.",
                status_code=400,
            )

        user.password_hash = hash_password(new_password)
        user_repository.update_user(db, user)
        user_repository.mark_reset_token_used(db, rec)
        user_repository.invalidate_unused_reset_tokens(db, user.id)
        user_repository.revoke_all_user_refresh_tokens(db, user.id)


password_service = PasswordService()
