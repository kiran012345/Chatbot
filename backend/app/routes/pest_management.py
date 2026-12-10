"""Pest Management (IPM-first) API routes."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.agriculture_models import (
    AgriculturalKnowledgeItemOut,
    AgriculturalKnowledgeListResponse,
)
from app.services.agriculture_knowledge_service import (
    AgricultureServiceError,
    agriculture_knowledge_service,
)

router = APIRouter(prefix="/api/agriculture", tags=["Pest Management"])


@router.get("/pests", response_model=AgriculturalKnowledgeListResponse, summary="Search Integrated Pest Management (IPM) guidance")
def list_pest_guidance(
    q: str | None = Query(default=None, max_length=150),
    crop_name: str | None = Query(default=None, max_length=100),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> AgriculturalKnowledgeListResponse:
    return agriculture_knowledge_service.list_knowledge(
        db=db,
        category="pest_management",
        q=q,
        crop_name=crop_name,
        page=page,
        page_size=page_size,
    )


@router.get("/pests/{pest_id}", response_model=AgriculturalKnowledgeItemOut, summary="Get detailed pest IPM record")
def get_pest_detail(
    pest_id: int,
    db: Session = Depends(get_db),
) -> AgriculturalKnowledgeItemOut:
    try:
        return agriculture_knowledge_service.get_knowledge_item(
            db, pest_id, category="pest_management"
        )
    except AgricultureServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
