"""Cryptographic security utilities: Argon2 password hashing, JWT tokens, and random tokens."""

from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import re
import secrets
import uuid
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerifyMismatchError
import jwt
from jwt import InvalidTokenError

from app.utils.config import get_settings

_argon2_hasher = PasswordHasher(
    time_cost=2,
    memory_cost=65536,
    parallelism=2,
)

EMAIL_REGEX = re.compile(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
MOBILE_REGEX = re.compile(r"^\+?[0-9\s\-]{8,15}$")


def hash_password(password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _argon2_hasher.hash(password)


def verify_password_hash(password: str, stored_hash: str) -> bool:
    """Verify a plaintext password against an Argon2 or legacy PBKDF2 hash."""
    if not password or not stored_hash:
        return False
    cleaned = stored_hash.strip()
    if cleaned.startswith("$argon2"):
        try:
            return _argon2_hasher.verify(cleaned, password)
        except (VerifyMismatchError, InvalidHashError):
            return False

    # Support legacy PBKDF2 format for env-based ADMIN_PASSWORD_HASH compatibility
    parts = cleaned.split("$")
    if len(parts) == 3 and parts[0] == "pbkdf2_sha256":
        _, salt_val, expected_digest = parts
        candidate = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            salt_val.encode("utf-8"),
            120_000,
        ).hex()
        return hmac.compare_digest(candidate, expected_digest)
    return False


def validate_password_strength(password: str) -> str | None:
    """Return an error message if password does not meet security policy, else None."""
    if len(password) < 8:
        return "Password must be at least 8 characters long."
    if len(password) > 128:
        return "Password must be at most 128 characters long."
    if not any(ch.isupper() for ch in password):
        return "Password must include at least one uppercase letter."
    if not any(ch.islower() for ch in password):
        return "Password must include at least one lowercase letter."
    if not any(ch.isdigit() for ch in password):
        return "Password must include at least one number."
    if not any(not ch.isalnum() for ch in password):
        return "Password must include at least one special character."
    return None


def validate_email_address(email: str) -> str:
    cleaned = (email or "").strip().lower()
    if not cleaned or len(cleaned) > 254 or not EMAIL_REGEX.match(cleaned):
        raise ValueError("Please provide a valid email address.")
    return cleaned


def validate_optional_mobile(mobile: str | None) -> str | None:
    if mobile is None:
        return None
    cleaned = mobile.strip()
    if not cleaned:
        return None
    if not MOBILE_REGEX.match(cleaned):
        raise ValueError("Mobile number must contain 8 to 15 digits.")
    return cleaned


def generate_opaque_token(nbytes: int = 48) -> str:
    """Generate a cryptographically random URL-safe token."""
    return secrets.token_urlsafe(nbytes)


def hash_token(raw_token: str) -> str:
    """Return deterministic SHA-256 hex digest of an opaque or JWT token."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(
    subject: str,
    role: str,
    user_id: int | None = None,
    expires_minutes: int | None = None,
) -> tuple[str, str, datetime]:
    """Create a signed JWT access token with unique jti and expiration."""
    settings = get_settings()
    ttl_mins = expires_minutes if expires_minutes is not None else settings.access_token_expire_minutes
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=ttl_mins)
    jti = uuid.uuid4().hex
    payload = {
        "sub": subject,
        "role": role,
        "type": "access",
        "jti": jti,
        "iat": int(now.timestamp()),
        "exp": int(expires_at.timestamp()),
    }
    if user_id is not None:
        payload["uid"] = user_id

    token = jwt.encode(
        payload,
        settings.resolved_session_secret,
        algorithm=settings.algorithm,
    )
    return token, jti, expires_at


def decode_access_token(token: str) -> dict | None:
    """Decode and validate signature + expiration of a JWT access token."""
    settings = get_settings()
    try:
        payload = jwt.decode(
            token.strip(),
            settings.resolved_session_secret,
            algorithms=[settings.algorithm],
            options={"require": ["sub", "role", "exp"]},
        )
    except InvalidTokenError:
        return None

    token_type = payload.get("type", "access")
    if token_type != "access":
        return None
    return payload
