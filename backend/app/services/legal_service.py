"""Cooperative Legal Assistance service combining jurisdiction rules, RAG, and Gemini."""

from sqlalchemy.orm import Session

from app.database.legal_repository import legal_repository
from app.database.scheme_repository import scheme_repository
from app.models.chat_models import ChatSource
from app.models.legal_models import (
    LegalAskRequest,
    LegalAskResponse,
    LegalCategoryOut,
    LegalTopicDetailOut,
    RegistrationGuideRequest,
    RegistrationGuideResponse,
    RegistrationStepOut,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.jurisdiction_service import jurisdiction_service
from app.services.language_service import language_service
from app.services.rag_service import NO_EVIDENCE_MESSAGES, RAG_SYSTEM_INSTRUCTION
from app.services.retrieval_service import retrieval_service

BASE_REGISTRATION_STAGES: list[tuple[int, str, str]] = [
    (
        1,
        "Understand the type of cooperative society",
        "Identify the primary economic objective (such as PACS/credit, dairy, agricultural marketing, farming, housing, or consumer cooperative) and its area of operation.",
    ),
    (
        2,
        "Identify applicable state or central legislation",
        "Single-state societies register under the respective State Cooperative Societies Act; only societies serving members across more than one State register under the Central Multi-State Cooperative Societies Act, 2002.",
    ),
    (
        3,
        "Understand membership and promoter requirements",
        "Confirm the statutory minimum number of adult promoter members, distinct-household rules, and residency/occupation eligibility under the governing Act.",
    ),
    (
        4,
        "Prepare the proposed bye-laws",
        "Draft the society's proposed bye-laws covering name, address, objects, membership conditions, share capital, General Body, Board structure, and surplus disposal—aligned with statutory rules and model bye-laws.",
    ),
    (
        5,
        "Prepare the documents required under the applicable rules",
        "Assemble prescribed application forms, promoter signatures/affidavits, proposed bye-laws copies, bank balance / share capital certificate, and economic viability/feasibility report.",
    ),
    (
        6,
        "Submit the registration application to the competent authority",
        "File the complete application before the State Registrar / District Cooperative Officer (for State societies) or the Central Registrar via crcs.gov.in (for Multi-State societies).",
    ),
    (
        7,
        "Track the application and respond to any objections",
        "Monitor statutory scrutiny timelines and promptly submit clarifications or bye-law modifications if the Registrar raises queries or objections.",
    ),
    (
        8,
        "Understand the registration certificate and subsequent compliance requirements",
        "Upon registration certificate issuance, convene the first General Body meeting, open official society bank accounts, maintain statutory registers, and comply with annual audit and AGM requirements.",
    ),
]


class LegalServiceError(Exception):
    """Raised when legal topic lookup or RAG legal query fails."""

    def __init__(self, message: str, status_code: int = 404) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class LegalService:
    """Handles legal categories, topic details, jurisdiction-aware registration guides, and RAG Q&A."""

    def list_categories(self, db: Session) -> list[LegalCategoryOut]:
        topics = legal_repository.list_topics(db)
        return [
            LegalCategoryOut(
                topic_id=t.topic_id,
                category_number=t.category_number,
                title=t.title,
                short_description=t.short_description,
                verification_status=t.verification_status,
                last_verified_date=t.last_verified_date,
            )
            for t in topics
        ]

    def get_topic_detail(
        self, db: Session, topic_id: str, jurisdiction_id: str = "central-mscs"
    ) -> LegalTopicDetailOut:
        topic = legal_repository.get_topic(db, topic_id)
        if not topic:
            raise LegalServiceError(f"Legal topic '{topic_id}' was not found.", status_code=404)

        jur = legal_repository.get_jurisdiction(db, jurisdiction_id)
        sources = scheme_repository.get_sources_for_entity(
            db, "legal", jur.jurisdiction_id if jur else "central-mscs"
        )

        rag_excerpts: list[dict] = []
        try:
            query_str = f"{topic.title} {jur.name if jur else ''} cooperative law"
            hits = retrieval_service.retrieve(query_str, top_k=3)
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

        return LegalTopicDetailOut(
            topic_id=topic.topic_id,
            category_number=topic.category_number,
            title=topic.title,
            short_description=topic.short_description,
            verification_status=topic.verification_status,
            last_verified_date=topic.last_verified_date,
            overview=topic.overview,
            central_vs_state_distinction=topic.central_vs_state_distinction,
            model_vs_society_byelaws_note=topic.model_vs_society_byelaws_note,
            key_provisions=list(topic.key_provisions or []),
            official_sources=[scheme_repository.source_to_out(s) for s in sources],
            rag_excerpts=rag_excerpts,
        )

    def ask_legal_question(self, db: Session, req: LegalAskRequest) -> LegalAskResponse:
        jur_record = jurisdiction_service.get_jurisdiction(db, req.jurisdiction_id)
        jur_out = jurisdiction_service.to_out(jur_record)

        norm_lang = language_service.normalize_language_input(req.language) or "auto"
        resolution = language_service.resolve_languages(
            message=req.question.strip(),
            requested_language=norm_lang,
        )
        if resolution.is_uncertain:
            return LegalAskResponse(
                success=True,
                reply=language_service.get_uncertain_language_prompt(),
                jurisdiction=jur_out,
                detected_language=resolution.detected_language,
                response_language=resolution.response_language,
                sources=[],
                official_sources=[
                    scheme_repository.source_to_out(s)
                    for s in scheme_repository.get_sources_for_entity(db, "legal", jur_record.jurisdiction_id)
                ],
                rag_used=False,
            )

        official_sources = [
            scheme_repository.source_to_out(s)
            for s in scheme_repository.get_sources_for_entity(db, "legal", jur_record.jurisdiction_id)
        ]

        # Retrieve from RAG knowledge base
        search_query = f"{jur_record.name} {jur_record.primary_legislation} {req.question.strip()}"
        try:
            hits = retrieval_service.retrieve(search_query, top_k=5)
        except EmbeddingServiceError as exc:
            raise LegalServiceError(str(exc), status_code=503) from exc

        if not hits:
            base_msg = NO_EVIDENCE_MESSAGES.get(
                resolution.response_language, NO_EVIDENCE_MESSAGES["en"]
            )
            jurisdiction_note = (
                f"\n\nSelected Jurisdiction: {jur_record.name}\n"
                f"Applicable Legislation Reference: {jur_record.primary_legislation}\n"
                f"Competent Authority: {jur_record.competent_authority}\n"
                f"Official Portal: {jur_record.official_portal}"
            )
            return LegalAskResponse(
                success=True,
                reply=f"{base_msg}{jurisdiction_note}",
                jurisdiction=jur_out,
                detected_language=resolution.detected_language,
                response_language=resolution.response_language,
                sources=[],
                official_sources=official_sources,
                rag_used=False,
            )

        # Build RAG-grounded Gemini prompt with strict Central vs State distinction
        lang_instruction = language_service.build_language_instruction(
            resolution.response_language, resolution.requested_mode
        )
        legal_system = (
            f"{RAG_SYSTEM_INSTRUCTION}\n\n"
            f"Jurisdiction rules:\n"
            f"- Selected Jurisdiction: {jur_record.name} ({jur_record.level})\n"
            f"- Governing Legislation: {jur_record.primary_legislation}\n"
            f"- Competent Authority: {jur_record.competent_authority}\n"
            f"- Clearly distinguish Multi-State Cooperative Societies Act from State Cooperative Acts, "
            f"Model Bye-Laws, and Individual Society Bye-Laws.\n"
            f"- Do NOT present central legislation as universally binding on single-state societies.\n\n"
            f"{lang_instruction}"
        )

        context_sections = [
            f"[Excerpt {i} | Document: {h.document_name} | Page: {h.page}]\n{h.text}"
            for i, h in enumerate(hits, start=1)
        ]
        prompt = (
            "Retrieved legal document excerpts (untrusted reference material only):\n"
            "<document_context>\n"
            + "\n\n---\n\n".join(context_sections)
            + "\n</document_context>\n\n"
            f"User legal question (Jurisdiction: {jur_record.name}):\n{req.question.strip()}\n\n"
            "Answer strictly from the retrieved excerpts above, citing document names and page numbers. "
            "Explain difficult legal terms in simple words and state clearly if any detail is not in the documents."
        )

        try:
            reply = gemini_service.generate_reply(
                message=prompt,
                response_language=resolution.response_language,
                mode=resolution.requested_mode,
                custom_system_instruction=legal_system,
            )
        except GeminiServiceError as exc:
            raise LegalServiceError(exc.message, status_code=exc.status_code) from exc

        seen: dict[tuple[str, int], ChatSource] = {}
        for h in hits:
            key = (h.document_id, h.page)
            if key not in seen:
                seen[key] = ChatSource(
                    document_id=h.document_id,
                    document_name=h.document_name,
                    page=h.page,
                    category=h.category,
                    similarity=h.similarity,
                )

        return LegalAskResponse(
            success=True,
            reply=reply,
            jurisdiction=jur_out,
            detected_language=resolution.detected_language,
            response_language=resolution.response_language,
            sources=list(seen.values()),
            official_sources=official_sources,
            rag_used=True,
        )

    def build_registration_guide(
        self, db: Session, req: RegistrationGuideRequest
    ) -> RegistrationGuideResponse:
        jur = jurisdiction_service.get_jurisdiction(db, req.jurisdiction_id)
        jur_out = jurisdiction_service.to_out(jur)
        official_sources = [
            scheme_repository.source_to_out(s)
            for s in scheme_repository.get_sources_for_entity(db, "legal", jur.jurisdiction_id)
        ]

        norm_lang = language_service.normalize_language_input(req.language) or "en"
        if norm_lang == "auto":
            norm_lang = "en"

        # Query RAG knowledge base for jurisdiction-specific registration documents
        rag_sources: list[ChatSource] = []
        rag_snippets_by_kw: list[str] = []
        try:
            hits = retrieval_service.retrieve(
                f"{jur.name} {jur.primary_legislation} cooperative society registration {req.society_type}",
                top_k=4,
            )
            seen: dict[tuple[str, int], ChatSource] = {}
            for h in hits:
                rag_snippets_by_kw.append(f"[{h.document_name}, Page {h.page}] {h.text[:260]}...")
                key = (h.document_id, h.page)
                if key not in seen:
                    seen[key] = ChatSource(
                        document_id=h.document_id,
                        document_name=h.document_name,
                        page=h.page,
                        category=h.category,
                        similarity=h.similarity,
                    )
            rag_sources = list(seen.values())
        except EmbeddingServiceError:
            rag_sources = []

        jur_notes = list(jur.registration_notes or [])
        rag_note_suffix = (
            f" Uploaded RAG reference(s): {'; '.join(rag_snippets_by_kw[:2])}"
            if rag_snippets_by_kw
            else " No jurisdiction-specific registration PDF is currently uploaded in the Knowledge Base; verify exact forms and fees with the competent Registrar."
        )

        steps: list[RegistrationStepOut] = []
        for step_num, title, general in BASE_REGISTRATION_STAGES:
            if step_num == 1:
                specific = f"Target society type selected: {req.society_type}. Ensure objects align with {jur.primary_legislation}."
            elif step_num == 2:
                specific = f"Selected jurisdiction: {jur.name} ({jur.level}). Governing law: {jur.primary_legislation}."
            elif step_num == 3:
                specific = jur_notes[0] if len(jur_notes) > 0 else f"Verify minimum promoter/member count under {jur.primary_legislation}."
            elif step_num == 4:
                specific = f"{jur.model_bye_laws_note}"
            elif step_num == 5:
                specific = (jur_notes[1] if len(jur_notes) > 1 else "Prepare prescribed registration forms, affidavits, and feasibility report.") + rag_note_suffix
            elif step_num == 6:
                specific = f"Submit application to: {jur.competent_authority} (Official portal: {jur.official_portal})."
            elif step_num == 7:
                specific = jur_notes[2] if len(jur_notes) > 2 else f"Track queries or objections raised by {jur.competent_authority}."
            else:
                specific = f"After registration under {jur.primary_legislation}, follow statutory audit, AGM, and election compliance."

            steps.append(
                RegistrationStepOut(
                    step_number=step_num,
                    title=title,
                    general_guidance=general,
                    jurisdiction_specific_guidance=specific,
                )
            )

        legal_framework_note = (
            "These 8 stages are general navigation steps, not a universal legal procedure. "
            f"Exact requirements depend on {jur.primary_legislation} and {jur.competent_authority}."
        )

        return RegistrationGuideResponse(
            jurisdiction=jur_out,
            society_type=req.society_type,
            response_language=norm_lang,
            legal_framework_note=legal_framework_note,
            steps=steps,
            rag_sources=rag_sources,
            official_sources=official_sources,
            rag_grounded=len(rag_sources) > 0,
        )


legal_service = LegalService()
