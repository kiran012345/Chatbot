"""One-time / CLI Administrator & Super Administrator Provisioning Script.

Usage (Environment Variables - recommended for automation):
  PROVISION_ADMIN_EMAIL="admin@coop.gov.in" \
  PROVISION_ADMIN_PASSWORD="..." \
  PROVISION_ADMIN_NAME="Portal Administrator" \
  PROVISION_ADMIN_ROLE="super_admin" \
  python -m scripts.create_admin

Usage (Interactive Prompt):
  python -m scripts.create_admin

Security Guarantees:
- Never hardcodes any default administrator password or email.
- Hashes passwords with Argon2id before storing in SQLite/PostgreSQL.
- Prevents repeated provisioning once an administrator account exists unless explicitly invoked
  by a host operator passing --allow-additional.
"""

import argparse
import getpass
import os
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.database.connection import SessionLocal  # noqa: E402
from app.database.user_repository import init_user_tables, user_repository  # noqa: E402
from app.models.user_models import UserRecord  # noqa: E402
from app.utils.security import (  # noqa: E402
    hash_password,
    validate_email_address,
    validate_password_strength,
)


def provision_administrator(
    email: str,
    password: str,
    full_name: str,
    state: str,
    district: str,
    role: str,
    allow_additional: bool = False,
) -> UserRecord:
    if role not in ("admin", "super_admin"):
        raise ValueError("Role must be 'admin' or 'super_admin'.")

    clean_email = validate_email_address(email)
    strength_err = validate_password_strength(password)
    if strength_err:
        raise ValueError(strength_err)

    init_user_tables()
    db = SessionLocal()
    try:
        existing_admin_count = user_repository.count_by_roles(db, ("admin", "super_admin"))
        if existing_admin_count > 0 and not allow_additional:
            raise RuntimeError(
                "An administrator account already exists. Refusing duplicate provisioning without --allow-additional."
            )

        if user_repository.get_by_email(db, clean_email):
            raise RuntimeError(f"An account with email '{clean_email}' already exists.")

        user = UserRecord(
            full_name=full_name.strip(),
            email=clean_email,
            mobile_number=None,
            password_hash=hash_password(password),
            role=role,
            user_type="Super Administrator" if role == "super_admin" else "Administrator",
            state=state.strip(),
            district=district.strip(),
            preferred_language="en",
            is_active=True,
            is_verified=True,
        )
        return user_repository.create_user(db, user)
    finally:
        db.close()


def main() -> int:
    parser = argparse.ArgumentParser(description="Provision an initial Administrator or Super Administrator.")
    parser.add_argument(
        "--role",
        choices=["admin", "super_admin"],
        default=os.getenv("PROVISION_ADMIN_ROLE", "super_admin"),
        help="Account role to provision (default: super_admin).",
    )
    parser.add_argument(
        "--allow-additional",
        action="store_true",
        help="Allow provisioning another admin when one already exists.",
    )
    args = parser.parse_args()

    email = os.getenv("PROVISION_ADMIN_EMAIL", "").strip()
    password = os.getenv("PROVISION_ADMIN_PASSWORD", "")
    full_name = os.getenv("PROVISION_ADMIN_NAME", "").strip()
    state = os.getenv("PROVISION_ADMIN_STATE", "All India").strip()
    district = os.getenv("PROVISION_ADMIN_DISTRICT", "Headquarters").strip()

    if not email:
        email = input("Administrator Email: ").strip()
    if not full_name:
        full_name = input("Administrator Full Name: ").strip()
    if not password:
        password = getpass.getpass("Administrator Password: ")
        confirm = getpass.getpass("Confirm Password: ")
        if password != confirm:
            print("Error: passwords do not match.", file=sys.stderr)
            return 1

    try:
        created = provision_administrator(
            email=email,
            password=password,
            full_name=full_name,
            state=state or "All India",
            district=district or "Headquarters",
            role=args.role,
            allow_additional=args.allow_additional,
        )
    except Exception as exc:
        print(f"Provisioning aborted: {exc}", file=sys.stderr)
        return 1

    print(
        f"Provisioned {created.role} account cleanly: id={created.id}, subject={created.subject_id}, email={created.email}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
