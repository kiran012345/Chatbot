"""User Notification Center, Preferences, and authenticated WebSocket routes."""

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session

from app.database.connection import SessionLocal, get_db
from app.models.notification_models import (
    NotificationListResponse,
    NotificationOut,
    NotificationPreferencesOut,
    NotificationPreferencesUpdateRequest,
    UnreadCountResponse,
)
from app.services.notification_service import NotificationServiceError, notification_service
from app.services.ws_manager import ws_manager
from app.utils.auth import (
    AuthPrincipal,
    require_authenticated_user,
)
from app.utils.permissions import ACCESS_COOKIE_NAME, resolve_token_with_db

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("/", response_model=NotificationListResponse, summary="List user notifications")
def list_notifications(
    filter: str = Query(default="All", max_length=40),
    language: str | None = Query(default=None, max_length=20),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> NotificationListResponse:
    """List paginated notifications belonging exclusively to the authenticated user."""
    return notification_service.list_notifications(
        db=db,
        user_id=principal.subject,
        filter_mode=filter,
        language=language,
        page=page,
        page_size=page_size,
    )


@router.get("/unread-count", response_model=UnreadCountResponse, summary="Get unread notification count")
def get_unread_count(
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> UnreadCountResponse:
    count = notification_service.get_unread_count(db, principal.subject)
    return UnreadCountResponse(unread_count=count)


@router.get("/preferences", response_model=NotificationPreferencesOut, summary="Get notification preferences")
def get_notification_preferences(
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> NotificationPreferencesOut:
    return notification_service.get_preferences(db, principal.subject)


@router.put("/preferences", response_model=NotificationPreferencesOut, summary="Update notification preferences")
def update_notification_preferences(
    payload: NotificationPreferencesUpdateRequest,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> NotificationPreferencesOut:
    return notification_service.update_preferences(db, principal.subject, payload)


@router.patch("/read-all", summary="Mark all notifications as read")
def mark_all_notifications_read(
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> dict:
    updated = notification_service.mark_all_read(db, principal.subject)
    return {"success": True, "updated_count": updated}


@router.patch("/{notification_id}/read", response_model=NotificationOut, summary="Mark a notification as read")
def mark_notification_read(
    notification_id: int,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> NotificationOut:
    try:
        return notification_service.mark_read(db, principal.subject, notification_id)
    except NotificationServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.delete("/{notification_id}", summary="Delete or dismiss a notification")
def delete_notification(
    notification_id: int,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> dict:
    try:
        notification_service.delete_notification(db, principal.subject, notification_id)
        return {"success": True, "notification_id": notification_id}
    except NotificationServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.websocket("/ws")
async def notifications_websocket(
    websocket: WebSocket,
    token: str = Query(default=""),
):
    """Authenticated WebSocket channel delivering live notifications to the owning user."""
    raw_tok = token.strip() or (websocket.cookies.get(ACCESS_COOKIE_NAME) or "").strip()
    principal = None
    if raw_tok:
        db = SessionLocal()
        try:
            resolved = resolve_token_with_db(raw_tok, db)
            principal = resolved.principal if resolved else None
        finally:
            db.close()

    if principal is None:
        await websocket.close(code=1008, reason="Authentication required")
        return

    await ws_manager.connect(principal.subject, websocket)
    try:
        while True:
            # Keep connection alive; ignore client pings/messages
            await websocket.receive_text()
    except WebSocketDisconnect:
        ws_manager.disconnect(principal.subject, websocket)
    except Exception:
        ws_manager.disconnect(principal.subject, websocket)
