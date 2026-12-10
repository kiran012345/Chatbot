"""Cooperative Legal Assistance API routes: categories, jurisdictions, registration guide, and RAG Q&A."""

import time
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.analytics_repository import analytics_repository
from app.database.connection import get_db
from app.models.legal_models import (
    JurisdictionOut,
    LegalAskRequest,
    LegalAskResponse,
    LegalCategoryOut,
    LegalTopicDetailOut,
    RegistrationGuideRequest,
    RegistrationGuideResponse,
)
from app.services.jurisdiction_service import JurisdictionServiceError, jurisdiction_service
from app.services.legal_service import LegalServiceError, legal_service

router = APIRouter(prefix="/api/legal", tags=["Cooperative Legal Assistance"])


@router.get("/categories", response_model=list[LegalCategoryOut], summary="List cooperative legal categories")
def list_legal_categories(db: Session = Depends(get_db)) -> list[LegalCategoryOut]:
    """Return the eleven cooperative legal assistance categories."""
    return legal_service.list_categories(db)


@router.get("/topics/{topic_id}", response_model=LegalTopicDetailOut, summary="Get legal topic details")
def get_legal_topic(
    topic_id: str,
    jurisdiction_id: str = Query(default="central-mscs", max_length=60),
    db: Session = Depends(get_db),
) -> LegalTopicDetailOut:
    """Retrieve structured legal topic guidance, Central vs. State distinction, and RAG excerpts."""
    try:
        return legal_service.get_topic_detail(db, topic_id, jurisdiction_id=jurisdiction_id)
    except LegalServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/jurisdictions", response_model=list[JurisdictionOut], summary="List supported jurisdictions")
def list_jurisdictions(db: Session = Depends(get_db)) -> list[JurisdictionOut]:
    """Return supported Central (Multi-State) and State cooperative legal jurisdictions."""
    return jurisdiction_service.list_jurisdictions(db)


@router.post("/ask", response_model=LegalAskResponse, summary="Ask a cooperative legal question via RAG")
def ask_legal_question(
    payload: LegalAskRequest,
    db: Session = Depends(get_db),
) -> LegalAskResponse:
    """Answer a cooperative legal question using FAISS RAG, jurisdiction context, and Gemini."""
    if not payload.question.strip():
        raise HTTPException(status_code=400, detail="Legal question cannot be empty.")

    started_at = time.perf_counter()
    try:
        result = legal_service.ask_legal_question(db, payload)
        elapsed_ms = round((time.perf_counter() - started_at) * 1000.0, 1)
        analytics_repository.log_event(
            db,
            event_type="legal_query",
            entity_type="legal",
            entity_id=payload.jurisdiction_id,
            language=result.response_language,
            metadata={
                "rag_used": result.rag_used,
                "success": True,
                "response_time_ms": elapsed_ms,
                "topic_label": "Cooperative Law & Governance",
            },
        )
        return result
    except (JurisdictionServiceError, LegalServiceError) as exc:
        elapsed_ms = round((time.perf_counter() - started_at) * 1000.0, 1)
        analytics_repository.log_event(
            db,
            event_type="legal_query",
            entity_type="legal",
            entity_id=payload.jurisdiction_id,
            language=payload.language,
            metadata={
                "rag_used": False,
                "success": False,
                "response_time_ms": elapsed_ms,
                "topic_label": "Cooperative Law & Governance",
            },
        )
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post(
    "/registration-guide",
    response_model=RegistrationGuideResponse,
    summary="Generate a jurisdiction-specific cooperative registration guide",
)
def generate_registration_guide(
    payload: RegistrationGuideRequest,
    db: Session = Depends(get_db),
) -> RegistrationGuideResponse:
    """Return an 8-step cooperative registration guide tailored to the chosen jurisdiction and RAG docs."""
    try:
        return legal_service.build_registration_guide(db, payload)
    except (JurisdictionServiceError, LegalServiceError) as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
