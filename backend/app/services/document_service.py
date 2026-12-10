"""Document upload, validation, storage, indexing, and lifecycle orchestration."""

import logging
import re
import uuid
from pathlib import Path
from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.database.document_repository import document_repository
from app.models.document_models import DocumentRecord, DocumentStats, DocumentSummary
from app.services.embedding_service import EmbeddingServiceError, embedding_service
from app.services.notification_service import notification_service
from app.services.pdf_processor import PDFProcessingError, pdf_processor
from app.services.text_chunker import DocumentChunk, text_chunker
from app.services.vector_store import vector_store
from app.utils.config import get_settings

logger = logging.getLogger(__name__)

UPLOAD_STREAM_CHUNK_SIZE = 1024 * 1024  # 1 MB streaming read buffer


class DocumentServiceError(Exception):
    """Raised when document operations fail validation or storage."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class DocumentService:
    """Coordinates safe PDF storage, PyMuPDF extraction, SQLite metadata, and FAISS."""

    @staticmethod
    def _sanitize_display_filename(filename: str | None) -> str:
        raw_name = Path(filename or "document.pdf").name
        cleaned = re.sub(r"[^A-Za-z0-9._\- ()]", "_", raw_name).strip()
        return cleaned or "document.pdf"

    @staticmethod
    def _generate_document_id() -> str:
        return f"DOC-{uuid.uuid4().hex[:10].upper()}"

    def _safe_upload_path(self, stored_filename: str) -> Path:
        settings = get_settings()
        uploads_dir = settings.uploads_dir.resolve()
        uploads_dir.mkdir(parents=True, exist_ok=True)

        candidate = (uploads_dir / stored_filename).resolve()
        if candidate.parent != uploads_dir:
            raise DocumentServiceError("Invalid file storage path.", status_code=400)
        return candidate

    async def process_upload(
        self,
        db: Session,
        upload_file: UploadFile,
        category: str = "General",
    ) -> DocumentSummary:
        """Validate, stream to disk, extract text, embed, and index a single PDF."""
        settings = get_settings()
        max_bytes = settings.max_upload_size_mb * 1024 * 1024
        display_name = self._sanitize_display_filename(upload_file.filename)

        if not display_name.lower().endswith(".pdf"):
            raise DocumentServiceError(
                f"Unsupported file type for '{display_name}'. Only PDF (.pdf) files are allowed.",
                status_code=400,
            )

        document_id = self._generate_document_id()
        stored_filename = f"{document_id}.pdf"
        target_path = self._safe_upload_path(stored_filename)
        cleaned_category = (category or "General").strip()[:100] or "General"

        # Stream upload to disk to enforce the 20 MB cap without buffering huge files in RAM
        total_bytes = 0
        try:
            with open(target_path, "wb") as out_file:
                while True:
                    chunk = await upload_file.read(UPLOAD_STREAM_CHUNK_SIZE)
                    if not chunk:
                        break
                    total_bytes += len(chunk)
                    if total_bytes > max_bytes:
                        raise DocumentServiceError(
                            f"File '{display_name}' exceeds the {settings.max_upload_size_mb} MB upload limit.",
                            status_code=413,
                        )
                    out_file.write(chunk)
        except DocumentServiceError:
            if target_path.exists():
                target_path.unlink(missing_ok=True)
            raise
        except Exception as exc:
            if target_path.exists():
                target_path.unlink(missing_ok=True)
            raise DocumentServiceError(
                f"Failed to save uploaded file '{display_name}'."
            ) from exc

        if total_bytes == 0:
            target_path.unlink(missing_ok=True)
            raise DocumentServiceError(
                f"File '{display_name}' is empty.",
                status_code=400,
            )

        # Extract text via PyMuPDF
        try:
            extraction = pdf_processor.extract_text(target_path)
        except PDFProcessingError as exc:
            target_path.unlink(missing_ok=True)
            raise DocumentServiceError(str(exc), status_code=400) from exc

        # Handle scanned PDFs with no extractable text
        if extraction.requires_ocr:
            record = DocumentRecord(
                document_id=document_id,
                original_filename=display_name,
                stored_filename=stored_filename,
                category=cleaned_category,
                file_size_bytes=total_bytes,
                page_count=extraction.total_pages,
                chunk_count=0,
                processing_status="ocr_required",
                status_message=(
                    "No extractable text found (likely a scanned PDF). "
                    "OCR is required before this file can be indexed."
                ),
            )
            created = document_repository.create(db, record)
            return document_repository.to_summary(created)

        # Chunk page-by-page & embed
        chunks = text_chunker.chunk_pages(
            document_id=document_id,
            document_name=display_name,
            category=cleaned_category,
            pages=extraction.pages,
        )

        if not chunks:
            record = DocumentRecord(
                document_id=document_id,
                original_filename=display_name,
                stored_filename=stored_filename,
                category=cleaned_category,
                file_size_bytes=total_bytes,
                page_count=extraction.total_pages,
                chunk_count=0,
                processing_status="ocr_required",
                status_message="No usable text chunks were extracted from this PDF.",
            )
            created = document_repository.create(db, record)
            return document_repository.to_summary(created)

        try:
            embeddings = embedding_service.embed_texts([c.text for c in chunks])
            vector_store.add_document_chunks(document_id, chunks, embeddings)
        except EmbeddingServiceError as exc:
            target_path.unlink(missing_ok=True)
            raise DocumentServiceError(str(exc), status_code=503) from exc
        except Exception as exc:
            target_path.unlink(missing_ok=True)
            logger.exception("Failed to index PDF chunks into FAISS.")
            raise DocumentServiceError(
                "Failed to index document chunks into the vector store.",
                status_code=500,
            ) from exc

        record = DocumentRecord(
            document_id=document_id,
            original_filename=display_name,
            stored_filename=stored_filename,
            category=cleaned_category,
            file_size_bytes=total_bytes,
            page_count=extraction.total_pages,
            chunk_count=len(chunks),
            processing_status="indexed",
            status_message=f"Indexed {len(chunks)} chunks across {len(extraction.pages)} text pages.",
        )
        created = document_repository.create(db, record)
        notification_service.broadcast_knowledge_base_update(
            db=db,
            document_id=created.document_id,
            document_name=created.original_filename,
            category=created.category,
        )
        return document_repository.to_summary(created)

    def list_documents(self, db: Session) -> tuple[list[DocumentSummary], DocumentStats]:
        records = document_repository.list_all(db)
        counts = document_repository.get_aggregate_counts(db)
        stats = DocumentStats(
            **counts,
            vector_count=vector_store.total_vectors,
            vector_store_status=vector_store.status,
        )
        return [document_repository.to_summary(r) for r in records], stats

    def get_document(self, db: Session, document_id: str) -> DocumentSummary:
        record = document_repository.get_by_id(db, document_id)
        if not record:
            raise DocumentServiceError(
                f"Document '{document_id}' was not found.",
                status_code=404,
            )
        return document_repository.to_summary(record)

    def get_document_pdf_path(self, db: Session, document_id: str) -> tuple[Path, str]:
        record = document_repository.get_by_id(db, document_id)
        if not record:
            raise DocumentServiceError(
                f"Document '{document_id}' was not found.",
                status_code=404,
            )
        pdf_path = self._safe_upload_path(record.stored_filename)
        if not pdf_path.exists():
            raise DocumentServiceError(
                "Stored PDF file is missing on disk.",
                status_code=404,
            )
        return pdf_path, record.original_filename

    def delete_document(self, db: Session, document_id: str) -> None:
        record = document_repository.get_by_id(db, document_id)
        if not record:
            raise DocumentServiceError(
                f"Document '{document_id}' was not found.",
                status_code=404,
            )

        # Remove vectors and rebuild FAISS index safely first
        vector_store.remove_document(document_id)

        # Delete stored file safely
        pdf_path = self._safe_upload_path(record.stored_filename)
        if pdf_path.exists():
            pdf_path.unlink(missing_ok=True)

        # Delete SQLite metadata record
        document_repository.delete(db, record)

    def reindex_all(self, db: Session) -> tuple[int, int]:
        """Rebuild the entire FAISS index from stored PDFs and synchronize SQLite counts."""
        records = document_repository.list_all(db)
        all_chunks: list[DocumentChunk] = []
        indexed_docs = 0

        for record in records:
            pdf_path = self._safe_upload_path(record.stored_filename)
            if not pdf_path.exists():
                record.processing_status = "failed"
                record.chunk_count = 0
                record.status_message = "Source PDF missing on disk during reindex."
                document_repository.update(db, record)
                continue

            try:
                extraction = pdf_processor.extract_text(pdf_path)
            except PDFProcessingError as exc:
                record.processing_status = "failed"
                record.chunk_count = 0
                record.status_message = str(exc)
                document_repository.update(db, record)
                continue

            if extraction.requires_ocr:
                record.processing_status = "ocr_required"
                record.page_count = extraction.total_pages
                record.chunk_count = 0
                record.status_message = "No extractable text found (OCR required)."
                document_repository.update(db, record)
                continue

            doc_chunks = text_chunker.chunk_pages(
                document_id=record.document_id,
                document_name=record.original_filename,
                category=record.category,
                pages=extraction.pages,
            )
            all_chunks.extend(doc_chunks)
            record.page_count = extraction.total_pages
            record.chunk_count = len(doc_chunks)
            record.processing_status = "indexed"
            record.status_message = f"Reindexed {len(doc_chunks)} chunks."
            document_repository.update(db, record)
            indexed_docs += 1

        if all_chunks:
            embeddings = embedding_service.embed_texts([c.text for c in all_chunks])
            vector_store.rebuild(all_chunks, embeddings)
        else:
            vector_store.rebuild([], vector_store_empty_array())

        return indexed_docs, len(all_chunks)


def vector_store_empty_array():
    import numpy as np
    return np.empty((0, 0), dtype=np.float32)


document_service = DocumentService()
