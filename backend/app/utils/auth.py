"""Session token signing, password hashing, and role-based FastAPI dependencies."""

import argparse
import base64
from dataclasses import dataclass
import hashlib
import hmac
import json
import secrets
import time

from app.utils.config import get_settings

TOKEN_TTL_CITIZEN_SECONDS = 60 * 60 * 24 * 7  # 7 days
TOKEN_TTL_ADMIN_SECONDS = 60 * 60 * 8        # 8 hours


@dataclass(frozen=True)
class AuthPrincipal:
    """Authenticated user or admin identity extracted from a verified Bearer/cookie token."""

    subject: str
    role: str  # "citizen" | "admin" | "super_admin"


def hash_password(password: str, salt: str | None = None) -> str:
    """Hash a password using PBKDF2-HMAC-SHA256 for legacy ADMIN_PASSWORD_HASH CLI."""
    salt_val = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt_val.encode("utf-8"),
        120_000,
    ).hex()
    return f"pbkdf2_sha256${salt_val}${digest}"


def verify_password(password: str, encoded_hash: str) -> bool:
    """Verify a plaintext password against a pbkdf2_sha256$salt$digest hash."""
    parts = encoded_hash.strip().split("$")
    if len(parts) != 3 or parts[0] != "pbkdf2_sha256":
        return False
    _, salt_val, expected_digest = parts
    candidate = hash_password(password, salt=salt_val).split("$")[2]
    return hmac.compare_digest(candidate, expected_digest)


def _b64url_encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode("ascii")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_signed_token(subject: str, role: str, ttl_seconds: int) -> str:
    """Create a legacy HMAC-SHA256 signed bearer token."""
    settings = get_settings()
    payload = {
        "sub": subject,
        "role": role,
        "exp": int(time.time()) + ttl_seconds,
    }
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    sig = hmac.new(
        settings.resolved_session_secret.encode("utf-8"),
        payload_b64.encode("ascii"),
        hashlib.sha256,
    ).digest()
    return f"{payload_b64}.{_b64url_encode(sig)}"


def decode_signed_token(token: str) -> AuthPrincipal | None:
    """Verify signature and expiry of a legacy HMAC-SHA256 bearer token."""
    settings = get_settings()
    parts = token.strip().split(".")
    if len(parts) != 2:
        return None
    payload_b64, sig_b64 = parts

    expected_sig = hmac.new(
        settings.resolved_session_secret.encode("utf-8"),
        payload_b64.encode("ascii"),
        hashlib.sha256,
    ).digest()

    try:
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        return None

    if int(payload.get("exp", 0)) < int(time.time()):
        return None

    sub = str(payload.get("sub", "")).strip()
    role = str(payload.get("role", "")).strip()
    if not sub or role not in ("citizen", "admin", "super_admin"):
        return None
    return AuthPrincipal(subject=sub, role=role)


# Re-export DB-backed JWT/Cookie/RBAC dependencies for all routers seamlessly
from app.utils.permissions import (  # noqa: E402,F401
    get_current_user,
    get_optional_principal,
    require_admin,
    require_authenticated_user,
    require_super_admin,
)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate PBKDF2 hash for ADMIN_PASSWORD_HASH.")
    parser.add_argument("--hash-password", required=True, help="Password to hash")
    args = parser.parse_args()
    print(hash_password(args.hash_password))
