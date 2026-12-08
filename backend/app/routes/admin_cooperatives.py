"""Protected Administrator Cooperative Society Management API routes."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.cooperative_models import (
    CooperativeAuditLogOut,
    CooperativeCreateRequest,
    CooperativeDocumentOut,
    CooperativeListResponse,
    CooperativeServiceItemOut,
    CooperativeServicesBulkRequest,
    CooperativeSummaryOut,
    CooperativeUpdateRequest,
    CooperativeVerificationUpdateRequest,
)
from app.services.cooperative_search_service import cooperative_search_service
from app.services.cooperative_service import CooperativeServiceError, cooperative_service
from app.utils.auth import AuthPrincipal, require_admin

router = APIRouter(
    prefix="/api/admin/cooperatives",
    tags=["Admin Cooperatives"],
    dependencies=[Depends(require_admin)],
)


@router.get("/", response_model=CooperativeListResponse, summary="List and filter all directory records (Admin)")
def admin_list_cooperatives(
    q: str | None = Query(default=None, max_length=150),
    state: str | None = Query(default=None, max_length=100),
    district: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=120),
    verification_status: str | None = Query(default=None, max_length=40),
    include_archived: bool = Query(default=True),
    sort_by: str = Query(default="recently_added", pattern="^(society_name|recently_added|society_category)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> CooperativeListResponse:
    return cooperative_search_service.search_societies(
        db=db,
        q=q,
        state=state,
        district=district,
        category=category,
        verification_status=verification_status,
        include_archived=include_archived,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.post("/", response_model=CooperativeSummaryOut, status_code=201, summary="Create cooperative society record (Admin)")
def admin_create_cooperative(
    payload: CooperativeCreateRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> CooperativeSummaryOut:
    try:
        return cooperative_service.admin_create_society(db, payload, admin)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.patch("/{society_id}", response_model=CooperativeSummaryOut, summary="Update or archive cooperative society record (Admin)")
def admin_update_cooperative(
    society_id: int,
    payload: CooperativeUpdateRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> CooperativeSummaryOut:
    try:
        return cooperative_service.admin_update_society(db, society_id, payload, admin)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.patch("/{society_id}/verification", response_model=CooperativeSummaryOut, summary="Update society verification status (Admin)")
def admin_update_verification(
    society_id: int,
    payload: CooperativeVerificationUpdateRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> CooperativeSummaryOut:
    try:
        return cooperative_service.admin_update_verification(db, society_id, payload, admin)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/{society_id}/services", response_model=list[CooperativeServiceItemOut], summary="Add or update society services (Admin)")
def admin_manage_services(
    society_id: int,
    payload: CooperativeServicesBulkRequest,
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> list[CooperativeServiceItemOut]:
    try:
        return cooperative_service.admin_update_services(db, society_id, payload, admin)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/{society_id}/documents", response_model=list[CooperativeDocumentOut], summary="Upload supporting society documents (Admin)")
async def admin_upload_society_documents(
    society_id: int,
    files: list[UploadFile] = File(...),
    is_public: bool = Form(True),
    db: Session = Depends(get_db),
    admin: AuthPrincipal = Depends(require_admin),
) -> list[CooperativeDocumentOut]:
    try:
        return await cooperative_service.admin_upload_documents(
            db, society_id, files, is_public, admin
        )
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{society_id}/audit", response_model=list[CooperativeAuditLogOut], summary="View audit log history for a society (Admin)")
def admin_get_audit_history(
    society_id: int,
    db: Session = Depends(get_db),
) -> list[CooperativeAuditLogOut]:
    try:
        return cooperative_service.admin_get_audit_logs(db, society_id)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
