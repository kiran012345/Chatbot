"""Protected User Profile & Administrator User Management API routes."""

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.auth_models import GenericMessageResponse
from app.models.user_models import (
    AdminUserListResponse,
    AdminUserRoleUpdateRequest,
    AdminUserStatusUpdateRequest,
    ChangePasswordRequest,
    UserOut,
    UserProfileUpdateRequest,
    UserRecord,
)
from app.services.password_service import PasswordServiceError, password_service
from app.services.user_service import UserServiceError, user_service
from app.utils.auth import AuthPrincipal
from app.utils.permissions import get_current_user, require_admin, require_super_admin

router = APIRouter(prefix="/api/users", tags=["Users"])
admin_router = APIRouter(
    prefix="/api/admin/users",
    tags=["Admin Users"],
    dependencies=[Depends(require_admin)],
)


@router.get("/me", response_model=UserOut, summary="Get authenticated user profile")
def get_my_profile(current_user: UserRecord = Depends(get_current_user)) -> UserOut:
    """Return full profile of the currently authenticated user."""
    return user_service.to_out(current_user)


@router.patch("/me", response_model=UserOut, summary="Update authenticated user profile")
async def update_my_profile(
    request: Request,
    payload: UserProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: UserRecord = Depends(get_current_user),
) -> UserOut:
    """Update permitted profile attributes (roles/status changes are strictly rejected)."""
    try:
        raw_body = await request.json()
        if not isinstance(raw_body, dict):
            raw_body = {}
    except Exception:
        raw_body = {}

    try:
        return user_service.update_profile(db, current_user, payload, raw_fields=raw_body)
    except UserServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/change-password", response_model=GenericMessageResponse, summary="Change user password")
def change_my_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: UserRecord = Depends(get_current_user),
) -> GenericMessageResponse:
    """Verify current password, enforce complexity, update Argon2 hash, and revoke refresh tokens."""
    try:
        password_service.change_password(
            db=db,
            user=current_user,
            current_password=payload.current_password,
            new_password=payload.new_password,
            confirm_password=payload.confirm_password,
        )
    except PasswordServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return GenericMessageResponse(message="Password updated successfully.")


# --- Administrator User Directory & Management Endpoints ---


@admin_router.get("", response_model=AdminUserListResponse, summary="List platform user accounts (Admin)")
def admin_list_users(
    role: str | None = Query(default=None, max_length=30),
    search: str | None = Query(default=None, max_length=120),
    is_active: bool | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> AdminUserListResponse:
    return user_service.admin_list_users(
        db=db, role=role, search=search, is_active=is_active, page=page, page_size=page_size
    )


@admin_router.get("/{user_id}", response_model=UserOut, summary="Inspect user account details (Admin)")
def admin_get_user(user_id: int, db: Session = Depends(get_db)) -> UserOut:
    try:
        return user_service.admin_get_user(db, user_id)
    except UserServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@admin_router.patch("/{user_id}/status", response_model=UserOut, summary="Activate or deactivate user account (Admin)")
def admin_update_user_status(
    user_id: int,
    payload: AdminUserStatusUpdateRequest,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_admin),
) -> UserOut:
    try:
        return user_service.admin_update_status(db, user_id, payload.is_active, principal)
    except UserServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@admin_router.patch("/{user_id}/role", response_model=UserOut, summary="Assign or change user role (Super Admin)")
def admin_update_user_role(
    user_id: int,
    payload: AdminUserRoleUpdateRequest,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_super_admin),
) -> UserOut:
    try:
        return user_service.admin_update_role(db, user_id, payload.role, principal)
    except UserServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
