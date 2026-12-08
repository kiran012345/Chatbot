"""Grievance registration, attachment security, tracking, and admin management service."""

from pathlib import Path
import uuid
from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.database.grievance_repository import grievance_repository
from app.models.grievance_models import (
    GRIEVANCE_CATEGORIES,
    GRIEVANCE_STATUSES,
    AdminAssignRequest,
    AdminRemarkRequest,
    AdminStatusUpdateRequest,
    GrievanceAttachmentOut,
    GrievanceAttachmentRecord,
    GrievanceCreateRequest,
    GrievanceDetailOut,
    GrievanceHistoryOut,
    GrievanceHistoryRecord,
    GrievanceListResponse,
    GrievanceRecord,
    GrievanceStatsOut,
    GrievanceTrackingOut,
)
from app.services.grievance_ai_service import grievance_ai_service
from app.services.language_service import language_service
from app.services.notification_service import notification_service
from app.utils.auth import AuthPrincipal
from app.utils.config import get_settings
from app.utils.grievance_id_generator import generate_unique_tracking_id

ALLOWED_ATTACHMENT_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ATTACHMENT_STREAM_CHUNK = 512 * 1024  # 512 KB


class GrievanceServiceError(Exception):
    """Raised on grievance validation, authorization, or file errors."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class GrievanceService:
    """Business logic for citizen grievance submission, tracking, and admin triage."""

    @staticmethod
    def _sanitize_filename(filename: str | None) -> str:
        raw = Path(filename or "attachment").name
        safe = "".join(ch if ch.isalnum() or ch in "._- ()" else "_" for ch in raw).strip()
        return safe or "attachment"

    @staticmethod
    def _detect_valid_magic_mime(header: bytes, ext: str) -> str | None:
        if ext == ".pdf" and header.startswith(b"%PDF-"):
            return "application/pdf"
        if ext in (".jpg", ".jpeg") and header.startswith(b"\xff\xd8\xff"):
            return "image/jpeg"
        if ext == ".png" and header.startswith(b"\x89PNG\r\n\x1a\n"):
            return "image/png"
        return None

    def _safe_attachment_path(self, stored_filename: str) -> Path:
        settings = get_settings()
        base_dir = settings.grievance_attachments_dir.resolve()
        base_dir.mkdir(parents=True, exist_ok=True)
        target = (base_dir / stored_filename).resolve()
        if target.parent != base_dir:
            raise GrievanceServiceError("Invalid attachment storage path.", status_code=400)
        return target

    @staticmethod
    def _ensure_owner_or_admin(record: GrievanceRecord, principal: AuthPrincipal) -> None:
        if principal.role in ("admin", "super_admin"):
            return
        if record.owner_id != principal.subject:
            raise GrievanceServiceError(
                "Forbidden: you do not have permission to access this grievance.",
                status_code=403,
            )

    def submit_grievance(
        self,
        db: Session,
        payload: GrievanceCreateRequest,
        principal: AuthPrincipal,
    ) -> GrievanceDetailOut:
        if payload.category not in GRIEVANCE_CATEGORIES:
            raise GrievanceServiceError(
                f"Invalid grievance category '{payload.category}'.",
                status_code=400,
            )

        norm_lang = language_service.normalize_language_input(payload.preferred_language) or "en"
        if norm_lang == "auto":
            detected, uncertain = language_service.detect_script_language(payload.description)
            norm_lang = detected if (detected and not uncertain) else "en"

        tracking_id = generate_unique_tracking_id(db)

        # Non-blocking AI classification & advisory summary
        ai_result = grievance_ai_service.classify_grievance(
            subject=payload.subject.strip(),
            description=payload.description.strip(),
            preferred_language=norm_lang,
            state=payload.state.strip(),
        )

        record = GrievanceRecord(
            tracking_id=tracking_id,
            owner_id=principal.subject,
            subject=payload.subject.strip(),
            category=payload.category,
            society_name=payload.society_name.strip() if payload.society_name else None,
            state=payload.state.strip(),
            district=payload.district.strip(),
            village=payload.village.strip() if payload.village else None,
            description=payload.description.strip(),
            preferred_language=norm_lang,
            ai_summary=ai_result.short_summary,
            ai_suggested_category=ai_result.suggested_category,
            ai_suggested_department=ai_result.suggested_department,
            ai_relevant_topic=ai_result.relevant_topic,
            ai_confidence=ai_result.confidence,
            ai_missing_info=ai_result.missing_information,
            ai_translated_summary=ai_result.translated_summary,
            current_status="Submitted",
        )

        created = grievance_repository.create_with_initial_history(
            db=db,
            record=record,
            initial_remarks="Grievance registered successfully and queued for review.",
        )
        notification_service.notify_grievance_event(
            db=db,
            user_id=created.owner_id,
            grievance_id=created.id,
            tracking_id=created.tracking_id,
            event_key="submitted",
            status="Submitted",
            language=created.preferred_language,
        )
        return grievance_repository.to_detail(created, include_internal=False)

    def list_user_grievances(
        self,
        db: Session,
        principal: AuthPrincipal,
        status: str | None = None,
        category: str | None = None,
        search: str | None = None,
        page: int = 1,
        page_size: int = 10,
    ) -> GrievanceListResponse:
        owner_filter = None if principal.role in ("admin", "super_admin") else principal.subject
        items, total = grievance_repository.list_filtered(
            db=db,
            owner_id=owner_filter,
            status=status,
            category=category,
            search=search,
            page=page,
            page_size=page_size,
        )
        stats = grievance_repository.compute_stats(db, owner_id=owner_filter)
        return GrievanceListResponse(
            items=[grievance_repository.to_summary(r) for r in items],
            total=total,
            page=page,
            page_size=page_size,
            stats=stats,
        )

    def get_user_grievance_detail(
        self, db: Session, grievance_id: int, principal: AuthPrincipal
    ) -> GrievanceDetailOut:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)
        self._ensure_owner_or_admin(record, principal)
        return grievance_repository.to_detail(
            record, include_internal=(principal.role in ("admin", "super_admin"))
        )

    def get_user_grievance_history(
        self, db: Session, grievance_id: int, principal: AuthPrincipal
    ) -> list[GrievanceHistoryOut]:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)
        self._ensure_owner_or_admin(record, principal)
        include_internal = principal.role in ("admin", "super_admin")
        return [
            grievance_repository.to_history_out(h)
            for h in record.history
            if include_internal or h.visibility == "public"
        ]

    def track_by_id(
        self, db: Session, tracking_id: str, principal: AuthPrincipal | None
    ) -> GrievanceTrackingOut:
        record = grievance_repository.get_by_tracking_id(db, tracking_id)
        if not record:
            raise GrievanceServiceError(
                f"No grievance found with tracking ID '{tracking_id.strip().upper()}'.",
                status_code=404,
            )

        public_history = [
            grievance_repository.to_history_out(h)
            for h in record.history
            if h.visibility == "public"
        ]
        can_view_attachments = Boolean_owner_or_admin(record, principal)

        return GrievanceTrackingOut(
            id=record.id,
            tracking_id=record.tracking_id,
            subject=record.subject,
            category=record.category,
            state=record.state,
            district=record.district,
            preferred_language=record.preferred_language,
            current_status=record.current_status,
            assigned_department=record.assigned_department,
            assigned_officer=record.assigned_officer,
            resolution_remarks=record.resolution_remarks,
            created_at=record.created_at,
            updated_at=record.updated_at,
            latest_update=public_history[-1] if public_history else None,
            history=public_history,
            attachments=(
                [grievance_repository.to_attachment_out(a) for a in record.attachments]
                if can_view_attachments
                else []
            ),
            can_view_attachments=can_view_attachments,
        )

    async def upload_attachments(
        self,
        db: Session,
        grievance_id: int,
        files: list[UploadFile],
        principal: AuthPrincipal,
    ) -> list[GrievanceAttachmentOut]:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)
        self._ensure_owner_or_admin(record, principal)

        if not files:
            raise GrievanceServiceError("No attachment files were provided.", status_code=400)

        settings = get_settings()
        max_bytes = settings.max_grievance_attachment_mb * 1024 * 1024
        uploaded: list[GrievanceAttachmentOut] = []

        for file in files:
            original_name = self._sanitize_filename(file.filename)
            ext = Path(original_name).suffix.lower()
            if ext not in ALLOWED_ATTACHMENT_EXTENSIONS:
                raise GrievanceServiceError(
                    f"Unsupported attachment type '{original_name}'. Allowed types: PDF, JPG, JPEG, PNG.",
                    status_code=400,
                )

            stored_filename = f"{record.tracking_id}_{uuid.uuid4().hex[:12]}{ext}"
            target_path = self._safe_attachment_path(stored_filename)

            total_bytes = 0
            header_bytes = b""
            try:
                with open(target_path, "wb") as out:
                    while True:
                        chunk = await file.read(ATTACHMENT_STREAM_CHUNK)
                        if not chunk:
                            break
                        if not header_bytes:
                            header_bytes = chunk[:16]
                        total_bytes += len(chunk)
                        if total_bytes > max_bytes:
                            raise GrievanceServiceError(
                                f"Attachment '{original_name}' exceeds the {settings.max_grievance_attachment_mb} MB limit.",
                                status_code=413,
                            )
                        out.write(chunk)
            except GrievanceServiceError:
                target_path.unlink(missing_ok=True)
                raise
            except Exception as exc:
                target_path.unlink(missing_ok=True)
                raise GrievanceServiceError(
                    f"Failed to save attachment '{original_name}'."
                ) from exc
            finally:
                await file.close()

            if total_bytes == 0:
                target_path.unlink(missing_ok=True)
                raise GrievanceServiceError(
                    f"Attachment '{original_name}' is empty.", status_code=400
                )

            detected_mime = self._detect_valid_magic_mime(header_bytes, ext)
            if not detected_mime:
                target_path.unlink(missing_ok=True)
                raise GrievanceServiceError(
                    f"File '{original_name}' content does not match a valid PDF, JPG, or PNG file.",
                    status_code=400,
                )

            att_record = GrievanceAttachmentRecord(
                grievance_id=record.id,
                original_filename=original_name,
                stored_filename=stored_filename,
                file_type=detected_mime,
                file_size=total_bytes,
            )
            saved = grievance_repository.add_attachment(db, att_record)
            uploaded.append(grievance_repository.to_attachment_out(saved))

        return uploaded

    def get_attachment_file(
        self,
        db: Session,
        grievance_id: int,
        attachment_id: int,
        principal: AuthPrincipal,
    ) -> tuple[Path, str, str]:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)
        self._ensure_owner_or_admin(record, principal)

        att = grievance_repository.get_attachment(db, grievance_id, attachment_id)
        if not att:
            raise GrievanceServiceError("Attachment not found.", status_code=404)

        file_path = self._safe_attachment_path(att.stored_filename)
        if not file_path.exists():
            raise GrievanceServiceError("Attachment file missing on disk.", status_code=404)

        return file_path, att.original_filename, att.file_type

    # --- Admin Operations ---

    def admin_list_grievances(
        self,
        db: Session,
        status: str | None = None,
        category: str | None = None,
        state: str | None = None,
        district: str | None = None,
        search: str | None = None,
        page: int = 1,
        page_size: int = 15,
    ) -> GrievanceListResponse:
        items, total = grievance_repository.list_filtered(
            db=db,
            owner_id=None,
            status=status,
            category=category,
            state=state,
            district=district,
            search=search,
            page=page,
            page_size=page_size,
        )
        stats = grievance_repository.compute_stats(db, owner_id=None)
        return GrievanceListResponse(
            items=[grievance_repository.to_summary(r) for r in items],
            total=total,
            page=page,
            page_size=page_size,
            stats=stats,
        )

    def admin_get_detail(self, db: Session, grievance_id: int) -> GrievanceDetailOut:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)
        return grievance_repository.to_detail(record, include_internal=True)

    def admin_statistics(self, db: Session) -> GrievanceStatsOut:
        return grievance_repository.compute_stats(db, owner_id=None)

    def admin_update_status(
        self,
        db: Session,
        grievance_id: int,
        payload: AdminStatusUpdateRequest,
        admin_principal: AuthPrincipal,
    ) -> GrievanceDetailOut:
        if payload.new_status not in GRIEVANCE_STATUSES:
            raise GrievanceServiceError(
                f"Invalid status '{payload.new_status}'. Allowed: {', '.join(GRIEVANCE_STATUSES)}.",
                status_code=400,
            )

        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)

        previous_status = record.current_status
        record.current_status = payload.new_status
        if payload.resolution_remarks is not None:
            record.resolution_remarks = payload.resolution_remarks.strip() or None
        elif payload.new_status in ("Resolved", "Rejected", "Closed"):
            record.resolution_remarks = payload.remarks.strip()

        db.add(record)
        hist_entry = GrievanceHistoryRecord(
            grievance_id=record.id,
            previous_status=previous_status,
            new_status=payload.new_status,
            remarks=payload.remarks.strip(),
            updated_by=f"Admin ({admin_principal.subject})",
            visibility=payload.visibility,
        )
        db.add(hist_entry)
        db.commit()
        db.refresh(record)
        db.refresh(hist_entry)

        if payload.visibility == "public":
            ev_key = (
                "resolved"
                if payload.new_status == "Resolved"
                else "rejected"
                if payload.new_status == "Rejected"
                else "status_updated"
            )
            notification_service.notify_grievance_event(
                db=db,
                user_id=record.owner_id,
                grievance_id=record.id,
                tracking_id=record.tracking_id,
                event_key=ev_key,
                status=payload.new_status,
                language=record.preferred_language,
                extra_note=payload.remarks.strip(),
                history_id=hist_entry.id,
            )

        return grievance_repository.to_detail(record, include_internal=True)

    def admin_assign(
        self,
        db: Session,
        grievance_id: int,
        payload: AdminAssignRequest,
        admin_principal: AuthPrincipal,
    ) -> GrievanceDetailOut:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)

        previous_status = record.current_status
        record.assigned_department = payload.assigned_department.strip()
        record.assigned_officer = (
            payload.assigned_officer.strip() if payload.assigned_officer else None
        )
        if record.current_status in ("Submitted", "Under Review"):
            record.current_status = "Assigned"

        officer_note = f" ({record.assigned_officer})" if record.assigned_officer else ""
        remark_text = (
            payload.remarks.strip()
            if payload.remarks and payload.remarks.strip()
            else f"Assigned to {record.assigned_department}{officer_note}."
        )

        db.add(record)
        hist_entry = GrievanceHistoryRecord(
            grievance_id=record.id,
            previous_status=previous_status,
            new_status=record.current_status,
            remarks=remark_text,
            updated_by=f"Admin ({admin_principal.subject})",
            visibility="public",
        )
        db.add(hist_entry)
        db.commit()
        db.refresh(record)
        db.refresh(hist_entry)

        notification_service.notify_grievance_event(
            db=db,
            user_id=record.owner_id,
            grievance_id=record.id,
            tracking_id=record.tracking_id,
            event_key="assigned",
            status=record.current_status,
            language=record.preferred_language,
            extra_note=f"{record.assigned_department}{officer_note}",
            history_id=hist_entry.id,
        )

        return grievance_repository.to_detail(record, include_internal=True)

    def admin_add_remark(
        self,
        db: Session,
        grievance_id: int,
        payload: AdminRemarkRequest,
        admin_principal: AuthPrincipal,
    ) -> GrievanceDetailOut:
        record = grievance_repository.get_by_id(db, grievance_id)
        if not record:
            raise GrievanceServiceError("Grievance not found.", status_code=404)

        hist_entry = grievance_repository.add_history(
            db,
            GrievanceHistoryRecord(
                grievance_id=record.id,
                previous_status=record.current_status,
                new_status=record.current_status,
                remarks=payload.remarks.strip(),
                updated_by=f"Admin ({admin_principal.subject})",
                visibility=payload.visibility,
            ),
        )
        if payload.visibility == "public":
            notification_service.notify_grievance_event(
                db=db,
                user_id=record.owner_id,
                grievance_id=record.id,
                tracking_id=record.tracking_id,
                event_key="status_updated",
                status=record.current_status,
                language=record.preferred_language,
                extra_note=payload.remarks.strip(),
                history_id=hist_entry.id,
            )
        db.refresh(record)
        return grievance_repository.to_detail(record, include_internal=True)


def Boolean_owner_or_admin(record: GrievanceRecord, principal: AuthPrincipal | None) -> bool:
    if principal is None:
        return False
    return principal.role in ("admin", "super_admin") or record.owner_id == principal.subject


grievance_service = GrievanceService()
