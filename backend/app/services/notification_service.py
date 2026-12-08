"""Notification management service: creation, scheme/announcement sync, preferences, and WebSocket push."""

from sqlalchemy.orm import Session

from app.database.notification_repository import notification_repository
from app.database.scheme_repository import scheme_repository
from app.models.notification_models import (
    NOTIFICATION_PRIORITIES,
    NotificationListResponse,
    NotificationOut,
    NotificationPreferencesOut,
    NotificationPreferencesUpdateRequest,
    NotificationRecord,
)
from app.services.email_service import email_service
from app.services.language_service import language_service
from app.services.notification_translation_service import notification_translation_service
from app.services.ws_manager import ws_manager


class NotificationServiceError(Exception):
    """Raised on notification validation or permission failures."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class NotificationService:
    """Orchestrates persistent user notifications, preferences, scheme alerts, and WebSocket push."""

    @staticmethod
    def _is_category_enabled(pref, category: str, is_essential_grievance: bool = False) -> bool:
        if category == "Grievances":
            return True if is_essential_grievance else pref.grievance_updates
        if category == "Schemes":
            return pref.scheme_alerts
        if category == "Announcements":
            return pref.announcements
        if category == "Legal":
            return pref.legal_updates
        if category == "Platform":
            return pref.platform_updates
        return True

    def create_user_notification(
        self,
        db: Session,
        user_id: str,
        title: str,
        message: str,
        category: str,
        priority: str = "Normal",
        related_type: str | None = None,
        related_id: str | None = None,
        action_url: str | None = None,
        language: str = "en",
        original_title: str | None = None,
        original_message: str | None = None,
        dedup_key: str | None = None,
        is_essential_grievance: bool = False,
        push_ws: bool = True,
    ) -> NotificationOut | None:
        """Persist a notification for user_id if allowed and non-duplicate, then push over WS."""
        pref = notification_repository.get_or_create_preferences(db, user_id)
        if not self._is_category_enabled(pref, category, is_essential_grievance=is_essential_grievance):
            return None

        safe_priority = priority if priority in NOTIFICATION_PRIORITIES else "Normal"
        orig_t = original_title or title
        orig_m = original_message or message

        rec = NotificationRecord(
            user_id=user_id,
            title=title[:255],
            message=message,
            category=category,
            priority=safe_priority,
            related_type=related_type,
            related_id=related_id,
            action_url=action_url,
            language=language,
            original_title=orig_t[:255],
            original_message=orig_m,
            dedup_key=dedup_key,
            is_read=False,
        )
        saved, created = notification_repository.create_notification_if_new(db, rec)
        out = notification_repository.to_notification_out(saved)

        if created:
            unread = notification_repository.get_unread_count(db, user_id)
            if push_ws:
                ws_manager.dispatch_to_user_threadsafe(
                    user_id,
                    {
                        "type": "notification",
                        "notification": out.model_dump(mode="json"),
                        "unread_count": unread,
                    },
                )
            email_service.send_notification_email(
                to_email=pref.verified_email,
                email_verified=pref.email_verified,
                email_enabled=pref.email_enabled,
                subject=f"[Cooperative Connect] {out.title}",
                body=f"{out.message}\n\nOpen in portal: {out.action_url or '/notifications'}",
            )
        return out

    def notify_grievance_event(
        self,
        db: Session,
        user_id: str,
        grievance_id: int,
        tracking_id: str,
        event_key: str,
        status: str,
        language: str = "en",
        extra_note: str = "",
        history_id: int | None = None,
    ) -> NotificationOut | None:
        """Generate a real-time localized grievance lifecycle notification for the owner."""
        title, msg, orig_t, orig_m = notification_translation_service.build_grievance_message(
            event_key=event_key,
            tracking_id=tracking_id,
            status=status,
            language=language,
            extra_note=extra_note,
        )
        priority = "Important" if status in ("Resolved", "Rejected") else "Normal"
        dedup = f"GRV-{tracking_id}-{event_key}-{history_id or status}"

        return self.create_user_notification(
            db=db,
            user_id=user_id,
            title=title,
            message=msg,
            category="Grievances",
            priority=priority,
            related_type="grievance",
            related_id=str(grievance_id),
            action_url=f"/grievances/{grievance_id}",
            language=language,
            original_title=orig_t,
            original_message=orig_m,
            dedup_key=dedup,
            is_essential_grievance=True,
        )

    def broadcast_knowledge_base_update(
        self,
        db: Session,
        document_id: str,
        document_name: str,
        category: str,
    ) -> None:
        """Notify active users when a new official legal/scheme document is indexed in RAG."""
        user_ids = notification_repository.list_known_user_ids(db)
        for uid in user_ids:
            self.create_user_notification(
                db=db,
                user_id=uid,
                title=f"New Knowledge Base Document: {document_name}",
                message=(
                    f"An official {category} document '{document_name}' ({document_id}) "
                    "has been indexed into the RAG knowledge base."
                ),
                category="Legal",
                priority="Normal",
                related_type="document",
                related_id=document_id,
                action_url="/knowledge-base",
                language="en",
                dedup_key=f"DOC-INDEXED-{document_id}",
            )

    def sync_verified_scheme_and_announcement_alerts(self, db: Session, user_id: str) -> None:
        """Ensure user receives deduplicated alerts for verified schemes & published announcements."""
        pref = notification_repository.get_or_create_preferences(db, user_id)

        if pref.scheme_alerts:
            schemes = scheme_repository.list_schemes(db)
            # Surface key verified schemes (PM-KISAN, PMFBY, AIF, PACS Modernization) without inventing deadlines
            for scheme in schemes[:4]:
                if scheme.verification_status != "verified":
                    continue
                self.create_user_notification(
                    db=db,
                    user_id=user_id,
                    title=f"Verified Scheme Guide: {scheme.short_name}",
                    message=(
                        f"{scheme.short_description} Department: {scheme.department}. "
                        f"Last verified: {scheme.last_verified_date}. Official portal: {scheme.official_portal_url}"
                    ),
                    category="Schemes",
                    priority="Normal",
                    related_type="scheme",
                    related_id=scheme.scheme_id,
                    action_url=f"/schemes/{scheme.scheme_id}",
                    language="en",
                    dedup_key=f"SCHEME-{scheme.scheme_id}-{scheme.last_verified_date}",
                    push_ws=False,
                )

        if pref.announcements:
            published_items, _ = notification_repository.list_announcements(
                db, published_only=True, page=1, page_size=20
            )
            for ann in published_items:
                self.create_user_notification(
                    db=db,
                    user_id=user_id,
                    title=ann.title,
                    message=ann.description[:300] + ("..." if len(ann.description) > 300 else ""),
                    category="Announcements",
                    priority=ann.priority,
                    related_type="announcement",
                    related_id=str(ann.id),
                    action_url="/announcements",
                    language=ann.language,
                    dedup_key=f"ANN-{ann.id}",
                    push_ws=False,
                )

    def list_notifications(
        self,
        db: Session,
        user_id: str,
        filter_mode: str = "All",
        language: str | None = None,
        page: int = 1,
        page_size: int = 15,
    ) -> NotificationListResponse:
        self.sync_verified_scheme_and_announcement_alerts(db, user_id)
        items, total, unread = notification_repository.list_for_user(
            db=db,
            user_id=user_id,
            filter_mode=filter_mode,
            page=page,
            page_size=page_size,
        )

        norm_lang = (
            language_service.normalize_language_input(language) if language else None
        )
        if norm_lang == "auto":
            norm_lang = None

        out_items: list[NotificationOut] = []
        for rec in items:
            out = notification_repository.to_notification_out(rec)
            if norm_lang and norm_lang != out.language:
                if rec.related_type == "grievance" and norm_lang == "en":
                    out.title = rec.original_title
                    out.message = rec.original_message
                    out.language = "en"
                elif rec.related_type != "grievance":
                    t_title, t_msg = notification_translation_service.translate_notification_text(
                        rec.original_title, rec.original_message, norm_lang
                    )
                    out.title = t_title
                    out.message = t_msg
                    out.language = norm_lang
            out_items.append(out)

        return NotificationListResponse(
            items=out_items,
            total=total,
            unread_count=unread,
            page=page,
            page_size=page_size,
        )

    def get_unread_count(self, db: Session, user_id: str) -> int:
        self.sync_verified_scheme_and_announcement_alerts(db, user_id)
        return notification_repository.get_unread_count(db, user_id)

    def mark_read(self, db: Session, user_id: str, notification_id: int) -> NotificationOut:
        rec = notification_repository.get_user_notification(db, user_id, notification_id)
        if not rec:
            raise NotificationServiceError("Notification not found.", status_code=404)
        updated = notification_repository.mark_read(db, rec)
        return notification_repository.to_notification_out(updated)

    def mark_all_read(self, db: Session, user_id: str) -> int:
        return notification_repository.mark_all_read(db, user_id)

    def delete_notification(self, db: Session, user_id: str, notification_id: int) -> None:
        rec = notification_repository.get_user_notification(db, user_id, notification_id)
        if not rec:
            raise NotificationServiceError("Notification not found.", status_code=404)
        notification_repository.delete_notification(db, rec)

    def get_preferences(self, db: Session, user_id: str) -> NotificationPreferencesOut:
        pref = notification_repository.get_or_create_preferences(db, user_id)
        return notification_repository.to_preferences_out(pref)

    def update_preferences(
        self,
        db: Session,
        user_id: str,
        payload: NotificationPreferencesUpdateRequest,
    ) -> NotificationPreferencesOut:
        pref = notification_repository.get_or_create_preferences(db, user_id)
        # Essential grievance updates remain enabled in-app as required
        pref.grievance_updates = True if not payload.grievance_updates else payload.grievance_updates
        pref.scheme_alerts = payload.scheme_alerts
        pref.announcements = payload.announcements
        pref.legal_updates = payload.legal_updates
        pref.platform_updates = payload.platform_updates

        email_clean = (payload.verified_email or "").strip() or None
        pref.verified_email = email_clean
        # Only enable email if user provided a valid-looking email (verification flag stays explicit)
        pref.email_enabled = bool(payload.email_enabled and email_clean and pref.email_verified)

        db.add(pref)
        db.commit()
        db.refresh(pref)
        return notification_repository.to_preferences_out(pref)


notification_service = NotificationService()
