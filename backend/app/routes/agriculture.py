"""Agricultural Assistant Chatbot, User History, Categories, Schemes, and Optional Weather routes."""

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database.agriculture_repository import agriculture_repository
from app.database.connection import get_db
from app.models.agriculture_models import (
    FARMING_SEASONS,
    SOIL_TYPES,
    SUPPORTED_AGRICULTURE_CROPS,
    AgricultureChatRequest,
    AgricultureChatResponse,
    AgricultureHistoryItem,
    AgricultureHistoryResponse,
    WeatherAdvisoryResponse,
)
from app.services.agriculture_ai_service import (
    AgricultureAIServiceError,
    agriculture_ai_service,
)
from app.services.agriculture_knowledge_service import agriculture_knowledge_service
from app.services.weather_service import weather_service
from app.utils.auth import (
    AuthPrincipal,
    get_optional_principal,
    require_authenticated_user,
)

router = APIRouter(prefix="/api/agriculture", tags=["Agricultural Assistance"])


@router.post("/chat", response_model=AgricultureChatResponse, summary="Ask multilingual AI agricultural question")
def agriculture_chat(
    payload: AgricultureChatRequest,
    db: Session = Depends(get_db),
    principal: AuthPrincipal | None = Depends(get_optional_principal),
) -> AgricultureChatResponse:
    """Answer agricultural questions via Gemini + RAG with safety constraints; saves history only for logged-in users."""
    try:
        return agriculture_ai_service.chat(db, payload, principal=principal)
    except AgricultureAIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/history", response_model=AgricultureHistoryResponse, summary="Get authenticated user's agricultural query history")
def get_agriculture_history(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=50),
    db: Session = Depends(get_db),
    principal: AuthPrincipal = Depends(require_authenticated_user),
) -> AgricultureHistoryResponse:
    """Return paginated agricultural chat inquiries belonging strictly to the authenticated user."""
    items, total = agriculture_repository.list_user_history(
        db, user_id=principal.subject, page=page, page_size=page_size
    )
    return AgricultureHistoryResponse(
        items=[
            AgricultureHistoryItem(
                id=r.id,
                crop_name=r.crop_name,
                location_state=r.location_state,
                location_district=r.location_district,
                query=r.query,
                response_summary=r.response_summary,
                language=r.language,
                rag_used=r.rag_used,
                created_at=r.created_at,
            )
            for r in items
        ],
        total=total,
        page=page,
        page_size=page_size,
    )


@router.get("/categories", summary="List agricultural module categories & metadata")
def get_agriculture_categories() -> dict:
    return {
        "modules": [
            "Crop Advisory",
            "Crop Disease Information",
            "Pest Management",
            "Soil Health",
            "Irrigation Guidance",
            "Fertilizer Guidance",
            "Seasonal Farming",
            "Government Agricultural Schemes",
        ],
        "crops": list(SUPPORTED_AGRICULTURE_CROPS),
        "seasons": list(FARMING_SEASONS),
        "soil_types": list(SOIL_TYPES),
    }


@router.get("/schemes", summary="List verified agricultural government schemes")
def list_agricultural_schemes(db: Session = Depends(get_db)) -> list[dict]:
    """Reuse Task 6 verified government scheme database records."""
    return agriculture_knowledge_service.get_agricultural_schemes(db)


@router.get("/weather", response_model=WeatherAdvisoryResponse, summary="Get optional weather advisory or seasonal precautions")
def get_weather_advisory(
    state: str | None = Query(default=None, max_length=100),
    district: str | None = Query(default=None, max_length=100),
) -> WeatherAdvisoryResponse:
    """Return live weather only when a verified weather provider is configured; otherwise seasonal guidance."""
    return weather_service.get_weather_advisory(state=state, district=district)
