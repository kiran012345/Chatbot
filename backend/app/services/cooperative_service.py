"""Cooperative Society Directory details, document security, and admin CRUD + verification service."""

from datetime import datetime, timezone
from pathlib import Path
import uuid
from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.database.cooperative_repository import cooperative_repository
from app.database.legal_repository import legal_repository
from app.database.scheme_repository import scheme_repository
from app.models.cooperative_models import (
    COOPERATIVE_CATEGORIES,
    VERIFICATION_STATUSES,
    CooperativeAuditLogOut,
    CooperativeCreateRequest,
    CooperativeDetailOut,
    CooperativeDocumentOut,
    CooperativeDocumentRecord,
    CooperativeServiceItemOut,
    CooperativeServiceRecord,
    CooperativeServicesBulkRequest,
    CooperativeSocietyRecord,
    CooperativeSummaryOut,
    CooperativeUpdateRequest,
    CooperativeVerificationUpdateRequest,
)
from app.services.cooperative_search_service import to_summary_out
from app.services.embedding_service import EmbeddingServiceError
from app.services.retrieval_service import retrieval_service
from app.utils.auth import AuthPrincipal
from app.utils.config import get_settings

ALLOWED_DOC_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
DOC_STREAM_CHUNK = 512 * 1024


class CooperativeServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class CooperativeService:
    """Business logic for directory details, document safety, admin edits, verification, and audit logs."""

    @staticmethod
    def _sanitize_filename(filename: str | None) -> str:
        raw = Path(filename or "document").name
        safe = "".join(ch if ch.isalnum() or ch in "._- ()" else "_" for ch in raw).strip()
        return safe or "document"

    @staticmethod
    def _detect_magic_mime(header: bytes, ext: str) -> str | None:
        if ext == ".pdf" and header.startswith(b"%PDF-"):
            return "application/pdf"
        if ext in (".jpg", ".jpeg") and header.startswith(b"\xff\xd8\xff"):
            return "image/jpeg"
        if ext == ".png" and header.startswith(b"\x89PNG\r\n\x1a\n"):
            return "image/png"
        return None

    @staticmethod
    def _safe_doc_path(stored_filename: str) -> Path:
        settings = get_settings()
        base = settings.cooperative_docs_dir.resolve()
        target = (base / Path(stored_filename).name).resolve()
        if target.parent != base:
            raise CooperativeServiceError("Invalid document storage path.", status_code=400)
        return target

    def get_society_detail(
        self,
        db: Session,
        society_id: int,
        allow_archived: bool = False,
    ) -> CooperativeDetailOut:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec or (rec.is_archived and not allow_archived):
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)

        summary = to_summary_out(rec)

        # Link existing legal topics and relevant government schemes
        legal_topics = [
            {"topic_id": t.topic_id, "title": t.title}
            for t in legal_repository.list_topics(db)[:4]
        ]

        all_schemes = scheme_repository.list_schemes(db)
        matched_schemes = []
        stype_low = rec.society_type.lower()
        for sch in all_schemes:
            text_blob = f"{sch.name} {sch.category} {sch.short_description}".lower()
            if (
                ("pacs" in stype_low and ("kcc" in text_blob or "credit" in text_blob or "pacs" in text_blob))
                or ("dairy" in stype_low and ("dairy" in text_blob or "animal" in text_blob or "aif" in text_blob))
                or ("fpo" in stype_low or "producer" in stype_low or "marketing" in stype_low)
                or len(matched_schemes) < 2
            ):
                matched_schemes.append(
                    {
                        "scheme_id": sch.scheme_id,
                        "name": sch.name,
                        "category": sch.category,
                    }
                )
            if len(matched_schemes) >= 3:
                break

        rag_excerpts: list[dict] = []
        try:
            hits = retrieval_service.retrieve(
                f"{rec.society_type} cooperative society {rec.state} governance membership",
                top_k=2,
            )
            rag_excerpts = [
                {
                    "document_id": h.document_id,
                    "document_name": h.document_name,
                    "page": h.page,
                    "similarity": h.similarity,
                    "text": h.text[:350],
                }
                for h in hits
            ]
        except EmbeddingServiceError:
            rag_excerpts = []

        public_docs = [
            CooperativeDocumentOut(
                id=d.id,
                society_id=d.society_id,
                document_name=d.document_name,
                file_type=d.file_type,
                is_public=d.is_public,
                uploaded_at=d.uploaded_at,
            )
            for d in (rec.documents or [])
            if d.is_public or allow_archived
        ]

        return CooperativeDetailOut(
            **summary.model_dump(),
            membership_info=rec.membership_info or {},
            documents=public_docs,
            related_legal_topics=legal_topics,
            related_schemes=matched_schemes,
            rag_excerpts=rag_excerpts,
        )

    def get_services(self, db: Session, society_id: int) -> list[CooperativeServiceItemOut]:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec or rec.is_archived:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)
        return [
            CooperativeServiceItemOut(
                id=s.id,
                society_id=s.society_id,
                service_name=s.service_name,
                service_description=s.service_description,
            )
            for s in (rec.services or [])
        ]

    def get_public_documents(self, db: Session, society_id: int) -> list[CooperativeDocumentOut]:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec or rec.is_archived:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)
        return [
            CooperativeDocumentOut(
                id=d.id,
                society_id=d.society_id,
                document_name=d.document_name,
                file_type=d.file_type,
                is_public=d.is_public,
                uploaded_at=d.uploaded_at,
            )
            for d in (rec.documents or [])
            if d.is_public
        ]

    def get_document_file(
        self,
        db: Session,
        society_id: int,
        document_id: int,
        allow_private: bool = False,
    ) -> tuple[Path, str, str]:
        doc = cooperative_repository.get_document(db, society_id, document_id)
        if not doc or (not doc.is_public and not allow_private):
            raise CooperativeServiceError("Document not found.", status_code=404)
        path = self._safe_doc_path(doc.stored_filename)
        if not path.exists():
            raise CooperativeServiceError("Stored document file is unavailable.", status_code=404)
        return path, doc.document_name, doc.file_type

    # --- Admin Management Methods ---

    def admin_create_society(
        self,
        db: Session,
        payload: CooperativeCreateRequest,
        admin: AuthPrincipal,
    ) -> CooperativeSummaryOut:
        if payload.society_type not in COOPERATIVE_CATEGORIES:
            raise CooperativeServiceError(
                f"Invalid society category '{payload.society_type}'.",
                status_code=400,
            )

        # Coordinates must be provided as a valid pair or omitted cleanly
        lat, lon = payload.latitude, payload.longitude
        if (lat is None) != (lon is None):
            raise CooperativeServiceError(
                "Both latitude and longitude must be provided together when setting map coordinates.",
                status_code=400,
            )

        rec = CooperativeSocietyRecord(
            society_name=payload.society_name.strip(),
            society_type=payload.society_type,
            registration_number=payload.registration_number.strip() if payload.registration_number else None,
            registration_date=payload.registration_date.strip() if payload.registration_date else None,
            registration_status=payload.registration_status.strip(),
            state=payload.state.strip(),
            district=payload.district.strip(),
            location=payload.location.strip() if payload.location else None,
            address=payload.address.strip() if payload.address else None,
            latitude=lat,
            longitude=lon,
            phone=payload.phone.strip() if payload.phone else None,
            email=payload.email.strip() if payload.email else None,
            website=payload.website.strip() if payload.website else None,
            description=payload.description.strip(),
            descriptions_i18n=payload.descriptions_i18n or {},
            membership_info=payload.membership_info or {},
            official_source=payload.official_source.strip() if payload.official_source else "Administrator Directory Entry",
            last_verified_date=payload.last_verified_date.strip() if payload.last_verified_date else None,
            verification_status="Unverified",
            is_demo_record=payload.is_demo_record,
        )
        created = cooperative_repository.create(db, rec)

        if payload.services:
            cooperative_repository.replace_services(
                db,
                created.id,
                [(s.service_name, s.service_description) for s in payload.services],
                replace=True,
            )

        cooperative_repository.add_audit_log(
            db,
            society_id=created.id,
            action="created",
            changed_by=admin.subject,
            change_summary=f"Created cooperative directory record '{created.society_name}' ({created.society_type}).",
        )
        db.refresh(created)
        return to_summary_out(created)

    def admin_update_society(
        self,
        db: Session,
        society_id: int,
        payload: CooperativeUpdateRequest,
        admin: AuthPrincipal,
    ) -> CooperativeSummaryOut:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)

        updates = payload.model_dump(exclude_unset=True)
        if "society_type" in updates and updates["society_type"] not in COOPERATIVE_CATEGORIES:
            raise CooperativeServiceError("Invalid cooperative category.", status_code=400)

        new_lat = updates.get("latitude", rec.latitude)
        new_lon = updates.get("longitude", rec.longitude)
        if (new_lat is None) != (new_lon is None):
            raise CooperativeServiceError(
                "Both latitude and longitude must be set together.",
                status_code=400,
            )

        changed_fields: list[str] = []
        for field_name, val in updates.items():
            if isinstance(val, str):
                val = val.strip() or None if field_name in (
                    "registration_number", "registration_date", "location", "address",
                    "phone", "email", "website", "official_source", "last_verified_date"
                ) else val.strip()
            setattr(rec, field_name, val)
            changed_fields.append(field_name)

        saved = cooperative_repository.save(db, rec)
        cooperative_repository.add_audit_log(
            db,
            society_id=saved.id,
            action="archived" if updates.get("is_archived") else "updated",
            changed_by=admin.subject,
            change_summary=f"Updated fields: {', '.join(changed_fields) or 'none'}.",
        )
        return to_summary_out(saved)

    def admin_update_verification(
        self,
        db: Session,
        society_id: int,
        payload: CooperativeVerificationUpdateRequest,
        admin: AuthPrincipal,
    ) -> CooperativeSummaryOut:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)

        if payload.verification_status not in VERIFICATION_STATUSES:
            raise CooperativeServiceError("Invalid verification status.", status_code=400)

        old_status = rec.verification_status
        rec.verification_status = payload.verification_status
        if payload.registration_status:
            rec.registration_status = payload.registration_status.strip()
        if payload.official_source:
            rec.official_source = payload.official_source.strip()
        if payload.last_verified_date:
            rec.last_verified_date = payload.last_verified_date.strip()

        if payload.verification_status == "Verified":
            rec.verified_by = admin.subject
            rec.verified_at = datetime.now(timezone.utc)
            if not rec.last_verified_date:
                rec.last_verified_date = datetime.now(timezone.utc).date().isoformat()
            rec.is_demo_record = False
        elif payload.verification_status in ("Unverified", "Rejected"):
            rec.verified_by = None
            rec.verified_at = None

        saved = cooperative_repository.save(db, rec)
        note_suffix = f" ({payload.note.strip()})" if payload.note.strip() else ""
        cooperative_repository.add_audit_log(
            db,
            society_id=saved.id,
            action="verification_updated",
            changed_by=admin.subject,
            change_summary=f"Verification status changed: {old_status} -> {saved.verification_status}{note_suffix}.",
        )
        return to_summary_out(saved)

    def admin_update_services(
        self,
        db: Session,
        society_id: int,
        payload: CooperativeServicesBulkRequest,
        admin: AuthPrincipal,
    ) -> list[CooperativeServiceItemOut]:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)

        items = cooperative_repository.replace_services(
            db,
            society_id,
            [(s.service_name, s.service_description) for s in payload.services],
            replace=payload.replace,
        )
        cooperative_repository.add_audit_log(
            db,
            society_id=society_id,
            action="services_updated",
            changed_by=admin.subject,
            change_summary=f"{'Replaced' if payload.replace else 'Added'} {len(payload.services)} service(s).",
        )
        return [
            CooperativeServiceItemOut(
                id=s.id,
                society_id=s.society_id,
                service_name=s.service_name,
                service_description=s.service_description,
            )
            for s in items
        ]

    async def admin_upload_documents(
        self,
        db: Session,
        society_id: int,
        files: list[UploadFile],
        is_public: bool,
        admin: AuthPrincipal,
    ) -> list[CooperativeDocumentOut]:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)
        if not files:
            raise CooperativeServiceError("No document files provided.", status_code=400)

        settings = get_settings()
        settings.cooperative_docs_dir.mkdir(parents=True, exist_ok=True)
        max_bytes = settings.max_upload_size_mb * 1024 * 1024
        saved_docs: list[CooperativeDocumentOut] = []

        for file in files:
            orig_name = self._sanitize_filename(file.filename)
            ext = Path(orig_name).suffix.lower()
            if ext not in ALLOWED_DOC_EXTENSIONS:
                await file.close()
                raise CooperativeServiceError(
                    f"Unsupported file type for '{orig_name}'. Only PDF, JPG, JPEG, and PNG are allowed.",
                    status_code=400,
                )

            stored_name = f"soc_{society_id}_{uuid.uuid4().hex[:10]}{ext}"
            target = self._safe_doc_path(stored_name)
            total_bytes = 0
            header = b""

            try:
                with open(target, "wb") as out_f:
                    while True:
                        chunk = await file.read(DOC_STREAM_CHUNK)
                        if not chunk:
                            break
                        if not header:
                            header = chunk[:16]
                        total_bytes += len(chunk)
                        if total_bytes > max_bytes:
                            raise CooperativeServiceError(
                                f"File '{orig_name}' exceeds maximum size of {settings.max_upload_size_mb} MB.",
                                status_code=400,
                            )
                        out_f.write(chunk)
            except CooperativeServiceError:
                target.unlink(missing_ok=True)
                raise
            finally:
                await file.close()

            mime = self._detect_magic_mime(header, ext)
            if total_bytes == 0 or not mime:
                target.unlink(missing_ok=True)
                raise CooperativeServiceError(
                    f"File '{orig_name}' is empty or does not match a valid PDF/image file.",
                    status_code=400,
                )

            doc_rec = cooperative_repository.add_document(
                db,
                CooperativeDocumentRecord(
                    society_id=society_id,
                    document_name=orig_name,
                    stored_filename=stored_name,
                    file_type=mime,
                    is_public=is_public,
                ),
            )
            saved_docs.append(
                CooperativeDocumentOut(
                    id=doc_rec.id,
                    society_id=doc_rec.society_id,
                    document_name=doc_rec.document_name,
                    file_type=doc_rec.file_type,
                    is_public=doc_rec.is_public,
                    uploaded_at=doc_rec.uploaded_at,
                )
            )

        cooperative_repository.add_audit_log(
            db,
            society_id=society_id,
            action="documents_uploaded",
            changed_by=admin.subject,
            change_summary=f"Uploaded {len(saved_docs)} supporting document(s).",
        )
        return saved_docs

    def admin_get_audit_logs(
        self, db: Session, society_id: int
    ) -> list[CooperativeAuditLogOut]:
        rec = cooperative_repository.get_by_id(db, society_id)
        if not rec:
            raise CooperativeServiceError("Cooperative society record not found.", status_code=404)
        logs = cooperative_repository.get_audit_logs(db, society_id)
        return [
            CooperativeAuditLogOut(
                id=l.id,
                society_id=l.society_id,
                action=l.action,
                changed_by=l.changed_by,
                change_summary=l.change_summary,
                created_at=l.created_at,
            )
            for l in logs
        ]


cooperative_service = CooperativeService()
