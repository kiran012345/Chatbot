"""Pydantic request and response schemas for the multilingual RAG chat API."""

from typing import Literal
from pydantic import BaseModel, Field

from app.utils.languages import SUPPORTED_LANGUAGE_CODES


class ChatHistoryItem(BaseModel):
    """A single prior message in the active frontend session."""

    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class ChatSource(BaseModel):
    """Document citation returned when an answer is grounded in retrieved PDFs."""

    document_id: str
    document_name: str
    page: int
    category: str | None = None
    similarity: float | None = None


class ChatRequest(BaseModel):
    """Incoming chat message payload supporting manual codes and 'auto'."""

    message: str = Field(
        ...,
        max_length=2000,
        description="User question or prompt (1 to 2000 characters).",
    )
    language: str = Field(
        default="auto",
        max_length=50,
        description="Language code ('en', 'te', 'hi', 'ta', 'kn', 'ml', or 'auto').",
    )
    history: list[ChatHistoryItem] = Field(
        default_factory=list,
        max_length=10,
        description="Recent session conversation turns for context continuity.",
    )
    conversation_language: str | None = Field(
        default=None,
        max_length=50,
        description="Optional prior detected language code to maintain continuity in auto mode.",
    )
    interaction_mode: Literal["text", "voice"] = Field(
        default="text",
        description="Channel mode for privacy-safe aggregate analytics ('text' or 'voice').",
    )
    session_id: str | None = Field(
        default=None,
        max_length=80,
        description="Optional client session identifier for non-PII analytics grouping.",
    )


class ChatResponse(BaseModel):
    """Outgoing chat response payload with language metadata and RAG citations."""

    success: bool = True
    reply: str
    detected_language: str
    response_language: str
    sources: list[ChatSource] = Field(default_factory=list)
    rag_used: bool = False


class ChatHealthResponse(BaseModel):
    """Non-sensitive chatbot service health payload."""

    status: str
    service: str
    configured: bool
    model: str
    supported_languages: list[str] = list(SUPPORTED_LANGUAGE_CODES) + ["auto"]
