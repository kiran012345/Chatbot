"""SQLAlchemy ORM tables and Pydantic schemas for Notifications & Announcements."""

from datetime import datetime, timezone
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import Boolean, DateTime, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base
from app.models.base import TimestampMixin

NOTIFICATION_CATEGORIES: tuple[str, ...] = (
    "Grievances",
    "Schemes",
    "Announcements",
    "Legal",
    "Platform",
)

NOTIFICATION_PRIORITIES: tuple[str, ...] = ("Normal", "Important", "Urgent")

ANNOUNCEMENT_AUDIENCES: tuple[str, ...] = (
    "All users",
    "Farmers",
    "Cooperative society members",
    "State / District",
)

ANNOUNCEMENT_STATUSES: tuple[str, ...] = (
    "draft",
    "scheduled",
    "published",
    "archived",
)


class NotificationRecord(Base):
    """Per-user persistent notification stored in SQLite."""

    __tablename__ = "notifications"
    __table_args__ = (
        UniqueConstraint("user_id", "dedup_key", name="uq_notifications_user_dedup"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="Normal")
    related_type: Mapped[str | None] = mapped_column(String(40), nullable=True)
    related_id: Mapped[str | None] = mapped_column(String(80), nullable=True)
    action_url: Mapped[str | None] = mapped_column(String(300), nullable=True)
    language: Mapped[str] = mapped_column(String(20), nullable=False, default="en")
    original_title: Mapped[str] = mapped_column(String(255), nullable=False)
    original_message: Mapped[str] = mapped_column(Text, nullable=False)
    dedup_key: Mapped[str | None] = mapped_column(String(160), nullable=True, index=True)
    is_read: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )


class NotificationPreferenceRecord(Base):
    """Per-user notification preferences."""

    __tablename__ = "notification_preferences"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    grievance_updates: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    scheme_alerts: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    announcements: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    legal_updates: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    platform_updates: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    email_enabled: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    verified_email: Mapped[str | None] = mapped_column(String(255), nullable=True)
    email_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class AnnouncementRecord(Base, TimestampMixin):
    """Admin-managed announcements table."""

    __tablename__ = "announcements"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, default="Announcements")
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="Normal")
    target_audience: Mapped[str] = mapped_column(String(80), nullable=False, default="All users")
    target_state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    target_district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    language: Mapped[str] = mapped_column(String(20), nullable=False, default="en")
    official_source_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    publication_status: Mapped[str] = mapped_column(String(30), nullable=False, default="draft", index=True)
    scheduled_for: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


# --- Pydantic Schemas ---

class NotificationOut(BaseModel):
    id: int
    user_id: str
    title: str
    message: str
    category: str
    priority: str
    related_type: str | None = None
    related_id: str | None = None
    action_url: str | None = None
    language: str
    original_title: str
    original_message: str
    is_read: bool
    created_at: datetime


class NotificationListResponse(BaseModel):
    items: list[NotificationOut]
    total: int
    unread_count: int
    page: int
    page_size: int


class UnreadCountResponse(BaseModel):
    unread_count: int


class NotificationPreferencesOut(BaseModel):
    grievance_updates: bool
    scheme_alerts: bool
    announcements: bool
    legal_updates: bool
    platform_updates: bool
    email_enabled: bool
    verified_email: str | None = None
    email_verified: bool = False
    smtp_configured: bool = False
    updated_at: datetime


class NotificationPreferencesUpdateRequest(BaseModel):
    grievance_updates: bool = True
    scheme_alerts: bool = True
    announcements: bool = True
    legal_updates: bool = True
    platform_updates: bool = True
    email_enabled: bool = False
    verified_email: str | None = Field(default=None, max_length=255)


def _validate_safe_url(url: str | None) -> str | None:
    if url is None or not url.strip():
        return None
    cleaned = url.strip()
    if not (cleaned.startswith("https://") or cleaned.startswith("http://")):
        raise ValueError("Official source URL must begin with http:// or https://")
    return cleaned


class AnnouncementCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=255)
    description: str = Field(..., min_length=10, max_length=4000)
    category: str = Field(default="Cooperative Governance", max_length=80)
    priority: str = Field(default="Normal", max_length=20)
    target_audience: str = Field(default="All users", max_length=80)
    target_state: str | None = Field(default=None, max_length=100)
    target_district: str | None = Field(default=None, max_length=100)
    language: str = Field(default="en", max_length=20)
    official_source_url: str | None = Field(default=None, max_length=500)
    scheduled_for: datetime | None = None

    @field_validator("official_source_url")
    @classmethod
    def check_url(cls, val: str | None) -> str | None:
        return _validate_safe_url(val)


class AnnouncementUpdateRequest(BaseModel):
    title: str | None = Field(default=None, min_length=3, max_length=255)
    description: str | None = Field(default=None, min_length=10, max_length=4000)
    category: str | None = Field(default=None, max_length=80)
    priority: str | None = Field(default=None, max_length=20)
    target_audience: str | None = Field(default=None, max_length=80)
    target_state: str | None = Field(default=None, max_length=100)
    target_district: str | None = Field(default=None, max_length=100)
    language: str | None = Field(default=None, max_length=20)
    official_source_url: str | None = Field(default=None, max_length=500)
    scheduled_for: datetime | None = None

    @field_validator("official_source_url")
    @classmethod
    def check_url(cls, val: str | None) -> str | None:
        return _validate_safe_url(val)


class AnnouncementOut(BaseModel):
    id: int
    title: str
    description: str
    category: str
    priority: str
    target_audience: str
    target_state: str | None = None
    target_district: str | None = None
    language: str
    official_source_url: str | None = None
    publication_status: str
    scheduled_for: datetime | None = None
    published_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


class AnnouncementListResponse(BaseModel):
    items: list[AnnouncementOut]
    total: int
    page: int
    page_size: int
