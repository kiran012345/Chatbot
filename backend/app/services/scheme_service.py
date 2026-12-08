"""Service layer for Government Schemes discovery, details, and official sources."""

from sqlalchemy.orm import Session

from app.database.scheme_repository import SCHEME_CATEGORIES, scheme_repository
from app.models.scheme_models import (
    OfficialSourceOut,
    SchemeCategoryOut,
    SchemeDetailOut,
    SchemeFAQ,
    SchemeSummaryOut,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.language_service import language_service
from app.services.retrieval_service import retrieval_service


class SchemeServiceError(Exception):
    """Raised when a scheme lookup or action fails."""

    def __init__(self, message: str, status_code: int = 404) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class SchemeService:
    """Provides scheme listing, filtering, RAG-enriched details, and multilingual explanations."""

    @staticmethod
    def _to_summary(record) -> SchemeSummaryOut:
        return SchemeSummaryOut(
            scheme_id=record.scheme_id,
            name=record.name,
            short_name=record.short_name,
            category=record.category,
            level=record.level,
            state_applicability=list(record.state_applicability or []),
            department=record.department,
            status=record.status,
            short_description=record.short_description,
            applicable_beneficiaries=list(record.applicable_beneficiaries or []),
            official_portal_url=record.official_portal_url,
            disambiguation_note=record.disambiguation_note,
            last_verified_date=record.last_verified_date,
            verification_status=record.verification_status,
        )

    def list_schemes(
        self,
        db: Session,
        search: str | None = None,
        category: str | None = None,
        state: str | None = None,
        level: str | None = None,
    ) -> list[SchemeSummaryOut]:
        records = scheme_repository.list_schemes(
            db, search=search, category=category, state=state, level=level
        )
        return [self._to_summary(r) for r in records]

    def list_categories(self, db: Session) -> list[SchemeCategoryOut]:
        all_schemes = scheme_repository.list_schemes(db)
        counts: dict[str, int] = {cat: 0 for cat in SCHEME_CATEGORIES}
        for scheme in all_schemes:
            counts[scheme.category] = counts.get(scheme.category, 0) + 1
        return [SchemeCategoryOut(name=cat, count=counts.get(cat, 0)) for cat in SCHEME_CATEGORIES]

    def get_scheme_sources(self, db: Session, scheme_id: str) -> list[OfficialSourceOut]:
        record = scheme_repository.get_scheme(db, scheme_id)
        if not record:
            raise SchemeServiceError(f"Scheme '{scheme_id}' was not found.", status_code=404)
        sources = scheme_repository.get_sources_for_entity(db, "scheme", scheme_id)
        return [scheme_repository.source_to_out(s) for s in sources]

    def get_scheme_detail(self, db: Session, scheme_id: str) -> SchemeDetailOut:
        record = scheme_repository.get_scheme(db, scheme_id)
        if not record:
            raise SchemeServiceError(f"Scheme '{scheme_id}' was not found.", status_code=404)

        sources = scheme_repository.get_sources_for_entity(db, "scheme", scheme_id)

        rag_excerpts: list[dict] = []
        try:
            hits = retrieval_service.retrieve(f"{record.name} {record.short_name} eligibility benefits", top_k=3)
            rag_excerpts = [
                {
                    "document_id": h.document_id,
                    "document_name": h.document_name,
                    "page": h.page,
                    "similarity": h.similarity,
                    "text": h.text,
                }
                for h in hits
            ]
        except EmbeddingServiceError:
            rag_excerpts = []

        return SchemeDetailOut(
            scheme_id=record.scheme_id,
            name=record.name,
            short_name=record.short_name,
            category=record.category,
            level=record.level,
            state_applicability=list(record.state_applicability or []),
            department=record.department,
            status=record.status,
            short_description=record.short_description,
            applicable_beneficiaries=list(record.applicable_beneficiaries or []),
            official_portal_url=record.official_portal_url,
            disambiguation_note=record.disambiguation_note,
            last_verified_date=record.last_verified_date,
            verification_status=record.verification_status,
            about=record.about,
            objectives=list(record.objectives or []),
            eligibility_criteria=list(record.eligibility_criteria or []),
            benefits=list(record.benefits or []),
            required_documents=list(record.required_documents or []),
            application_procedure=list(record.application_procedure or []),
            faqs=[SchemeFAQ(**faq) for faq in (record.faqs or [])],
            official_sources=[scheme_repository.source_to_out(s) for s in sources],
            rag_excerpts=rag_excerpts,
        )

    def explain_scheme_in_language(
        self, db: Session, scheme_id: str, language: str
    ) -> dict[str, str]:
        """Provide a verified multilingual explanation of a scheme without inventing rules."""
        detail = self.get_scheme_detail(db, scheme_id)
        norm_lang = language_service.normalize_language_input(language) or "en"
        if norm_lang == "auto":
            norm_lang = "en"

        if not gemini_service.is_configured:
            raise SchemeServiceError(
                "Gemini AI service is not configured for live scheme translation.",
                status_code=503,
            )

        lang_instruction = language_service.build_language_instruction(norm_lang, "manual")
        system_instruction = (
            "You are Cooperative Connect AI. Translate and explain the provided verified government "
            "scheme facts clearly for rural farmers and cooperative members. Keep official scheme names "
            "and English technical terms in parentheses when helpful. Never invent new eligibility rules, "
            "benefit amounts, or deadlines.\n\n" + lang_instruction
        )
        prompt = (
            f"Scheme: {detail.name}\n"
            f"Department: {detail.department}\n"
            f"About: {detail.about}\n"
            f"Eligibility Criteria: {'; '.join(detail.eligibility_criteria)}\n"
            f"Benefits: {'; '.join(detail.benefits)}\n"
            f"Required Documents: {'; '.join(detail.required_documents)}\n"
            f"Application Steps: {'; '.join(detail.application_procedure)}\n"
            f"Official Portal: {detail.official_portal_url}\n\n"
            "Provide a clear, easy-to-read summary covering About, Eligibility, Benefits, Documents, and How to Apply."
        )
        try:
            explanation = gemini_service.generate_reply(
                message=prompt,
                response_language=norm_lang,
                mode="manual",
                custom_system_instruction=system_instruction,
            )
        except GeminiServiceError as exc:
            raise SchemeServiceError(exc.message, status_code=exc.status_code) from exc

        return {
            "scheme_id": scheme_id,
            "response_language": norm_lang,
            "explanation": explanation,
        }


scheme_service = SchemeService()
