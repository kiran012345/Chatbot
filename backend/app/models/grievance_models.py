"""SQLAlchemy ORM tables and Pydantic schemas for the Grievance Management System."""

from datetime import datetime, timezone
from pydantic import BaseModel, Field
from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from app.models.base import TimestampMixin

GRIEVANCE_CATEGORIES: tuple[str, ...] = (
    "Cooperative Society Management",
    "Membership Issues",
    "Financial Irregularities",
    "Loan and Credit Issues",
    "Election and Governance Issues",
    "Government Scheme Issues",
    "Crop Insurance Issues",
    "Corruption or Mismanagement",
    "Other",
)

GRIEVANCE_STATUSES: tuple[str, ...] = (
    "Submitted",
    "Under Review",
    "Assigned",
    "In Progress",
    "Resolved",
    "Rejected",
    "Closed",
)


class GrievanceRecord(Base, TimestampMixin):
    """Primary SQLite table for registered citizen/member grievances."""

    __tablename__ = "grievances"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    tracking_id: Mapped[str] = mapped_column(String(32), unique=True, nullable=False, index=True)
    owner_id: Mapped[str] = mapped_column(String(80), nullable=False, index=True)

    subject: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    society_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    state: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    district: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    village: Mapped[str | None] = mapped_column(String(120), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(20), nullable=False, default="en")

    # AI-assisted advisory fields (non-authoritative)
    ai_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_suggested_category: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ai_suggested_department: Mapped[str | None] = mapped_column(String(160), nullable=True)
    ai_relevant_topic: Mapped[str | None] = mapped_column(String(200), nullable=True)
    ai_confidence: Mapped[str | None] = mapped_column(String(40), nullable=True)
    ai_missing_info: Mapped[list | None] = mapped_column(JSON, nullable=True)
    ai_translated_summary: Mapped[str | None] = mapped_column(Text, nullable=True)

    assigned_department: Mapped[str | None] = mapped_column(String(160), nullable=True)
    assigned_officer: Mapped[str | None] = mapped_column(String(160), nullable=True)
    current_status: Mapped[str] = mapped_column(String(40), nullable=False, default="Submitted", index=True)
    resolution_remarks: Mapped[str | None] = mapped_column(Text, nullable=True)

    attachments: Mapped[list["GrievanceAttachmentRecord"]] = relationship(
        back_populates="grievance",
        cascade="all, delete-orphan",
        order_by="GrievanceAttachmentRecord.uploaded_at.asc()",
    )
    history: Mapped[list["GrievanceHistoryRecord"]] = relationship(
        back_populates="grievance",
        cascade="all, delete-orphan",
        order_by="GrievanceHistoryRecord.created_at.asc(), GrievanceHistoryRecord.id.asc()",
    )


