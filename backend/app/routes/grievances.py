"""Citizen/Member Grievance Registration, Listing, Tracking, and Attachment routes."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.grievance_models import (
    GRIEVANCE_CATEGORIES,
    GrievanceAIClassificationOut,
    GrievanceAIClassifyRequest,
    GrievanceAttachmentOut,
    GrievanceCreateRequest,
    GrievanceDetailOut,
    GrievanceHistoryOut,
    GrievanceListResponse,
    GrievanceTrackingOut,
)
from app.services.grievance_ai_service import grievance_ai_service
from app.services.grievance_service import GrievanceServiceError, grievance_service
from app.utils.auth import (
    AuthPrincipal,
    get_optional_principal,
    require_authenticated_user,
)

router = APIRouter(prefix="/api/grievances", tags=["Grievances"])


@router.get("/categories", response_model=list[str], summary="List grievance categories")
def list_grievance_categories() -> list[str]:
    return list(GRIEVANCE_CATEGORIES)


@router.post(
    "/ai-classify",
    response_model=GrievanceAIClassificationOut,
    summary="Get AI-assisted category & summary suggestions",
)
def ai_classify_grievance(
    payload: GrievanceAIClassifyRequest,
    _principal: AuthPrincipal = Depends(require_authenticated_user),
) -> GrievanceAIClassificationOut:
    """Provide non-binding AI category, department, and missing-detail suggestions."""
    return grievance_ai_service.classify_grievance(
        subject=payload.subject.strip(),
        description=payload.description.strip(),
        preferred_language=payload.preferred_language,
        state=payload.state,
    )


@router.post("/", response_model=GrievanceDetailOut, status_code=201, summary="Submit a grievance")
def submit_grievance(
    payload: GrievanceCreateRequest,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> GrievanceDetailOut:
    """Register a new grievance and generate a unique GRV-YYYY-NNNNNN tracking ID."""
    try:
        return grievance_service.submit_grievance(db, payload, principal)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/", response_model=GrievanceListResponse, summary="List authenticated user's grievances")
def list_my_grievances(
    status: str | None = Query(default=None, max_length=40),
    category: str | None = Query(default=None, max_length=100),
    search: str | None = Query(default=None, max_length=120),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=50),
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> GrievanceListResponse:
    """Return paginated grievances belonging to the authenticated user session."""
    return grievance_service.list_user_grievances(
        db=db,
        principal=principal,
        status=status,
        category=category,
        search=search,
        page=page,
        page_size=page_size,
    )


@router.get("/track/{tracking_id}", response_model=GrievanceTrackingOut, summary="Track grievance by tracking ID")
def track_grievance(
    tracking_id: str,
    db: Session = Depends(get_db),
    principal: AuthPrincipal | None = Depends(get_optional_principal),
) -> GrievanceTrackingOut:
    """Track public status and timeline of a grievance using its GRV tracking ID."""
    try:
        return grievance_service.track_by_id(db, tracking_id, principal)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{grievance_id}", response_model=GrievanceDetailOut, summary="View grievance details")
def get_grievance_details(
    grievance_id: int,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> GrievanceDetailOut:
    """View full grievance details (owner or admin only)."""
    try:
        return grievance_service.get_user_grievance_detail(db, grievance_id, principal)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{grievance_id}/history", response_model=list[GrievanceHistoryOut], summary="View grievance status history")
def get_grievance_history(
    grievance_id: int,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> list[GrievanceHistoryOut]:
    """Return status transition history (public entries for owners; all for admin)."""
    try:
        return grievance_service.get_user_grievance_history(db, grievance_id, principal)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post(
    "/{grievance_id}/attachments",
    response_model=list[GrievanceAttachmentOut],
    summary="Upload supporting PDF or image attachments",
)
async def upload_grievance_attachments(
    grievance_id: int,
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> list[GrievanceAttachmentOut]:
    """Validate and attach PDF, JPG, JPEG, or PNG files (max 5 MB each)."""
    try:
        return await grievance_service.upload_attachments(db, grievance_id, files, principal)
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/{grievance_id}/attachments/{attachment_id}",
    summary="Download or view a grievance attachment",
)
def download_grievance_attachment(
    grievance_id: int,
    attachment_id: int,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> FileResponse:
    """Restricted download for grievance attachments (owner or admin only)."""
    try:
        file_path, original_name, mime_type = grievance_service.get_attachment_file(
            db, grievance_id, attachment_id, principal
        )
    except GrievanceServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return FileResponse(
        path=str(file_path),
        media_type=mime_type,
        headers={"Content-Disposition": f'inline; filename="{original_name}"'},
    )
