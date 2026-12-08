"""User profile management and administrator user-directory governance service."""

from sqlalchemy.orm import Session

from app.database.user_repository import user_repository
from app.models.user_models import (
    PUBLIC_USER_TYPES,
    AdminUserListResponse,
    UserOut,
    UserProfileUpdateRequest,
    UserRecord,
)
from app.utils.auth import AuthPrincipal
from app.utils.languages import SUPPORTED_LANGUAGE_CODES
from app.utils.security import validate_optional_mobile


class UserServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class UserService:
    """Handles ordinary user profile edits and admin user management."""

    @staticmethod
    def to_out(user: UserRecord) -> UserOut:
        return UserOut(
            id=user.id,
            subject_id=user.subject_id,
            full_name=user.full_name,
            email=user.email,
            mobile_number=user.mobile_number,
            role=user.role,
            user_type=user.user_type,
            state=user.state,
            district=user.district,
            preferred_language=user.preferred_language,
            is_active=user.is_active,
            is_verified=user.is_verified,
            created_at=user.created_at,
            updated_at=user.updated_at,
        )

    def update_profile(
        self,
        db: Session,
        user: UserRecord,
        payload: UserProfileUpdateRequest,
        raw_fields: dict | None = None,
    ) -> UserOut:
        # Reject any explicit privilege-escalation fields in the raw request
        if raw_fields:
            forbidden_keys = {"role", "is_active", "is_verified", "password_hash", "id"}
            attempted = forbidden_keys.intersection(raw_fields.keys())
            if attempted:
                raise UserServiceError(
                    "Forbidden: account roles and status cannot be modified through profile updates.",
                    status_code=403,
                )

        if payload.full_name is not None:
            cleaned = payload.full_name.strip()
            if len(cleaned) < 2:
                raise UserServiceError("Full name must be at least 2 characters.")
            user.full_name = cleaned

        if "mobile_number" in (raw_fields or {}) or payload.mobile_number is not None:
            try:
                user.mobile_number = validate_optional_mobile(payload.mobile_number)
            except ValueError as exc:
                raise UserServiceError(str(exc)) from exc

        if payload.state is not None:
            user.state = payload.state.strip()

        if payload.district is not None:
            user.district = payload.district.strip()

        if payload.preferred_language is not None:
            lang = payload.preferred_language.strip().lower()
            if lang not in SUPPORTED_LANGUAGE_CODES:
                raise UserServiceError(
                    f"Unsupported preferred language '{payload.preferred_language}'."
                )
            user.preferred_language = lang

        if payload.user_type is not None:
            if payload.user_type not in PUBLIC_USER_TYPES:
                raise UserServiceError("Invalid user type selection.")
            # Preserve admin labels if an admin updates their profile
            if user.role == "citizen":
                user.user_type = payload.user_type

        updated = user_repository.update_user(db, user)
        return self.to_out(updated)

    def admin_list_users(
        self,
        db: Session,
        role: str | None = None,
        search: str | None = None,
        is_active: bool | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> AdminUserListResponse:
        items, total = user_repository.list_users(
            db=db,
            role=role,
            search=search,
            is_active=is_active,
            page=page,
            page_size=page_size,
        )
        return AdminUserListResponse(
            users=[self.to_out(u) for u in items],
            total=total,
            page=page,
            page_size=page_size,
        )

    def admin_get_user(self, db: Session, user_id: int) -> UserOut:
        user = user_repository.get_by_id(db, user_id)
        if not user:
            raise UserServiceError("User account not found.", status_code=404)
        return self.to_out(user)

    def admin_update_status(
        self,
        db: Session,
        target_user_id: int,
        is_active: bool,
        actor: AuthPrincipal,
    ) -> UserOut:
        user = user_repository.get_by_id(db, target_user_id)
        if not user:
            raise UserServiceError("User account not found.", status_code=404)

        if user.subject_id == actor.subject and not is_active:
            raise UserServiceError(
                "Administrators cannot deactivate their own active account.",
                status_code=400,
            )

        if user.role == "super_admin" and actor.role != "super_admin":
            raise UserServiceError(
                "Only a Super Administrator can modify a Super Administrator account.",
                status_code=403,
            )

        user.is_active = is_active
        updated = user_repository.update_user(db, user)
        if not is_active:
            user_repository.revoke_all_user_refresh_tokens(db, user.id)
        return self.to_out(updated)

    def admin_update_role(
        self,
        db: Session,
        target_user_id: int,
        new_role: str,
        actor: AuthPrincipal,
    ) -> UserOut:
        if actor.role != "super_admin":
            raise UserServiceError(
                "Forbidden: only Super Administrators can assign or modify account roles.",
                status_code=403,
            )

        user = user_repository.get_by_id(db, target_user_id)
        if not user:
            raise UserServiceError("User account not found.", status_code=404)

        if user.subject_id == actor.subject and new_role != "super_admin":
            raise UserServiceError(
                "Super Administrators cannot demote their own active account.",
                status_code=400,
            )

        user.role = new_role
        if new_role == "super_admin":
            user.user_type = "Super Administrator"
        elif new_role == "admin":
            user.user_type = "Administrator"
        elif user.user_type in ("Administrator", "Super Administrator"):
            user.user_type = "Citizen"

        updated = user_repository.update_user(db, user)
        user_repository.revoke_all_user_refresh_tokens(db, user.id)
        return self.to_out(updated)


user_service = UserService()
