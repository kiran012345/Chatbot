"""Crop Advisory API routes."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.agriculture_models import (
    FARMING_SEASONS,
    SOIL_TYPES,
    SUPPORTED_AGRICULTURE_CROPS,
    CropAdvisoryOut,
    CropAdvisoryRequest,
)
from app.services.crop_advisory_service import crop_advisory_service

router = APIRouter(prefix="/api/agriculture", tags=["Crop Advisory"])


@router.get("/crops", summary="List supported crops, seasons, and soil types")
def list_supported_crops() -> dict:
    return {
        "crops": list(SUPPORTED_AGRICULTURE_CROPS),
        "seasons": list(FARMING_SEASONS),
        "soil_types": list(SOIL_TYPES),
    }


@router.post("/crop-advisory", response_model=CropAdvisoryOut, summary="Generate tailored crop advisory guidance")
def create_crop_advisory(
    payload: CropAdvisoryRequest,
    db: Session = Depends(get_db),
) -> CropAdvisoryOut:
    """Combine curated crop references, location/soil context, RAG citations, and optional Gemini notes."""
    return crop_advisory_service.generate_advisory(db, payload)


@router.get("/crop-advisory", summary="Browse curated crop cultivation advisories")
def list_crop_advisories(
    crop_name: str | None = Query(default=None, max_length=100),
    season: str | None = Query(default=None, max_length=60),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> dict:
    items, total = crop_advisory_service.list_advisories(
        db, crop_name=crop_name, season=season, page=page, page_size=page_size
    )
    return {
        "items": items,
        "total": total,
        "page": page,
        "page_size": page_size,
    }
