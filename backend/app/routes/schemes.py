"""Government Schemes API routes: listing, filtering, details, eligibility, and official sources."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.analytics_repository import analytics_repository
from app.database.connection import get_db
from app.models.scheme_models import (
    EligibilityRequest,
    EligibilityResponse,
    OfficialSourceOut,
    SchemeCategoryOut,
    SchemeDetailOut,
    SchemeExplainRequest,
    SchemeListResponse,
)
from app.services.eligibility_service import eligibility_service
from app.services.scheme_service import SchemeServiceError, scheme_service

router = APIRouter(prefix="/api/schemes", tags=["Government Schemes"])


@router.get("", response_model=SchemeListResponse, summary="List and filter government schemes")
def list_schemes(
    search: str | None = Query(default=None, max_length=150),
    category: str | None = Query(default=None, max_length=120),
    state: str | None = Query(default=None, max_length=80),
    level: str | None = Query(default=None, max_length=30),
    db: Session = Depends(get_db),
) -> SchemeListResponse:
    """List verified schemes with optional search, category, state, and level filters."""
    schemes = scheme_service.list_schemes(
        db=db, search=search, category=category, state=state, level=level
    )
    return SchemeListResponse(schemes=schemes, total=len(schemes))


@router.get("/categories", response_model=list[SchemeCategoryOut], summary="List scheme categories")
def list_scheme_categories(db: Session = Depends(get_db)) -> list[SchemeCategoryOut]:
    """Return the eight supported government scheme categories and item counts."""
    return scheme_service.list_categories(db)


@router.post("/eligibility", response_model=EligibilityResponse, summary="Evaluate preliminary scheme eligibility")
def evaluate_eligibility(
    payload: EligibilityRequest,
    db: Session = Depends(get_db),
) -> EligibilityResponse:
    """Assess preliminary eligibility against verified scheme criteria without collecting PII."""
    try:
        result = eligibility_service.evaluate(db, payload)
        analytics_repository.log_event(
            db,
            event_type="scheme_eligibility",
            entity_type="scheme",
            entity_id=payload.scheme_id,
            language="en",
            metadata={"scheme_name": result.scheme_name, "status": result.preliminary_status},
        )
        return result
    except SchemeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{scheme_id}", response_model=SchemeDetailOut, summary="Get full scheme details")
def get_scheme_detail(scheme_id: str, db: Session = Depends(get_db)) -> SchemeDetailOut:
    """Return detailed scheme metadata, official sources, and matching RAG excerpts."""
    try:
        detail = scheme_service.get_scheme_detail(db, scheme_id)
        analytics_repository.log_event(
            db,
            event_type="scheme_view",
            entity_type="scheme",
            entity_id=scheme_id,
            language="en",
            metadata={"category": detail.category},
        )
        return detail
    except SchemeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{scheme_id}/sources", response_model=list[OfficialSourceOut], summary="Get official scheme sources")
def get_scheme_sources(scheme_id: str, db: Session = Depends(get_db)) -> list[OfficialSourceOut]:
    """Return verified official source records for a government scheme."""
    try:
        return scheme_service.get_scheme_sources(db, scheme_id)
    except SchemeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/{scheme_id}/explain", summary="Explain scheme details in a selected language")
def explain_scheme(
    scheme_id: str,
    payload: SchemeExplainRequest,
    db: Session = Depends(get_db),
) -> dict[str, str]:
    """Generate a faithful multilingual summary of verified scheme facts."""
    try:
        return scheme_service.explain_scheme_in_language(db, scheme_id, payload.language)
    except SchemeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
