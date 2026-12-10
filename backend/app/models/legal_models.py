"""SQLAlchemy ORM models and Pydantic schemas for Cooperative Legal Assistance."""

from pydantic import BaseModel, Field
from sqlalchemy import JSON, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base
from app.models.base import TimestampMixin
from app.models.chat_models import ChatSource
from app.models.scheme_models import OfficialSourceOut


class JurisdictionRecord(Base, TimestampMixin):
    """Supported central and state cooperative legal jurisdictions."""

    __tablename__ = "legal_jurisdictions"

    jurisdiction_id: Mapped[str] = mapped_column(String(60), primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    level: Mapped[str] = mapped_column(String(30), nullable=False)  # "Central" | "State"
    primary_legislation: Mapped[str] = mapped_column(String(255), nullable=False)
    competent_authority: Mapped[str] = mapped_column(String(255), nullable=False)
    model_bye_laws_note: Mapped[str] = mapped_column(Text, nullable=False)
    registration_notes: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    official_portal: Mapped[str] = mapped_column(String(500), nullable=False)
    last_verified_date: Mapped[str] = mapped_column(String(50), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), nullable=False, default="verified")


class LegalTopicRecord(Base, TimestampMixin):
    """Structured cooperative legal categories and governance explanations."""

    __tablename__ = "legal_topics"

    topic_id: Mapped[str] = mapped_column(String(80), primary_key=True, index=True)
    category_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    short_description: Mapped[str] = mapped_column(Text, nullable=False)
    overview: Mapped[str] = mapped_column(Text, nullable=False)
    central_vs_state_distinction: Mapped[str] = mapped_column(Text, nullable=False)
    model_vs_society_byelaws_note: Mapped[str] = mapped_column(Text, nullable=False)
    key_provisions: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    last_verified_date: Mapped[str] = mapped_column(String(50), nullable=False)
    verification_status: Mapped[str] = mapped_column(String(40), nullable=False, default="verified")


# --- Pydantic Schemas ---

class JurisdictionOut(BaseModel):
    jurisdiction_id: str
    name: str
    level: str
    primary_legislation: str
    competent_authority: str
    model_bye_laws_note: str
    official_portal: str
    last_verified_date: str
    verification_status: str


class LegalCategoryOut(BaseModel):
    topic_id: str
    category_number: int
    title: str
    short_description: str
    verification_status: str
    last_verified_date: str


class LegalTopicDetailOut(LegalCategoryOut):
    overview: str
    central_vs_state_distinction: str
    model_vs_society_byelaws_note: str
    key_provisions: list[str]
    official_sources: list[OfficialSourceOut] = Field(default_factory=list)
    rag_excerpts: list[dict] = Field(default_factory=list)


class LegalAskRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    jurisdiction_id: str = Field(default="central-mscs", max_length=60)
    topic_id: str | None = Field(default=None, max_length=80)
    language: str = Field(default="auto", max_length=50)


class LegalAskResponse(BaseModel):
    success: bool = True
    reply: str
    jurisdiction: JurisdictionOut
    detected_language: str
    response_language: str
    sources: list[ChatSource] = Field(default_factory=list)
    official_sources: list[OfficialSourceOut] = Field(default_factory=list)
    rag_used: bool = False


class RegistrationStepOut(BaseModel):
    step_number: int
    title: str
    general_guidance: str
    jurisdiction_specific_guidance: str


class RegistrationGuideRequest(BaseModel):
    jurisdiction_id: str = Field(..., min_length=1, max_length=60)
    society_type: str = Field(default="Agricultural / PACS", max_length=120)
    language: str = Field(default="en", max_length=50)


class RegistrationGuideResponse(BaseModel):
    jurisdiction: JurisdictionOut
    society_type: str
    response_language: str
    legal_framework_note: str
    steps: list[RegistrationStepOut]
    rag_sources: list[ChatSource] = Field(default_factory=list)
    official_sources: list[OfficialSourceOut] = Field(default_factory=list)
    rag_grounded: bool = False
