"""SQLAlchemy ORM models and Pydantic schemas for Agricultural Assistance & Crop Advisory."""

from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel, Field
from sqlalchemy import Boolean, DateTime, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.database.connection import Base

SUPPORTED_AGRICULTURE_CROPS: tuple[str, ...] = (
    "Rice",
    "Wheat",
    "Cotton",
    "Maize",
    "Groundnut",
    "Chilli",
    "Tomato",
    "Sugarcane",
)

FARMING_SEASONS: tuple[str, ...] = ("Kharif", "Rabi", "Zaid", "Perennial / Year-Round")

SOIL_TYPES: tuple[str, ...] = (
    "Alluvial",
    "Black Cotton (Regur)",
    "Red Loamy",
    "Laterite",
    "Sandy Loam",
    "Clay Loam",
    "Unknown / Not Tested",
)


class AgriculturalQueryRecord(Base):
    """Per-user agricultural chatbot inquiry log (isolated strictly by user_id)."""

    __tablename__ = "agricultural_queries"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    crop_name: Mapped[str | None] = mapped_column(String(100), nullable=True, index=True)
    location_state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    location_district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    query: Mapped[str] = mapped_column(Text, nullable=False)
    response_summary: Mapped[str] = mapped_column(Text, nullable=False)
    language: Mapped[str] = mapped_column(String(20), nullable=False, default="en")
    rag_used: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
        index=True,
    )


class CropAdvisoryRecord(Base):
    """Curated general crop cultivation advisory reference records."""

    __tablename__ = "crop_advisories"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    crop_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    season: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    soil_type: Mapped[str] = mapped_column(String(100), nullable=False)
    location_state: Mapped[str | None] = mapped_column(String(100), nullable=True)
    location_district: Mapped[str | None] = mapped_column(String(100), nullable=True)
    advisory_title: Mapped[str] = mapped_column(String(220), nullable=False)
    advisory_content: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    source_id: Mapped[str | None] = mapped_column(String(255), nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(40), nullable=False, default="Verified Reference"
    )
    last_verified_at: Mapped[str] = mapped_column(String(40), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class AgriculturalKnowledgeRecord(Base):
    """Verified educational entries for Crop Diseases, IPM Pests, and Soil Health."""

    __tablename__ = "agricultural_knowledge"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    topic: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    crop_name: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(60), nullable=False, index=True)
    content: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    source_url: Mapped[str] = mapped_column(String(400), nullable=False)
    source_authority: Mapped[str] = mapped_column(String(200), nullable=False)
    verification_status: Mapped[str] = mapped_column(
        String(40), nullable=False, default="Verified Reference"
    )
    last_verified_at: Mapped[str] = mapped_column(String(40), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --- Pydantic Request & Response Schemas ---


class AgriCitation(BaseModel):
    document_id: str | None = None
    document_name: str
    page: int | None = None
    url: str | None = None
    authority: str | None = None
    similarity: float | None = None


class AgricultureChatRequest(BaseModel):
    message: str = Field(..., min_length=2, max_length=2000)
    language: str = Field(default="auto", max_length=50)
    crop_name: str | None = Field(default=None, max_length=100)
    state: str | None = Field(default=None, max_length=100)
    district: str | None = Field(default=None, max_length=100)
    conversation_language: str | None = Field(default=None, max_length=50)


class AgricultureChatResponse(BaseModel):
    success: bool = True
    reply: str
    detected_language: str
    response_language: str
    rag_used: bool = False
    ai_generated_label: str = (
        "AI-Generated Agricultural Guidance — Verify with your nearest Krishi Vigyan Kendra (KVK) or Agricultural Officer."
    )
    sources: list[AgriCitation] = Field(default_factory=list)
    relevant_schemes: list[dict] = Field(default_factory=list)


class AgricultureHistoryItem(BaseModel):
    id: int
    crop_name: str | None = None
    location_state: str | None = None
    location_district: str | None = None
    query: str
    response_summary: str
    language: str
    rag_used: bool
    created_at: datetime


class AgricultureHistoryResponse(BaseModel):
    items: list[AgricultureHistoryItem]
    total: int
    page: int
    page_size: int


class CropAdvisoryRequest(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=100)
    state: str = Field(default="", max_length=100)
    district: str = Field(default="", max_length=100)
    soil_type: str = Field(default="Unknown / Not Tested", max_length=100)
    irrigation_availability: str = Field(default="Moderate / Seasonal", max_length=80)
    season: str = Field(default="Kharif", max_length=60)
    concern: str = Field(default="", max_length=500)
    language: str = Field(default="en", max_length=50)


class CropAdvisoryOut(BaseModel):
    id: int
    crop_name: str
    season: str
    soil_type: str
    location_state: str | None = None
    location_district: str | None = None
    advisory_title: str
    advisory_content: dict
    source_id: str | None = None
    verification_status: str
    last_verified_at: str
    is_general_guidance: bool = True
    guidance_disclaimer: str = (
        "General educational cultivation guidance. Soil, rainfall, and cultivar needs vary by district; confirm local practices with KVK/State Agriculture Department."
    )
    rag_citations: list[AgriCitation] = Field(default_factory=list)
    ai_tailored_note: str | None = None


class AgriculturalKnowledgeItemOut(BaseModel):
    id: int
    topic: str
    crop_name: str
    category: str
    content: dict
    source_url: str
    source_authority: str
    verification_status: str
    last_verified_at: str


class AgriculturalKnowledgeListResponse(BaseModel):
    items: list[AgriculturalKnowledgeItemOut]
    total: int
    page: int
    page_size: int


class SoilHealthAnalyzeRequest(BaseModel):
    ph: float | None = Field(default=None, ge=0.0, le=14.0)
    nitrogen_status: Literal["Low", "Medium", "High", "Unknown"] = "Unknown"
    phosphorus_status: Literal["Low", "Medium", "High", "Unknown"] = "Unknown"
    potassium_status: Literal["Low", "Medium", "High", "Unknown"] = "Unknown"
    organic_carbon_status: Literal["Low", "Medium", "High", "Unknown"] = "Unknown"
    soil_type: str = Field(default="Unknown / Not Tested", max_length=100)
    crop_name: str | None = Field(default=None, max_length=100)
    language: str = Field(default="en", max_length=50)


class SoilHealthAnalyzeResponse(BaseModel):
    ph_interpretation: str
    nutrient_observations: list[str]
    educational_recommendations: list[str]
    exact_dosage_disclaimer: str = (
        "Educational soil interpretation only. Exact fertilizer quantities depend on soil laboratory analysis, crop variety, and district recommendations from Soil Health Card / KVK."
    )
    official_resources: list[dict]
    rag_citations: list[AgriCitation] = Field(default_factory=list)


class WeatherAdvisoryResponse(BaseModel):
    available: bool = False
    provider: str | None = None
    location_label: str | None = None
    last_updated: str | None = None
    current_weather: dict | None = None
    forecast: list[dict] | None = None
    message: str
    seasonal_precautions: list[dict]
