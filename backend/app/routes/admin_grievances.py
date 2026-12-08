"""Protected Administrator Grievance Management API routes."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.grievance_models import (
    AdminAssignRequest,
    AdminRemarkRequest,
    AdminStatusUpdateRequest,
    GrievanceDetailOut,
    GrievanceListResponse,
    GrievanceStatsOut,
)
from app.services.grievance_service import GrievanceServiceError, grievance_service
from app.utils.auth import AuthPrincipal, require_admin

router = APIRouter(
    prefix="/api/admin/grievances",
    tags=["Admin Grievances"],
    dependencies=[Depends(require_admin)],
)


@router.get("/", response_model=GrievanceListResponse, summary="List all grievances (Admin)")
def admin_list_grievances(
    status: str | None = Query(default=None, max_length=40),
    category: str | None = Query(default=None, max_length=100),
    state: str | None = Query(default=None, max_length=100),
    district: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
) -> GrievanceListResponse:
    return grievance_service.admin_list_grievances(
        db=db,
        status=status,
        category=category,
        state=state,
        district=district,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/statistics", response_model=GrievanceStatsOut, summary="Get grievance statistics (Admin)")
def admin_grievance_statistics(db: Session = Depends(get_db)) -> GrievanceStatsOut:
    return grievance_service.admin_statistics(db)


@router.get("/{grievance_id}", response_model=GrievanceDetailOut, summary="View full grievance details (Admin)")
def admin_get_grievance_detail(
    grievance_id: int, db: Session = Depends(get_db)
) -> GrievanceDetailOut:
    try:
        return grievance_service.admin_get_detail(db, grievance_id)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.patch("/{grievance_id}/status", response_model=GrievanceDetailOut, summary="Update grievance status (Admin)")
def admin_update_grievance_status(
    grievance_id: int,
    payload: AdminStatusUpdateRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> GrievanceDetailOut:
    try:
        return grievance_service.admin_update_status(db, grievance_id, payload, admin)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.patch("/{grievance_id}/assign", response_model=GrievanceDetailOut, summary="Assign department or officer (Admin)")
def admin_assign_grievance(
    grievance_id: int,
    payload: AdminAssignRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> GrievanceDetailOut:
    try:
        return grievance_service.admin_assign(db, grievance_id, payload, admin)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/{grievance_id}/remarks", response_model=GrievanceDetailOut, summary="Add internal or public remark (Admin)")
def admin_add_grievance_remark(
    grievance_id: int,
    payload: AdminRemarkRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> GrievanceDetailOut:
    try:
        return grievance_service.admin_add_remark(db, grievance_id, payload, admin)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
