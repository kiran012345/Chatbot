"""Document management, upload, search preview, and vector store API routes."""

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.connection import check_database_connection, get_db
from app.database.document_repository import document_repository
from app.models.document_models import (
    DocumentDeleteResponse,
    DocumentHealthResponse,
    DocumentListResponse,
    DocumentSummary,
    DocumentUploadItemResult,
    DocumentUploadResponse,
    ReindexResponse,
    SearchPreviewChunk,
    SearchPreviewRequest,
    SearchPreviewResponse,
)
from app.services.document_service import DocumentServiceError, document_service
from app.services.embedding_service import EmbeddingServiceError, embedding_service
from app.services.retrieval_service import retrieval_service
from app.services.vector_store import vector_store
from app.utils.auth import AuthPrincipal, require_admin, require_authenticated_user
from app.utils.config import get_settings

router = APIRouter(prefix="/api/documents", tags=["Documents"])


@router.post("/upload", response_model=DocumentUploadResponse, summary="Upload and index PDF documents")
async def upload_documents(
    files: list[UploadFile] = File(...),
    category: str = Form("General"),
    db: Session = Depends(get_db),
    _principal: AuthPrincipal = Depends(require_authenticated_user),
) -> DocumentUploadResponse:
    """Upload one or more PDF files, extract page text, embed, and store in FAISS."""
    if not files:
        raise HTTPException(status_code=400, detail="No files provided for upload.")

    results: list[DocumentUploadItemResult] = []
    uploaded_count = 0
    failed_count = 0

    for file in files:
        filename = file.filename or "document.pdf"
        try:
            summary = await document_service.process_upload(
                db=db,
                upload_file=file,
                category=category,
            )
            results.append(
                DocumentUploadItemResult(
                    filename=filename,
                    success=True,
                    document=summary,
                )
            )
            uploaded_count += 1
        except DocumentServiceError as exc:
            results.append(
                DocumentUploadItemResult(
                    filename=filename,
                    success=False,
                    error=exc.message,
                )
            )
            failed_count += 1
        finally:
            await file.close()

    if uploaded_count == 0 and failed_count == 1:
        raise HTTPException(status_code=400, detail=results[0].error or "Failed to upload PDF.")

    return DocumentUploadResponse(
        success=uploaded_count > 0,
        uploaded_count=uploaded_count,
        failed_count=failed_count,
        results=results,
    )


@router.get("", response_model=DocumentListResponse, summary="List uploaded documents and KB stats")
def list_documents(db: Session = Depends(get_db)) -> DocumentListResponse:
    """Return all uploaded documents and aggregate knowledge base statistics."""
    documents, stats = document_service.list_documents(db)
    return DocumentListResponse(documents=documents, stats=stats)


@router.get("/health", response_model=DocumentHealthResponse, summary="Document and vector store health")
def documents_health(db: Session = Depends(get_db)) -> DocumentHealthResponse:
    """Report SQLite metadata, embedding model, and FAISS index readiness."""
    db_ok = check_database_connection()
    counts = document_repository.get_aggregate_counts(db) if db_ok else {
        "total_documents": 0,
        "total_chunks": 0,
    }
    return DocumentHealthResponse(
        status="healthy" if db_ok else "degraded",
        database_connected=db_ok,
        embedding_model=embedding_service.model_name,
        embedding_loaded=embedding_service.is_loaded,
        vector_store_status=vector_store.status,
        total_documents=counts["total_documents"],
        total_chunks=counts["total_chunks"],
        vector_count=vector_store.total_vectors,
    )


@router.post("/reindex", response_model=ReindexResponse, summary="Rebuild the FAISS vector index")
def reindex_documents(
    db: Session = Depends(get_db),
    _admin: AuthPrincipal = Depends(require_admin),
) -> ReindexResponse:
    """Re-extract and re-index all stored PDFs into a fresh FAISS index."""
    try:
        indexed_docs, total_chunks = document_service.reindex_all(db)
    except EmbeddingServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return ReindexResponse(
        success=True,
        indexed_documents=indexed_docs,
        total_chunks=total_chunks,
        message=f"Rebuilt vector index with {total_chunks} chunks across {indexed_docs} documents.",
    )


@router.post(
    "/search-preview",
    response_model=SearchPreviewResponse,
    summary="Test semantic retrieval excerpts and similarity scores",
)
def search_preview(payload: SearchPreviewRequest) -> SearchPreviewResponse:
    """Retrieve matching chunks for a test question without invoking Gemini."""
    settings = get_settings()
    cleaned_query = payload.query.strip()
    if not cleaned_query:
        raise HTTPException(status_code=400, detail="Search query cannot be empty.")

    threshold = (
        payload.threshold
        if payload.threshold is not None
        else settings.retrieval_similarity_threshold
    )

    try:
        hits = retrieval_service.retrieve(
            query=cleaned_query,
            top_k=payload.top_k,
            similarity_threshold=threshold,
        )
    except EmbeddingServiceError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    return SearchPreviewResponse(
        query=cleaned_query,
        threshold_used=threshold,
        total_matches=len(hits),
        chunks=[
            SearchPreviewChunk(
                chunk_id=h.chunk_id,
                document_id=h.document_id,
                document_name=h.document_name,
                page=h.page,
                category=h.category,
                similarity=h.similarity,
                text=h.text,
            )
            for h in hits
        ],
    )


@router.get("/{document_id}", response_model=DocumentSummary, summary="Get document metadata")
def get_document(document_id: str, db: Session = Depends(get_db)) -> DocumentSummary:
    """Fetch metadata for a specific document by ID."""
    try:
        return document_service.get_document(db, document_id)
    except DocumentServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{document_id}/view", summary="View an uploaded source PDF")
def view_document(document_id: str, db: Session = Depends(get_db)) -> FileResponse:
    """Safely stream an uploaded PDF for source inspection in the browser."""
    try:
        pdf_path, original_filename = document_service.get_document_pdf_path(db, document_id)
    except DocumentServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return FileResponse(
        path=str(pdf_path),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{original_filename}"',
        },
    )


@router.delete("/{document_id}", response_model=DocumentDeleteResponse, summary="Delete a document")
def delete_document(
    document_id: str,
    db: Session = Depends(get_db),
    _admin: AuthPrincipal = Depends(require_admin),
) -> DocumentDeleteResponse:
    """Delete a document, remove its chunks from FAISS, and rebuild the index."""
    try:
        document_service.delete_document(db, document_id)
    except DocumentServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return DocumentDeleteResponse(
        success=True,
        document_id=document_id,
        message=f"Document '{document_id}' and its indexed chunks were removed.",
    )
