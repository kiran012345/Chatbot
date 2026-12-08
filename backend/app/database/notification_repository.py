"""SQLite repository for notifications, user preferences, and announcements."""

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.database.connection import Base, engine
from app.models.notification_models import (
    AnnouncementOut,
    AnnouncementRecord,
    NotificationOut,
    NotificationPreferenceRecord,
    NotificationPreferencesOut,
    NotificationRecord,
)
from app.utils.config import get_settings


def init_notification_tables() -> None:
    """Create notification & announcement tables safely without altering existing data."""
    Base.metadata.create_all(bind=engine)


class NotificationRepository:
    """Data access helpers for user notifications, preferences, and announcements."""

    @staticmethod
    def to_notification_out(rec: NotificationRecord) -> NotificationOut:
        return NotificationOut(
            id=rec.id,
            user_id=rec.user_id,
            title=rec.title,
            message=rec.message,
            category=rec.category,
            priority=rec.priority,
            related_type=rec.related_type,
            related_id=rec.related_id,
            action_url=rec.action_url,
            language=rec.language,
            original_title=rec.original_title,
            original_message=rec.original_message,
            is_read=rec.is_read,
            created_at=rec.created_at,
        )

    @staticmethod
    def to_preferences_out(rec: NotificationPreferenceRecord) -> NotificationPreferencesOut:
        settings = get_settings()
        return NotificationPreferencesOut(
            grievance_updates=rec.grievance_updates,
            scheme_alerts=rec.scheme_alerts,
            announcements=rec.announcements,
            legal_updates=rec.legal_updates,
            platform_updates=rec.platform_updates,
            email_enabled=rec.email_enabled,
            verified_email=rec.verified_email,
            email_verified=rec.email_verified,
            smtp_configured=settings.is_smtp_configured,
            updated_at=rec.updated_at,
        )

    @staticmethod
    def to_announcement_out(rec: AnnouncementRecord) -> AnnouncementOut:
        return AnnouncementOut(
            id=rec.id,
            title=rec.title,
            description=rec.description,
            category=rec.category,
            priority=rec.priority,
            target_audience=rec.target_audience,
            target_state=rec.target_state,
            target_district=rec.target_district,
            language=rec.language,
            official_source_url=rec.official_source_url,
            publication_status=rec.publication_status,
            scheduled_for=rec.scheduled_for,
            published_at=rec.published_at,
            created_at=rec.created_at,
            updated_at=rec.updated_at,
        )

    def get_or_create_preferences(
        self, db: Session, user_id: str
    ) -> NotificationPreferenceRecord:
        pref = (
            db.query(NotificationPreferenceRecord)
            .filter(NotificationPreferenceRecord.user_id == user_id)
            .first()
        )
        if not pref:
            pref = NotificationPreferenceRecord(user_id=user_id)
            db.add(pref)
            db.commit()
            db.refresh(pref)
        return pref

    def create_notification_if_new(
        self, db: Session, record: NotificationRecord
    ) -> tuple[NotificationRecord, bool]:
        if record.dedup_key:
            existing = (
                db.query(NotificationRecord)
                .filter(
                    NotificationRecord.user_id == record.user_id,
                    NotificationRecord.dedup_key == record.dedup_key,
                )
                .first()
            )
            if existing:
                return existing, False

        db.add(record)
        db.commit()
        db.refresh(record)
        return record, True

    def list_for_user(
        self,
        db: Session,
        user_id: str,
        filter_mode: str = "All",
        page: int = 1,
        page_size: int = 15,
    ) -> tuple[list[NotificationRecord], int, int]:
        base_q = db.query(NotificationRecord).filter(NotificationRecord.user_id == user_id)
        unread_count = base_q.filter(NotificationRecord.is_read.is_(False)).count()

        q = base_q
        mode = (filter_mode or "All").strip()
        if mode == "Unread":
            q = q.filter(NotificationRecord.is_read.is_(False))
        elif mode in ("Grievances", "Schemes", "Announcements", "Legal", "Platform"):
            q = q.filter(NotificationRecord.category == mode)

        total = q.count()
        items = (
            q.order_by(NotificationRecord.created_at.desc(), NotificationRecord.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total, unread_count

    def get_unread_count(self, db: Session, user_id: str) -> int:
        return (
            db.query(NotificationRecord)
            .filter(
                NotificationRecord.user_id == user_id,
                NotificationRecord.is_read.is_(False),
            )
            .count()
        )

    def get_user_notification(
        self, db: Session, user_id: str, notification_id: int
    ) -> NotificationRecord | None:
        return (
            db.query(NotificationRecord)
            .filter(
                NotificationRecord.id == notification_id,
                NotificationRecord.user_id == user_id,
            )
            .first()
        )

    def mark_read(self, db: Session, rec: NotificationRecord) -> NotificationRecord:
        rec.is_read = True
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    def mark_all_read(self, db: Session, user_id: str) -> int:
        updated = (
            db.query(NotificationRecord)
            .filter(
                NotificationRecord.user_id == user_id,
                NotificationRecord.is_read.is_(False),
            )
            .update({NotificationRecord.is_read: True}, synchronize_session=False)
        )
        db.commit()
        return int(updated or 0)

    def delete_notification(self, db: Session, rec: NotificationRecord) -> None:
        db.delete(rec)
        db.commit()

    def list_known_user_ids(self, db: Session) -> list[str]:
        rows = db.query(NotificationPreferenceRecord.user_id).all()
        return [r[0] for r in rows]

    # --- Announcements ---

    def promote_due_scheduled_announcements(self, db: Session) -> list[AnnouncementRecord]:
        now = datetime.now(timezone.utc)
        due = (
            db.query(AnnouncementRecord)
            .filter(
                AnnouncementRecord.publication_status == "scheduled",
                AnnouncementRecord.scheduled_for.isnot(None),
                AnnouncementRecord.scheduled_for <= now,
            )
            .all()
        )
        if not due:
            return []
        for item in due:
            item.publication_status = "published"
            item.published_at = item.published_at or now
            db.add(item)
        db.commit()
        return due

    def list_announcements(
        self,
        db: Session,
        published_only: bool = True,
        category: str | None = None,
        audience: str | None = None,
        state: str | None = None,
        page: int = 1,
        page_size: int = 15,
    ) -> tuple[list[AnnouncementRecord], int]:
        self.promote_due_scheduled_announcements(db)
        q = db.query(AnnouncementRecord)
        if published_only:
            q = q.filter(AnnouncementRecord.publication_status == "published")
        if category and category.lower() != "all":
            q = q.filter(AnnouncementRecord.category == category)
        if audience and audience.lower() != "all":
            q = q.filter(AnnouncementRecord.target_audience == audience)
        if state and state.lower() != "all":
            q = q.filter(
                (AnnouncementRecord.target_state.is_(None))
                | (AnnouncementRecord.target_state == "")
                | (AnnouncementRecord.target_state.ilike(f"%{state.strip()}%"))
            )

        total = q.count()
        items = (
            q.order_by(
                AnnouncementRecord.published_at.desc(),
                AnnouncementRecord.created_at.desc(),
                AnnouncementRecord.id.desc(),
            )
            .offset((page - 1) * page_size)
            .limit(page_size)
            .all()
        )
        return items, total

    def get_announcement(self, db: Session, announcement_id: int) -> AnnouncementRecord | None:
        self.promote_due_scheduled_announcements(db)
        return (
            db.query(AnnouncementRecord)
            .filter(AnnouncementRecord.id == announcement_id)
            .first()
        )


notification_repository = NotificationRepository()
