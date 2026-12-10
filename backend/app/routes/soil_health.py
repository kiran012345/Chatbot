"""Soil Health and Balanced Fertilizer Education API routes."""

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.agriculture_models import (
    SoilHealthAnalyzeRequest,
    SoilHealthAnalyzeResponse,
)
from app.services.agriculture_knowledge_service import agriculture_knowledge_service

router = APIRouter(prefix="/api/agriculture", tags=["Soil Health"])


@router.get("/soil-health/guidance", summary="Get educational soil health and composting reference")
def get_soil_health_guidance() -> dict:
    return agriculture_knowledge_service.get_soil_guidance()


@router.post("/soil-health/analyze", response_model=SoilHealthAnalyzeResponse, summary="Interpret Soil Health Card parameters educationally")
def analyze_soil_health(
    payload: SoilHealthAnalyzeRequest,
    db: Session = Depends(get_db),
) -> SoilHealthAnalyzeResponse:
    """Provide safe educational interpretation of Soil Health Card values without inventing blanket chemical dosages."""
    return agriculture_knowledge_service.analyze_soil_health(db, payload)
