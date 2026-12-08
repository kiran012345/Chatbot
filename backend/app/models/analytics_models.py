"""SQLAlchemy ORM model and Pydantic schemas for Analytics & Reporting."""

from datetime import datetime, timezone
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, Index, Integer, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base


class AnalyticsEventRecord(Base):
    """Minimal non-sensitive event tracking table in SQLite."""

    __tablename__ = "analytics_events"
    __table_args__ = (
        Index("ix_analytics_events_type_created", "event_type", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    event_type: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    user_id: Mapped[str | None] = mapped_column(String(80), nullable=True, index=True)
    entity_type: Mapped[str | None] = mapped_column(String(60), nullable=True)
    entity_id: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    language: Mapped[str | None] = mapped_column(String(20), nullable=True, index=True)
    event_metadata: Mapped[dict | None] = mapped_column("metadata", JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )


# --- Pydantic Schemas ---

class VoiceEventTrackRequest(BaseModel):
    """Minimal non-sensitive voice interaction telemetry (never stores audio/text)."""

    event_kind: str = Field(default="recognition", pattern="^(recognition|playback)$")
    language: str = Field(default="en", max_length=20)
    success: bool = True


class LabelCountItem(BaseModel):
    label: str
    count: int


class TrendPoint(BaseModel):
    period: str
    count: int


class MultiTrendPoint(BaseModel):
    period: str
    grievances: int = 0
    chat: int = 0
    voice: int = 0
    schemes: int = 0


class AnalyticsOverviewResponse(BaseModel):
    start_date: str | None = None
    end_date: str | None = None
    total_grievances: int
    resolved_grievances: int
    pending_grievances: int
    rejected_grievances: int
    closed_grievances: int
    resolution_rate: float | None = None
    total_documents: int
    total_chat_interactions: int
    previous_period_grievances: int | None = None
    grievance_change_percent: float | None = None
    has_historical_comparison: bool = False


class RegionalStatItem(BaseModel):
    region: str
    count: int


class GrievanceAnalyticsResponse(BaseModel):
    total_grievances: int
    resolved_grievances: int
    pending_grievances: int
    rejected_grievances: int
    closed_grievances: int
    resolution_rate: float | None = None
    average_resolution_hours: float | None = None
    status_distribution: list[LabelCountItem]
    category_distribution: list[LabelCountItem]
    registration_trend: list[TrendPoint]
    state_distribution: list[RegionalStatItem]
    district_distribution: list[RegionalStatItem]
    has_sufficient_regional_data: bool


class SchemeViewStat(BaseModel):
    scheme_id: str
    scheme_name: str
    category: str
    views: int
    eligibility_checks: int


class SchemeAnalyticsResponse(BaseModel):
    total_schemes_available: int
    total_scheme_views: int
    total_eligibility_checks: int
    schemes_by_category: list[LabelCountItem]
    engagement_by_category: list[LabelCountItem]
    most_viewed_schemes: list[SchemeViewStat]
    disclaimer: str = (
        "Engagement metrics reflect scheme detail views and preliminary eligibility "
        "checks only; they do not represent verified benefit approvals."
    )


class ChatbotAnalyticsResponse(BaseModel):
    total_conversations: int | None = None
    total_questions: int
    rag_answered_count: int
    non_rag_count: int
    error_count: int
    average_response_time_ms: float | None = None
    interactions_over_time: list[TrendPoint]
    rag_vs_non_rag: list[LabelCountItem]
    frequently_discussed_topics: list[LabelCountItem]


class LanguageTrendPoint(BaseModel):
    period: str
    en: int = 0
    te: int = 0
    hi: int = 0
    ta: int = 0
    kn: int = 0
    ml: int = 0


class LanguageAnalyticsResponse(BaseModel):
    total_interactions: int
    most_used_language: str | None = None
    interactions_by_language: list[LabelCountItem]
    language_trends: list[LanguageTrendPoint]


class VoiceAnalyticsResponse(BaseModel):
    total_voice_interactions: int
    recognition_success_count: int
    recognition_failure_count: int
    voice_by_language: list[LabelCountItem]
    voice_over_time: list[TrendPoint]


class NotificationAnalyticsResponse(BaseModel):
    total_notifications: int
    read_notifications: int
    unread_notifications: int
    read_rate: float | None = None
    by_category: list[LabelCountItem]
    total_announcements: int
    published_announcements: int


class TrendsAnalyticsResponse(BaseModel):
    timeline: list[MultiTrendPoint]


class GrievanceReportRow(BaseModel):
    tracking_id: str
    category: str
    state: str
    district: str
    current_status: str
    preferred_language: str
    assigned_department: str | None = None
    created_at: str


class GrievanceReportResponse(BaseModel):
    report_title: str
    generated_at: str
    filters_applied: dict
    summary: dict
    rows: list[GrievanceReportRow]


class SchemeReportResponse(BaseModel):
    report_title: str
    generated_at: str
    filters_applied: dict
    summary: dict
    rows: list[SchemeViewStat]
