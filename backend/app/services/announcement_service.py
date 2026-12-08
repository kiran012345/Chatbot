"""Announcements management service for citizens and administrators."""

from datetime import datetime, timezone
from sqlalchemy.orm import Session

from app.database.notification_repository import notification_repository
from app.models.notification_models import (
    ANNOUNCEMENT_AUDIENCES,
    NOTIFICATION_PRIORITIES,
    AnnouncementCreateRequest,
    AnnouncementListResponse,
    AnnouncementOut,
    AnnouncementRecord,
    AnnouncementUpdateRequest,
)
from app.services.notification_service import notification_service


class AnnouncementServiceError(Exception):
    """Raised on announcement validation or lookup errors."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class AnnouncementService:
    """Admin announcement creation/editing/publishing and public published feed."""

    def list_published(
        self,
        db: Session,
        category: str | None = None,
        audience: str | None = None,
        state: str | None = None,
        page: int = 1,
        page_size: int = 15,
    ) -> AnnouncementListResponse:
        items, total = notification_repository.list_announcements(
            db=db,
            published_only=True,
            category=category,
            audience=audience,
            state=state,
            page=page,
            page_size=page_size,
        )
        return AnnouncementListResponse(
            items=[notification_repository.to_announcement_out(a) for a in items],
            total=total,
            page=page,
            page_size=page_size,
        )

    def get_published_detail(self, db: Session, announcement_id: int) -> AnnouncementOut:
        rec = notification_repository.get_announcement(db, announcement_id)
        if not rec or rec.publication_status != "published":
            raise AnnouncementServiceError("Announcement not found.", status_code=404)
        return notification_repository.to_announcement_out(rec)

    # --- Admin Operations ---

    def admin_list(
        self, db: Session, page: int = 1, page_size: int = 20
    ) -> AnnouncementListResponse:
        items, total = notification_repository.list_announcements(
            db=db, published_only=False, page=page, page_size=page_size
        )
        return AnnouncementListResponse(
            items=[notification_repository.to_announcement_out(a) for a in items],
            total=total,
            page=page,
            page_size=page_size,
        )

    def admin_create(
        self, db: Session, payload: AnnouncementCreateRequest
    ) -> AnnouncementOut:
        if payload.priority not in NOTIFICATION_PRIORITIES:
            raise AnnouncementServiceError(
                f"Invalid priority '{payload.priority}'.", status_code=400
            )
        if payload.target_audience not in ANNOUNCEMENT_AUDIENCES:
            raise AnnouncementServiceError(
                f"Invalid target audience '{payload.target_audience}'.", status_code=400
            )

        status = "scheduled" if payload.scheduled_for else "draft"
        rec = AnnouncementRecord(
            title=payload.title.strip(),
            description=payload.description.strip(),
            category=payload.category.strip() or "Cooperative Governance",
            priority=payload.priority,
            target_audience=payload.target_audience,
            target_state=payload.target_state.strip() if payload.target_state else None,
            target_district=payload.target_district.strip() if payload.target_district else None,
            language=payload.language.strip() or "en",
            official_source_url=payload.official_source_url,
            publication_status=status,
            scheduled_for=payload.scheduled_for,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return notification_repository.to_announcement_out(rec)

    def admin_edit(
        self, db: Session, announcement_id: int, payload: AnnouncementUpdateRequest
    ) -> AnnouncementOut:
        rec = notification_repository.get_announcement(db, announcement_id)
        if not rec:
            raise AnnouncementServiceError("Announcement not found.", status_code=404)

        if payload.title is not None:
            rec.title = payload.title.strip()
        if payload.description is not None:
            rec.description = payload.description.strip()
        if payload.category is not None:
            rec.category = payload.category.strip()
        if payload.priority is not None:
            if payload.priority not in NOTIFICATION_PRIORITIES:
                raise AnnouncementServiceError("Invalid priority.", status_code=400)
            rec.priority = payload.priority
        if payload.target_audience is not None:
            if payload.target_audience not in ANNOUNCEMENT_AUDIENCES:
                raise AnnouncementServiceError("Invalid target audience.", status_code=400)
            rec.target_audience = payload.target_audience
        if payload.target_state is not None:
            rec.target_state = payload.target_state.strip() or None
        if payload.target_district is not None:
            rec.target_district = payload.target_district.strip() or None
        if payload.language is not None:
            rec.language = payload.language.strip() or "en"
        if payload.official_source_url is not None:
            rec.official_source_url = payload.official_source_url
        if payload.scheduled_for is not None:
            rec.scheduled_for = payload.scheduled_for
            if rec.publication_status == "draft":
                rec.publication_status = "scheduled"

        db.add(rec)
        db.commit()
        db.refresh(rec)
        return notification_repository.to_announcement_out(rec)

    def admin_publish(self, db: Session, announcement_id: int) -> AnnouncementOut:
        rec = notification_repository.get_announcement(db, announcement_id)
        if not rec:
            raise AnnouncementServiceError("Announcement not found.", status_code=404)

        rec.publication_status = "published"
        rec.published_at = rec.published_at or datetime.now(timezone.utc)
        db.add(rec)
        db.commit()
        db.refresh(rec)

        # Push real-time notification to active known users
        for uid in notification_repository.list_known_user_ids(db):
            notification_service.create_user_notification(
                db=db,
                user_id=uid,
                title=rec.title,
                message=rec.description[:300] + ("..." if len(rec.description) > 300 else ""),
                category="Announcements",
                priority=rec.priority,
                related_type="announcement",
                related_id=str(rec.id),
                action_url="/announcements",
                language=rec.language,
                dedup_key=f"ANN-{rec.id}",
            )

        return notification_repository.to_announcement_out(rec)

    def admin_archive(self, db: Session, announcement_id: int) -> AnnouncementOut:
        rec = notification_repository.get_announcement(db, announcement_id)
        if not rec:
            raise AnnouncementServiceError("Announcement not found.", status_code=404)
        rec.publication_status = "archived"
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return notification_repository.to_announcement_out(rec)


announcement_service = AnnouncementService()
