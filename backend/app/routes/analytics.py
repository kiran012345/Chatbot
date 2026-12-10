"""Protected Admin Analytics endpoints and authenticated Voice telemetry endpoint."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.analytics_repository import analytics_repository
from app.database.connection import get_db
from app.models.analytics_models import (
    AnalyticsOverviewResponse,
    ChatbotAnalyticsResponse,
    GrievanceAnalyticsResponse,
    LanguageAnalyticsResponse,
    NotificationAnalyticsResponse,
    SchemeAnalyticsResponse,
    TrendsAnalyticsResponse,
    VoiceAnalyticsResponse,
    VoiceEventTrackRequest,
)
from app.services.analytics_service import AnalyticsValidationError, analytics_service
from app.utils.auth import (
    AuthPrincipal,
    require_admin,
    require_authenticated_user,
)

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.post("/track-voice", summary="Record minimal non-sensitive voice interaction telemetry")
def track_voice_telemetry(
    payload: VoiceEventTrackRequest,
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> dict:
    """Record speech recognition/playback attempt counts without storing audio or text."""
    event_type = (
        "voice_recognition" if payload.event_kind == "recognition" else "voice_interaction"
    )
    analytics_repository.log_event(
        db=db,
        event_type=event_type,
        user_id=principal.subject,
        entity_type="voice",
        language=payload.language,
        metadata={"success": payload.success},
    )
    return {"success": True}


@router.get(
    "/overview",
    response_model=AnalyticsOverviewResponse,
    dependencies=[Depends(require_admin)],
    summary="Analytics KPI overview (Admin)",
)
def analytics_overview(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> AnalyticsOverviewResponse:
    try:
        return analytics_service.get_overview(
            db, start_date=start_date, end_date=end_date, state=state, district=district, category=category, status=status
        )
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/grievances",
    response_model=GrievanceAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="Detailed grievance analytics (Admin)",
)
def grievance_analytics(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> GrievanceAnalyticsResponse:
    try:
        return analytics_service.get_grievance_analytics(
            db, start_date=start_date, end_date=end_date, state=state, district=district, category=category, status=status
        )
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/schemes",
    response_model=SchemeAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="Government scheme engagement analytics (Admin)",
)
def scheme_analytics(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> SchemeAnalyticsResponse:
    try:
        return analytics_service.get_scheme_analytics(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/chatbot",
    response_model=ChatbotAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="AI chatbot and RAG usage analytics (Admin)",
)
def chatbot_analytics(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> ChatbotAnalyticsResponse:
    try:
        return analytics_service.get_chatbot_analytics(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/languages",
    response_model=LanguageAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="Multilingual interaction analytics (Admin)",
)
def language_analytics(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> LanguageAnalyticsResponse:
    try:
        return analytics_service.get_language_analytics(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/voice",
    response_model=VoiceAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="Voice assistant usage analytics (Admin)",
)
def voice_analytics(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> VoiceAnalyticsResponse:
    try:
        return analytics_service.get_voice_analytics(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/notifications",
    response_model=NotificationAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="Notification and announcement analytics (Admin)",
)
def notification_analytics(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> NotificationAnalyticsResponse:
    try:
        return analytics_service.get_notification_analytics(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get(
    "/trends",
    response_model=TrendsAnalyticsResponse,
    dependencies=[Depends(require_admin)],
    summary="Platform-wide daily trends (Admin)",
)
def platform_trends(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> TrendsAnalyticsResponse:
    try:
        return analytics_service.get_trends(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
