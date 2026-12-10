"""SQLite repository for managing uploaded document metadata."""

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.connection import Base, engine
from app.models.document_models import DocumentRecord, DocumentSummary


def init_document_tables() -> None:
    """Create the documents metadata table if it does not already exist."""
    Base.metadata.create_all(bind=engine)


class DocumentRepository:
    """Data access helpers for DocumentRecord."""

    @staticmethod
    def to_summary(record: DocumentRecord) -> DocumentSummary:
        return DocumentSummary(
            document_id=record.document_id,
            original_filename=record.original_filename,
            category=record.category,
            file_size_bytes=record.file_size_bytes,
            page_count=record.page_count,
            chunk_count=record.chunk_count,
            processing_status=record.processing_status,
            status_message=record.status_message,
            uploaded_at=record.uploaded_at,
        )

    def create(self, db: Session, record: DocumentRecord) -> DocumentRecord:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    def get_by_id(self, db: Session, document_id: str) -> DocumentRecord | None:
        return (
            db.query(DocumentRecord)
            .filter(DocumentRecord.document_id == document_id)
            .first()
        )

    def list_all(self, db: Session) -> list[DocumentRecord]:
        return (
            db.query(DocumentRecord)
            .order_by(DocumentRecord.uploaded_at.desc())
            .all()
        )

    def update(self, db: Session, record: DocumentRecord) -> DocumentRecord:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    def delete(self, db: Session, record: DocumentRecord) -> None:
        db.delete(record)
        db.commit()

    def get_aggregate_counts(self, db: Session) -> dict[str, int]:
        total_docs = db.query(func.count(DocumentRecord.document_id)).scalar() or 0
        indexed_docs = (
            db.query(func.count(DocumentRecord.document_id))
            .filter(DocumentRecord.processing_status == "indexed")
            .scalar()
            or 0
        )
        ocr_docs = (
            db.query(func.count(DocumentRecord.document_id))
            .filter(DocumentRecord.processing_status == "ocr_required")
            .scalar()
            or 0
        )
        total_pages = db.query(func.coalesce(func.sum(DocumentRecord.page_count), 0)).scalar() or 0
        total_chunks = db.query(func.coalesce(func.sum(DocumentRecord.chunk_count), 0)).scalar() or 0
        return {
            "total_documents": int(total_docs),
            "indexed_documents": int(indexed_docs),
            "ocr_required_documents": int(ocr_docs),
            "total_pages": int(total_pages),
            "total_chunks": int(total_chunks),
        }


document_repository = DocumentRepository()
