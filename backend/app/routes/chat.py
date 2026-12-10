"""Multilingual RAG Chat API routes backed by FAISS retrieval and Google Gemini."""

import time
from fastapi import APIRouter, HTTPException

from app.database.analytics_repository import analytics_repository
from app.models.chat_models import (
    ChatHealthResponse,
    ChatRequest,
    ChatResponse,
)
from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.language_service import language_service
from app.services.rag_service import rag_service
from app.utils.languages import SUPPORTED_LANGUAGE_CODES

router = APIRouter(prefix="/api/chat", tags=["Chat"])


def _classify_topic_label(text: str) -> str:
    """Map an inquiry into a coarse non-sensitive analytics topic bucket."""
    lower = text.lower()
    if any(k in lower for k in ("grievance", "complaint", "tracking", "ticket", "dispute")):
        return "Grievance & Dispute Support"
    if any(k in lower for k in ("scheme", "subsidy", "pmfby", "kisan", "kcc", "insurance", "crop", "yojana")):
        return "Government Schemes & Subsidies"
    if any(k in lower for k in ("law", "act", "bye-law", "bylaw", "registration", "register", "audit", "election", "legal")):
        return "Cooperative Law & Governance"
    if any(k in lower for k in ("loan", "credit", "interest", "bank", "nabard", "dividend", "finance")):
        return "Cooperative Credit & Finance"
    return "General Cooperative Inquiry"


@router.post("", response_model=ChatResponse, summary="Send a multilingual RAG query to Cooperative Connect AI")
def create_chat_reply(payload: ChatRequest) -> ChatResponse:
    """Validate input, resolve language, retrieve PDF context, and return a grounded Gemini reply."""
    cleaned_message = payload.message.strip()
    if not cleaned_message:
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty. Please enter a question.",
        )

    normalized_language = language_service.normalize_language_input(payload.language)
    if normalized_language is None:
        supported = ", ".join(list(SUPPORTED_LANGUAGE_CODES) + ["auto"])
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported language '{payload.language}'. Supported codes: {supported}.",
        )

    conversation_lang = None
    if payload.conversation_language:
        norm_conv = language_service.normalize_language_input(payload.conversation_language)
        if norm_conv and norm_conv != "auto":
            conversation_lang = norm_conv

    resolution = language_service.resolve_languages(
        message=cleaned_message,
        requested_language=normalized_language,
        conversation_language=conversation_lang,
    )

    if resolution.is_uncertain:
        return ChatResponse(
            success=True,
            reply=language_service.get_uncertain_language_prompt(),
            detected_language=resolution.detected_language,
            response_language=resolution.response_language,
            sources=[],
            rag_used=False,
        )

    topic_label = _classify_topic_label(cleaned_message)
    started_at = time.perf_counter()
    try:
        reply, sources, rag_used = rag_service.answer_question(
            message=cleaned_message,
            response_language=resolution.response_language,
            mode=resolution.requested_mode,
            history=payload.history,
        )
    except GeminiServiceError as exc:
        elapsed_ms = round((time.perf_counter() - started_at) * 1000.0, 1)
        analytics_repository.log_event(
            None,
            event_type="chat_interaction",
            user_id=payload.session_id,
            entity_type="chat",
            language=resolution.response_language,
            metadata={
                "rag_used": False,
                "success": False,
                "response_time_ms": elapsed_ms,
                "topic_label": topic_label,
                "mode": payload.interaction_mode,
            },
        )
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    elapsed_ms = round((time.perf_counter() - started_at) * 1000.0, 1)
    analytics_repository.log_event(
        None,
        event_type="chat_interaction",
        user_id=payload.session_id,
        entity_type="chat",
        language=resolution.response_language,
        metadata={
            "rag_used": rag_used,
            "success": True,
            "response_time_ms": elapsed_ms,
            "topic_label": topic_label,
            "mode": payload.interaction_mode,
        },
    )
    if payload.interaction_mode == "voice":
        analytics_repository.log_event(
            None,
            event_type="voice_interaction",
            user_id=payload.session_id,
            entity_type="voice",
            language=resolution.response_language,
            metadata={"success": True, "topic_label": topic_label},
        )

    return ChatResponse(
        success=True,
        reply=reply,
        detected_language=resolution.detected_language,
        response_language=resolution.response_language,
        sources=sources,
        rag_used=rag_used,
    )


@router.get(
    "/health",
    response_model=ChatHealthResponse,
    summary="Check AI chatbot readiness",
)
def chat_health() -> ChatHealthResponse:
    """Return chatbot service status without exposing secrets."""
    return ChatHealthResponse(**gemini_service.get_status())


@router.get(
    "/languages",
    summary="List supported languages and localized prompts",
)
def list_supported_languages() -> dict:
    """Return public metadata for all supported languages."""
    return {
        "default": "auto",
        "languages": language_service.get_supported_languages_metadata(),
    }