class GrievanceAttachmentRecord(Base):
    """Uploaded supporting PDF or image attachments tied to a grievance."""

    __tablename__ = "grievance_attachments"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    grievance_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("grievances.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    file_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    grievance: Mapped["GrievanceRecord"] = relationship(back_populates="attachments")


class GrievanceHistoryRecord(Base):
    """Immutable audit timeline of status transitions and remarks."""

    __tablename__ = "grievance_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    grievance_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("grievances.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    previous_status: Mapped[str | None] = mapped_column(String(40), nullable=True)
    new_status: Mapped[str] = mapped_column(String(40), nullable=False)
    remarks: Mapped[str] = mapped_column(Text, nullable=False)
    updated_by: Mapped[str] = mapped_column(String(120), nullable=False)
    visibility: Mapped[str] = mapped_column(String(20), nullable=False, default="public")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    grievance: Mapped["GrievanceRecord"] = relationship(back_populates="history")


# --- Pydantic Schemas ---

class GrievanceAttachmentOut(BaseModel):
    id: int
    grievance_id: int
    original_filename: str
    file_type: str
    file_size: int
    uploaded_at: datetime


class GrievanceHistoryOut(BaseModel):
    id: int
    grievance_id: int
    previous_status: str | None = None
    new_status: str
    remarks: str
    updated_by: str
    visibility: str
    created_at: datetime


class GrievanceAIClassificationOut(BaseModel):
    available: bool
    suggested_category: str | None = None
    short_summary: str | None = None
    translated_summary: str | None = None
    suggested_department: str | None = None
    relevant_topic: str | None = None
    confidence: str | None = None
    missing_information: list[str] = Field(default_factory=list)
    rag_sources: list[dict] = Field(default_factory=list)
    advisory_note: str = (
        "AI classification is only a suggestion and does not constitute an official legal or administrative decision."
    )


class GrievanceAIClassifyRequest(BaseModel):
    subject: str = Field(..., min_length=3, max_length=200)
    description: str = Field(..., min_length=10, max_length=4000)
    category: str | None = Field(default=None, max_length=100)
    state: str = Field(default="All India", max_length=100)
    preferred_language: str = Field(default="en", max_length=20)


class GrievanceCreateRequest(BaseModel):
    subject: str = Field(..., min_length=3, max_length=200)
    category: str = Field(..., min_length=2, max_length=100)
    society_name: str | None = Field(default=None, max_length=200)
    state: str = Field(..., min_length=2, max_length=100)
    district: str = Field(..., min_length=2, max_length=100)
    village: str | None = Field(default=None, max_length=120)
    description: str = Field(..., min_length=15, max_length=4000)
    preferred_language: str = Field(default="en", max_length=20)


class GrievanceSummaryOut(BaseModel):
    id: int
    tracking_id: str
    subject: str
    category: str
    society_name: str | None = None
    state: str
    district: str
    village: str | None = None
    preferred_language: str
    assigned_department: str | None = None
    assigned_officer: str | None = None
    current_status: str
    resolution_remarks: str | None = None
    created_at: datetime
    updated_at: datetime


class GrievanceDetailOut(GrievanceSummaryOut):
    description: str
    ai_summary: str | None = None
    ai_suggested_category: str | None = None
    ai_suggested_department: str | None = None
    ai_relevant_topic: str | None = None
    ai_confidence: str | None = None
    ai_missing_info: list[str] = Field(default_factory=list)
    ai_translated_summary: str | None = None
    attachments: list[GrievanceAttachmentOut] = Field(default_factory=list)
    history: list[GrievanceHistoryOut] = Field(default_factory=list)


class GrievanceTrackingOut(BaseModel):
    id: int
    tracking_id: str
    subject: str
    category: str
    state: str
    district: str
    preferred_language: str
    current_status: str
    assigned_department: str | None = None
    assigned_officer: str | None = None
    resolution_remarks: str | None = None
    created_at: datetime
    updated_at: datetime
    latest_update: GrievanceHistoryOut | None = None
    history: list[GrievanceHistoryOut] = Field(default_factory=list)
    attachments: list[GrievanceAttachmentOut] = Field(default_factory=list)
    can_view_attachments: bool = False


class GrievanceStatsOut(BaseModel):
    total: int
    submitted: int
    under_review: int
    assigned: int
    in_progress: int
    resolved: int
    rejected: int
    closed: int


class GrievanceListResponse(BaseModel):
    items: list[GrievanceSummaryOut]
    total: int
    page: int
    page_size: int
    stats: GrievanceStatsOut


class AdminStatusUpdateRequest(BaseModel):
    new_status: str = Field(..., min_length=2, max_length=40)
    remarks: str = Field(..., min_length=3, max_length=2000)
    resolution_remarks: str | None = Field(default=None, max_length=2000)
    visibility: str = Field(default="public", pattern="^(public|internal)$")


class AdminAssignRequest(BaseModel):
    assigned_department: str = Field(..., min_length=2, max_length=160)
    assigned_officer: str | None = Field(default=None, max_length=160)
    remarks: str | None = Field(default=None, max_length=1000)


class AdminRemarkRequest(BaseModel):
    remarks: str = Field(..., min_length=2, max_length=2000)
    visibility: str = Field(default="public", pattern="^(public|internal)$")
