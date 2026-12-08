"""Public published announcements and protected Admin announcements routes."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.notification_models import (
    AnnouncementCreateRequest,
    AnnouncementListResponse,
    AnnouncementOut,
    AnnouncementUpdateRequest,
)
from app.services.announcement_service import AnnouncementServiceError, announcement_service
from app.utils.auth import require_admin

router = APIRouter(prefix="/api/announcements", tags=["Announcements"])
admin_router = APIRouter(
    prefix="/api/admin/announcements",
    tags=["Admin Announcements"],
    dependencies=[Depends(require_admin)],
)


@router.get("/", response_model=AnnouncementListResponse, summary="List published announcements")
def list_published_announcements(
    category: str | None = Query(default=None, max_length=80),
    audience: str | None = Query(default=None, max_length=80),
    state: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
) -> AnnouncementListResponse:
    """Return only published announcements visible to citizens and members."""
    return announcement_service.list_published(
        db=db,
        category=category,
        audience=audience,
        state=state,
        page=page,
        page_size=page_size,
    )


@router.get("/{announcement_id}", response_model=AnnouncementOut, summary="View published announcement")
def get_published_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
) -> AnnouncementOut:
    """Return a published announcement (returns 404 for draft/scheduled/archived)."""
    try:
        return announcement_service.get_published_detail(db, announcement_id)
    except AnnouncementServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


# --- Admin Announcements Endpoints ---

@admin_router.get("/", response_model=AnnouncementListResponse, summary="List all announcements (Admin)")
def admin_list_announcements(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=50),
    db: Session = Depends(get_db),
) -> AnnouncementListResponse:
    return announcement_service.admin_list(db, page=page, page_size=page_size)


@admin_router.post("/", response_model=AnnouncementOut, status_code=201, summary="Create announcement (Admin)")
def admin_create_announcement(
    payload: AnnouncementCreateRequest,
    db: Session = Depends(get_db),
) -> AnnouncementOut:
    try:
        return announcement_service.admin_create(db, payload)
    except AnnouncementServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@admin_router.patch("/{announcement_id}", response_model=AnnouncementOut, summary="Edit announcement (Admin)")
def admin_edit_announcement(
    announcement_id: int,
    payload: AnnouncementUpdateRequest,
    db: Session = Depends(get_db),
) -> AnnouncementOut:
    try:
        return announcement_service.admin_edit(db, announcement_id, payload)
    except AnnouncementServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@admin_router.post("/{announcement_id}/publish", response_model=AnnouncementOut, summary="Publish announcement (Admin)")
def admin_publish_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
) -> AnnouncementOut:
    try:
        return announcement_service.admin_publish(db, announcement_id)
    except AnnouncementServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@admin_router.post("/{announcement_id}/archive", response_model=AnnouncementOut, summary="Archive announcement (Admin)")
def admin_archive_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
) -> AnnouncementOut:
    try:
        return announcement_service.admin_archive(db, announcement_id)
    except AnnouncementServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
