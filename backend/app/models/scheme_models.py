"""SQLAlchemy ORM models and Pydantic schemas for Government Schemes & Official Sources."""

from pydantic import BaseModel, Field
from sqlalchemy import Boolean, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base
from app.models.base import TimestampMixin


class OfficialSourceRecord(Base, TimestampMixin):
    """Registry of official government and legal sources stored in SQLite."""

    __tablename__ = "official_sources"

    source_id: Mapped[str] = mapped_column(String(80), primary_key=True, index=True)
    entity_type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)  # "scheme" | "legal"
    entity_id: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    document_name: Mapped[str] = mapped_column(String(255), nullable=False)
    issuing_authority: Mapped[str] = mapped_column(String(255), nullable=False)
    official_url: Mapped[str] = mapped_column(String(500), nullable=False)
    publication_date: Mapped[str | None] = mapped_column(String(50), nullable=True)
    effective_date: Mapped[str | None] = mapped_column(String(50), nullable=True)
    last_verified_date: Mapped[str] = mapped_column(String(50), nullable=False)
    applicable_jurisdiction: Mapped[str] = mapped_column(String(120), nullable=False)
    document_version: Mapped[str] = mapped_column(String(80), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), nullable=False, default="verified")
    is_outdated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    rag_document_id: Mapped[str | None] = mapped_column(String(64), nullable=True)


class SchemeRecord(Base, TimestampMixin):
    """Verified government scheme metadata stored in SQLite."""

    __tablename__ = "government_schemes"

    scheme_id: Mapped[str] = mapped_column(String(80), primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    short_name: Mapped[str] = mapped_column(String(80), nullable=False)
    category: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    level: Mapped[str] = mapped_column(String(30), nullable=False)  # "Central" | "State"
    state_applicability: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    department: Mapped[str] = mapped_column(String(255), nullable=False)
    status: Mapped[str] = mapped_column(String(60), nullable=False, default="Active")
    short_description: Mapped[str] = mapped_column(Text, nullable=False)
    about: Mapped[str] = mapped_column(Text, nullable=False)
    objectives: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    eligibility_criteria: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    benefits: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    required_documents: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    application_procedure: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    official_portal_url: Mapped[str] = mapped_column(String(500), nullable=False)
    faqs: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    applicable_beneficiaries: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    disambiguation_note: Mapped[str | None] = mapped_column(Text, nullable=True)
    last_verified_date: Mapped[str] = mapped_column(String(50), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), nullable=False, default="verified")


# --- Pydantic Schemas ---

class OfficialSourceOut(BaseModel):
    source_id: str
    entity_type: str
    entity_id: str
    document_name: str
    issuing_authority: str
    official_url: str
    publication_date: str | None = None
    effective_date: str | None = None
    last_verified_date: str
    applicable_jurisdiction: str
    document_version: str
    verification_status: str
    is_outdated: bool = False
    rag_document_id: str | None = None


class SchemeFAQ(BaseModel):
    question: str
    answer: str


class SchemeSummaryOut(BaseModel):
    scheme_id: str
    name: str
    short_name: str
    category: str
    level: str
    state_applicability: list[str]
    department: str
    status: str
    short_description: str
    applicable_beneficiaries: list[str]
    official_portal_url: str
    disambiguation_note: str | None = None
    last_verified_date: str
    verification_status: str


class SchemeDetailOut(SchemeSummaryOut):
    about: str
    objectives: list[str]
    eligibility_criteria: list[str]
    benefits: list[str]
    required_documents: list[str]
    application_procedure: list[str]
    faqs: list[SchemeFAQ]
    official_sources: list[OfficialSourceOut] = Field(default_factory=list)
    rag_excerpts: list[dict] = Field(default_factory=list)
    disclaimer: str = (
        "Scheme information is provided for guidance. Final eligibility and benefit "
        "approval are determined by the relevant government authority."
    )


class SchemeCategoryOut(BaseModel):
    name: str
    count: int


class SchemeListResponse(BaseModel):
    schemes: list[SchemeSummaryOut]
    total: int


class EligibilityRequest(BaseModel):
    scheme_id: str = Field(..., min_length=1, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    applicant_type: str = Field(..., min_length=2, max_length=80)
    agricultural_activity: str = Field(..., min_length=2, max_length=120)
    land_or_project_category: str | None = Field(default=None, max_length=120)
    assistance_goal: str | None = Field(default=None, max_length=120)
    language: str = Field(default="en", max_length=50)


class EligibilityCriterionResult(BaseModel):
    criterion: str
    status: str  # "satisfied" | "needs_verification" | "not_met"
    explanation: str


class EligibilityResponse(BaseModel):
    scheme_id: str
    scheme_name: str
    preliminary_status: str
    summary: str
    criteria_breakdown: list[EligibilityCriterionResult]
    disclaimer: str = (
        "Scheme information is provided for guidance. Final eligibility and benefit "
        "approval are determined by the relevant government authority."
    )
    official_sources: list[OfficialSourceOut] = Field(default_factory=list)
    rag_sources: list[dict] = Field(default_factory=list)
    response_language: str = "en"


class SchemeExplainRequest(BaseModel):
    language: str = Field(default="en", max_length=50)
