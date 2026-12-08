"""SQLAlchemy ORM models and Pydantic schemas for Cooperative Society Directory & Management."""

from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel, Field
from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from app.models.base import TimestampMixin

COOPERATIVE_CATEGORIES: tuple[str, ...] = (
    "Primary Agricultural Credit Societies (PACS)",
    "Dairy Cooperatives",
    "Agricultural Marketing Cooperatives",
    "Housing Cooperatives",
    "Consumer Cooperatives",
    "Fisheries Cooperatives",
    "Farmer Producer Organizations",
    "Multipurpose Cooperative Societies",
    "Other Cooperative Societies",
)

VERIFICATION_STATUSES: tuple[str, ...] = (
    "Unverified",
    "Pending Verification",
    "Verified",
    "Rejected",
)

REGISTRATION_STATUSES: tuple[str, ...] = (
    "Unverified / Demo",
    "Active",
    "Provisionally Registered",
    "Under Liquidation",
    "Inactive",
)

STANDARD_COOPERATIVE_SERVICES: tuple[str, ...] = (
    "Agricultural credit",
    "Savings and financial services",
    "Fertilizer and seed distribution",
    "Dairy collection",
    "Agricultural marketing",
    "Storage and warehousing",
    "Insurance assistance",
    "Member education and training",
)


