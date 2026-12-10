"""SQLite repository for grievances, attachments, and audit history."""

from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.connection import Base, engine
from app.models.grievance_models import (
    GrievanceAttachmentOut,
    GrievanceAttachmentRecord,
    GrievanceDetailOut,
    GrievanceHistoryOut,
    GrievanceHistoryRecord,
    GrievanceRecord,
    GrievanceStatsOut,
    GrievanceSummaryOut,
)


def init_grievance_tables() -> None:
    """Create grievance tables if missing without affecting existing tables or data."""
    Base.metadata.create_all(bind=engine)


class GrievanceRepository:
    """Data access helpers for GrievanceRecord, attachments, and history."""

    @staticmethod
    def to_summary(record: GrievanceRecord) -> GrievanceSummaryOut:
        return GrievanceSummaryOut(
            id=record.id,
            tracking_id=record.tracking_id,
            subject=record.subject,
            category=record.category,
            society_name=record.society_name,
            state=record.state,
            district=record.district,
            village=record.village,
            preferred_language=record.preferred_language,
            assigned_department=record.assigned_department,
            assigned_officer=record.assigned_officer,
            current_status=record.current_status,
            resolution_remarks=record.resolution_remarks,
            created_at=record.created_at,
            updated_at=record.updated_at,
        )

    @staticmethod
    def to_attachment_out(att: GrievanceAttachmentRecord) -> GrievanceAttachmentOut:
        return GrievanceAttachmentOut(
            id=att.id,
            grievance_id=att.grievance_id,
            original_filename=att.original_filename,
            file_type=att.file_type,
            file_size=att.file_size,
            uploaded_at=att.uploaded_at,
        )

    @staticmethod
    def to_history_out(hist: GrievanceHistoryRecord) -> GrievanceHistoryOut:
        return GrievanceHistoryOut(
            id=hist.id,
            grievance_id=hist.grievance_id,
            previous_status=hist.previous_status,
            new_status=hist.new_status,
            remarks=hist.remarks,
            updated_by=hist.updated_by,
            visibility=hist.visibility,
            created_at=hist.created_at,
        )

    def to_detail(
        self, record: GrievanceRecord, include_internal: bool = False
    ) -> GrievanceDetailOut:
        visible_history = [
            self.to_history_out(h)
            for h in record.history
            if include_internal or h.visibility == "public"
        ]
        return GrievanceDetailOut(
            **self.to_summary(record).model_dump(),
            description=record.description,
            ai_summary=record.ai_summary,
            ai_suggested_category=record.ai_suggested_category,
            ai_suggested_department=record.ai_suggested_department,
            ai_relevant_topic=record.ai_relevant_topic,
            ai_confidence=record.ai_confidence,
            ai_missing_info=list(record.ai_missing_info or []),
            ai_translated_summary=record.ai_translated_summary if include_internal else None,
            attachments=[self.to_attachment_out(a) for a in record.attachments],
            history=visible_history,
        )

    def create_with_initial_history(
        self,
        db: Session,
        record: GrievanceRecord,
        initial_remarks: str,
    ) -> GrievanceRecord:
        db.add(record)
        db.flush()
        db.add(
            GrievanceHistoryRecord(
                grievance_id=record.id,
                previous_status=None,
                new_status="Submitted",
                remarks=initial_remarks,
                updated_by="System",
                visibility="public",
            )
        )
        db.commit()
        db.refresh(record)
        return record

    def get_by_id(self, db: Session, grievance_id: int) -> GrievanceRecord | None:
        return (
            db.query(GrievanceRecord)
            .filter(GrievanceRecord.id == grievance_id)
            .first()
        )

    def get_by_tracking_id(self, db: Session, tracking_id: str) -> GrievanceRecord | None:
        return (
            db.query(GrievanceRecord)
            .filter(GrievanceRecord.tracking_id == tracking_id.strip().upper())
            .first()
        )

    def get_attachment(
        self, db: Session, grievance_id: int, attachment_id: int
    ) -> GrievanceAttachmentRecord | None:
        return (
            db.query(GrievanceAttachmentRecord)
            .filter(
                GrievanceAttachmentRecord.grievance_id == grievance_id,
                GrievanceAttachmentRecord.id == attachment_id,
            )
            .first()
        )

    def add_attachment(
        self, db: Session, attachment: GrievanceAttachmentRecord
    ) -> GrievanceAttachmentRecord:
        db.add(attachment)
        db.commit()
        db.refresh(attachment)
        return attachment

    def add_history(self, db: Session, entry: GrievanceHistoryRecord) -> GrievanceHistoryRecord:
        db.add(entry)
        db.commit()
        db.refresh(entry)
        return entry

    def compute_stats(self, db: Session, owner_id: str | None = None) -> GrievanceStatsOut:
        query = db.query(GrievanceRecord.current_status, func.count(GrievanceRecord.id))
        if owner_id is not None:
            query = query.filter(GrievanceRecord.owner_id == owner_id)
        rows = query.group_by(GrievanceRecord.current_status).all()
        counts = {status: int(cnt) for status, cnt in rows}

        return GrievanceStatsOut(
            total=sum(counts.values()),
            submitted=counts.get("Submitted", 0),
            under_review=counts.get("Under Review", 0),
            assigned=counts.get("Assigned", 0),
            in_progress=counts.get("In Progress", 0),
            resolved=counts.get("Resolved", 0),
            rejected=counts.get("Rejected", 0),
            closed=counts.get("Closed", 0),
        )

    def list_filtered(
        self,
        db: Session,
        owner_id: str | None = None,
        status: str | None = None,
        category: str | None = None,
        state: str | None = None,
        district: str | None = None,
        search: str | None = None,
        page: int = 1,
        page_size: int = 10,
    ) -> tuple[list[GrievanceRecord], int]:
        query = db.query(GrievanceRecord)

        if owner_id is not None:
            query = query.filter(GrievanceRecord.owner_id == owner_id)
        if status and status.lower() != "all":
            query = query.filter(GrievanceRecord.current_status == status)
        if category and category.lower() != "all":
            query = query.filter(GrievanceRecord.category == category)
        if state and state.lower() != "all":
            query = query.filter(GrievanceRecord.state.ilike(f"%{state.strip()}%"))
        if district and district.lower() != "all":
            query = query.filter(GrievanceRecord.district.ilike(f"%{district.strip()}%"))
        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.filter(
                (GrievanceRecord.tracking_id.ilike(term))
                | (GrievanceRecord.subject.ilike(term))
                | (GrievanceRecord.category.ilike(term))
            )

        total = query.count()
        items = (
            query.order_by(GrievanceRecord.created_at.desc(), GrievanceRecord.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total


grievance_repository = GrievanceRepository()
