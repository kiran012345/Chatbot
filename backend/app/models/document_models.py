"""SQLAlchemy ORM model and Pydantic schemas for knowledge base documents."""

from datetime import datetime, timezone
from sqlalchemy import DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column
from pydantic import BaseModel, Field

from app.database.connection import Base
from app.models.base import TimestampMixin


class DocumentRecord(Base, TimestampMixin):
    """Persistent SQLite metadata record for uploaded PDF documents."""

    __tablename__ = "documents"

    document_id: Mapped[str] = mapped_column(String(64), primary_key=True, index=True)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    category: Mapped[str] = mapped_column(String(120), nullable=False, default="General")
    file_size_bytes: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    page_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    chunk_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    processing_status: Mapped[str] = mapped_column(String(50), nullable=False, default="processing")
    status_message: Mapped[str | None] = mapped_column(String(500), nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


class DocumentSummary(BaseModel):
    """Public document metadata returned by API endpoints."""

    document_id: str
    original_filename: str
    category: str
    file_size_bytes: int
    page_count: int
    chunk_count: int
    processing_status: str
    status_message: str | None = None
    uploaded_at: datetime


class DocumentStats(BaseModel):
    """Aggregate knowledge base statistics."""

    total_documents: int
    indexed_documents: int
    ocr_required_documents: int
    total_pages: int
    total_chunks: int
    vector_count: int
    vector_store_status: str


class DocumentListResponse(BaseModel):
    """Response for GET /api/documents."""

    documents: list[DocumentSummary]
    stats: DocumentStats


class DocumentUploadItemResult(BaseModel):
    """Result entry for each uploaded file in a batch."""

    filename: str
    success: bool
    document: DocumentSummary | None = None
    error: str | None = None


class DocumentUploadResponse(BaseModel):
    """Response for POST /api/documents/upload."""

    success: bool
    uploaded_count: int
    failed_count: int
    results: list[DocumentUploadItemResult]


class DocumentDeleteResponse(BaseModel):
    """Response for DELETE /api/documents/{document_id}."""

    success: bool
    document_id: str
    message: str


class ReindexResponse(BaseModel):
    """Response for POST /api/documents/reindex."""

    success: bool
    indexed_documents: int
    total_chunks: int
    message: str


class DocumentHealthResponse(BaseModel):
    """Response for GET /api/documents/health."""

    status: str
    database_connected: bool
    embedding_model: str
    embedding_loaded: bool
    vector_store_status: str
    total_documents: int
    total_chunks: int
    vector_count: int


class SearchPreviewRequest(BaseModel):
    """Request for testing semantic retrieval in the Knowledge Base UI."""

    query: str = Field(..., min_length=1, max_length=1000)
    top_k: int | None = Field(default=None, ge=1, le=20)
    threshold: float | None = Field(default=None, ge=0.0, le=1.0)


class SearchPreviewChunk(BaseModel):
    """Single retrieved excerpt returned for debugging and inspection."""

    chunk_id: str
    document_id: str
    document_name: str
    page: int
    category: str
    similarity: float
    text: str


class SearchPreviewResponse(BaseModel):
    """Response for POST /api/documents/search-preview."""

    query: str
    threshold_used: float
    total_matches: int
    chunks: list[SearchPreviewChunk]