class CooperativeSocietyRecord(TimestampMixin, Base):
    """Registered or directory-listed cooperative society entry."""

    __tablename__ = "cooperative_societies"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    society_name: Mapped[str] = mapped_column(String(220), nullable=False, index=True)
    society_type: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    registration_number: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    registration_date: Mapped[str | None] = mapped_column(String(40), nullable=True)
    registration_status: Mapped[str] = mapped_column(
        String(60), nullable=False, default="Unverified / Demo"
    )
    state: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    district: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    location: Mapped[str | None] = mapped_column(String(160), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    phone: Mapped[str | None] = mapped_column(String(40), nullable=True)
    email: Mapped[str | None] = mapped_column(String(160), nullable=True)
    website: Mapped[str | None] = mapped_column(String(255), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    descriptions_i18n: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    membership_info: Mapped[dict | None] = mapped_column(JSON, nullable=True)
    official_source: Mapped[str | None] = mapped_column(String(255), nullable=True)
    last_verified_date: Mapped[str | None] = mapped_column(String(40), nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(40), nullable=False, default="Unverified", index=True
    )
    verified_by: Mapped[str | None] = mapped_column(String(120), nullable=True)
    verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_archived: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False, index=True)
    is_demo_record: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    services: Mapped[list["CooperativeServiceRecord"]] = relationship(
        back_populates="society",
        cascade="all, delete-orphan",
        order_by="CooperativeServiceRecord.id.asc()",
    )
    documents: Mapped[list["CooperativeDocumentRecord"]] = relationship(
        back_populates="society",
        cascade="all, delete-orphan",
        order_by="CooperativeDocumentRecord.uploaded_at.desc()",
    )
    audit_logs: Mapped[list["CooperativeAuditLogRecord"]] = relationship(
        back_populates="society",
        cascade="all, delete-orphan",
        order_by="CooperativeAuditLogRecord.created_at.desc(), CooperativeAuditLogRecord.id.desc()",
    )


class CooperativeServiceRecord(Base):
    """Services offered by a cooperative society."""

    __tablename__ = "cooperative_services"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    society_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("cooperative_societies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    service_name: Mapped[str] = mapped_column(String(140), nullable=False, index=True)
    service_description: Mapped[str] = mapped_column(Text, nullable=False, default="")

    society: Mapped["CooperativeSocietyRecord"] = relationship(back_populates="services")


class CooperativeDocumentRecord(Base):
    """Supporting public/admin PDF or image documents tied to a society."""

    __tablename__ = "cooperative_documents"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    society_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("cooperative_societies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    document_name: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    file_type: Mapped[str] = mapped_column(String(100), nullable=False)
    is_public: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    society: Mapped["CooperativeSocietyRecord"] = relationship(back_populates="documents")


class CooperativeAuditLogRecord(Base):
    """Immutable audit log recording administrative directory changes."""

    __tablename__ = "cooperative_audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    society_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("cooperative_societies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    action: Mapped[str] = mapped_column(String(80), nullable=False)
    changed_by: Mapped[str] = mapped_column(String(120), nullable=False)
    change_summary: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    society: Mapped["CooperativeSocietyRecord"] = relationship(back_populates="audit_logs")


# --- Pydantic API Schemas ---


class CooperativeServiceItemOut(BaseModel):
    id: int
    society_id: int
    service_name: str
    service_description: str = ""


class CooperativeServiceInput(BaseModel):
    service_name: str = Field(..., min_length=2, max_length=140)
    service_description: str = Field(default="", max_length=500)


class CooperativeDocumentOut(BaseModel):
    id: int
    society_id: int
    document_name: str
    file_type: str
    is_public: bool
    uploaded_at: datetime


class CooperativeAuditLogOut(BaseModel):
    id: int
    society_id: int
    action: str
    changed_by: str
    change_summary: str
    created_at: datetime


class CooperativeSummaryOut(BaseModel):
    id: int
    society_name: str
    society_type: str
    registration_number: str | None = None
    registration_date: str | None = None
    registration_status: str
    state: str
    district: str
    location: str | None = None
    address: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    phone: str | None = None
    email: str | None = None
    website: str | None = None
    description: str
    descriptions_i18n: dict | None = None
    official_source: str | None = None
    last_verified_date: str | None = None
    verification_status: str
    verified_by: str | None = None
    verified_at: datetime | None = None
    is_archived: bool = False
    is_demo_record: bool = False
    services: list[CooperativeServiceItemOut] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime


class CooperativeDetailOut(CooperativeSummaryOut):
    membership_info: dict = Field(default_factory=dict)
    documents: list[CooperativeDocumentOut] = Field(default_factory=list)
    related_legal_topics: list[dict] = Field(default_factory=list)
    related_schemes: list[dict] = Field(default_factory=list)
    rag_excerpts: list[dict] = Field(default_factory=list)


class CooperativeListResponse(BaseModel):
    societies: list[CooperativeSummaryOut]
    total: int
    page: int
    page_size: int


class CooperativeCategoryCountOut(BaseModel):
    name: str
    count: int


class CooperativeLocationsResponse(BaseModel):
    states: list[str]
    districts_by_state: dict[str, list[str]]
    available_services: list[str]


class CooperativeCreateRequest(BaseModel):
    society_name: str = Field(..., min_length=3, max_length=220)
    society_type: str = Field(..., min_length=3, max_length=120)
    registration_number: str | None = Field(default=None, max_length=100)
    registration_date: str | None = Field(default=None, max_length=40)
    registration_status: str = Field(default="Unverified / Demo", max_length=60)
    state: str = Field(..., min_length=2, max_length=100)
    district: str = Field(..., min_length=2, max_length=100)
    location: str | None = Field(default=None, max_length=160)
    address: str | None = Field(default=None, max_length=1000)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    phone: str | None = Field(default=None, max_length=40)
    email: str | None = Field(default=None, max_length=160)
    website: str | None = Field(default=None, max_length=255)
    description: str = Field(default="", max_length=4000)
    descriptions_i18n: dict | None = None
    membership_info: dict | None = None
    official_source: str | None = Field(default=None, max_length=255)
    last_verified_date: str | None = Field(default=None, max_length=40)
    is_demo_record: bool = False
    services: list[CooperativeServiceInput] = Field(default_factory=list)


class CooperativeUpdateRequest(BaseModel):
    society_name: str | None = Field(default=None, min_length=3, max_length=220)
    society_type: str | None = Field(default=None, min_length=3, max_length=120)
    registration_number: str | None = Field(default=None, max_length=100)
    registration_date: str | None = Field(default=None, max_length=40)
    registration_status: str | None = Field(default=None, max_length=60)
    state: str | None = Field(default=None, min_length=2, max_length=100)
    district: str | None = Field(default=None, min_length=2, max_length=100)
    location: str | None = Field(default=None, max_length=160)
    address: str | None = Field(default=None, max_length=1000)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    phone: str | None = Field(default=None, max_length=40)
    email: str | None = Field(default=None, max_length=160)
    website: str | None = Field(default=None, max_length=255)
    description: str | None = Field(default=None, max_length=4000)
    descriptions_i18n: dict | None = None
    membership_info: dict | None = None
    official_source: str | None = Field(default=None, max_length=255)
    last_verified_date: str | None = Field(default=None, max_length=40)
    is_archived: bool | None = None


class CooperativeVerificationUpdateRequest(BaseModel):
    verification_status: Literal[
        "Unverified", "Pending Verification", "Verified", "Rejected"
    ]
    registration_status: str | None = Field(default=None, max_length=60)
    official_source: str | None = Field(default=None, max_length=255)
    last_verified_date: str | None = Field(default=None, max_length=40)
    note: str = Field(default="", max_length=500)


class CooperativeServicesBulkRequest(BaseModel):
    replace: bool = False
    services: list[CooperativeServiceInput] = Field(..., min_length=1)


class MembershipGuideSection(BaseModel):
    title: str
    content: str
    points: list[str] = Field(default_factory=list)


class MembershipGuideResponse(BaseModel):
    jurisdiction_name: str
    jurisdiction_id: str
    society_type: str
    response_language: str
    guidance_disclaimer: str
    sections: list[MembershipGuideSection]
    official_sources: list[dict] = Field(default_factory=list)
    rag_excerpts: list[dict] = Field(default_factory=list)
    rag_grounded: bool = False


class MembershipAskRequest(BaseModel):
    question: str = Field(..., min_length=3, max_length=2000)
    jurisdiction_id: str = Field(default="central-mscs", max_length=60)
    society_type: str = Field(
        default="Primary Agricultural Credit Societies (PACS)", max_length=120
    )
    language: str = Field(default="auto", max_length=50)
