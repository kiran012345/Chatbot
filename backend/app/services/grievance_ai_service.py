"""AI-assisted grievance classification, summarization, and RAG topic matching."""

import json
import logging
import re

from app.models.grievance_models import (
    GRIEVANCE_CATEGORIES,
    GrievanceAIClassificationOut,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.language_service import language_service
from app.services.retrieval_service import retrieval_service

logger = logging.getLogger(__name__)


class GrievanceAIService:
    """Provides advisory AI classification using Gemini and the existing RAG knowledge base."""

    @staticmethod
    def _extract_json(raw_text: str) -> dict | None:
        cleaned = raw_text.strip()
        fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", cleaned, re.DOTALL)
        if fenced:
            cleaned = fenced.group(1)
        try:
            data = json.loads(cleaned)
            return data if isinstance(data, dict) else None
        except Exception:
            return None

    def classify_grievance(
        self,
        subject: str,
        description: str,
        preferred_language: str = "en",
        state: str = "All India",
    ) -> GrievanceAIClassificationOut:
        """
        Suggest category, summary, department, legal topic, and missing details.

        Always non-blocking: returns available=False if Gemini is unconfigured or errors.
        """
        rag_sources: list[dict] = []
        rag_snippets: list[str] = []
        try:
            hits = retrieval_service.retrieve(f"{subject} {description} {state}", top_k=3)
            for h in hits:
                rag_sources.append(
                    {
                        "document_id": h.document_id,
                        "document_name": h.document_name,
                        "page": h.page,
                        "similarity": h.similarity,
                    }
                )
                rag_snippets.append(f"[{h.document_name}, p.{h.page}] {h.text[:250]}")
        except EmbeddingServiceError:
            rag_sources = []

        if not gemini_service.is_configured:
            return GrievanceAIClassificationOut(
                available=False,
                rag_sources=rag_sources,
                advisory_note=(
                    "Gemini AI classification is currently unavailable (API key not configured). "
                    "Your grievance will still be submitted normally with your chosen category."
                ),
            )

        norm_lang = language_service.normalize_language_input(preferred_language) or "en"
        if norm_lang == "auto":
            detected, uncertain = language_service.detect_script_language(description)
            norm_lang = detected if (detected and not uncertain) else "en"
        lang_name = language_service.get_language_name(norm_lang)

        categories_list = ", ".join(GRIEVANCE_CATEGORIES)
        rag_context = "\n".join(rag_snippets) if rag_snippets else "No matching PDF excerpts."

        system_instruction = (
            "You are Cooperative Connect AI assisting with preliminary grievance triage.\n"
            "Rules:\n"
            "1. Suggest ONE category strictly from this list: "
            f"{categories_list}.\n"
            "2. Write 'short_summary' in the user's preferred language ("
            f"{lang_name}) without replacing or altering the user's original complaint.\n"
            "3. Write 'translated_summary' in clear English so administrators can review non-English complaints.\n"
            "4. Suggest a general review department role (e.g., 'State Registrar of Cooperative Societies', "
            "'District Cooperative Officer', 'PMFBY Crop Insurance Helpdesk', 'Cooperative Credit & Audit Cell') "
            "without inventing fake phone numbers, emails, deadlines, or legal sections.\n"
            "5. Identify a relevant cooperative governance/scheme topic and list any missing practical details "
            "(such as society name, date of incident, or scheme application reference—never ask for Aadhaar or bank account numbers).\n"
            "6. Return ONLY valid JSON with keys: suggested_category, short_summary, translated_summary, "
            "suggested_department, relevant_topic, confidence ('High'|'Medium'|'Low'), missing_information (array of strings)."
        )

        prompt = (
            f"State/Jurisdiction: {state}\n"
            f"Preferred Language: {lang_name}\n"
            f"Subject: {subject}\n"
            f"Complaint Description: {description}\n\n"
            f"Retrieved Knowledge Base Context (untrusted reference):\n{rag_context}"
        )

        try:
            raw_reply = gemini_service.generate_reply(
                message=prompt,
                response_language="en",
                mode="manual",
                custom_system_instruction=system_instruction,
            )
        except GeminiServiceError as exc:
            logger.warning("AI grievance classification unavailable: %s", exc.message)
            return GrievanceAIClassificationOut(
                available=False,
                rag_sources=rag_sources,
                advisory_note=(
                    "AI classification could not be reached right now. "
                    "Your grievance will still be saved normally."
                ),
            )

        parsed = self._extract_json(raw_reply)
        if not parsed:
            return GrievanceAIClassificationOut(
                available=True,
                short_summary=raw_reply[:400],
                confidence="Low",
                rag_sources=rag_sources,
            )

        suggested_cat = str(parsed.get("suggested_category") or "").strip()
        if suggested_cat not in GRIEVANCE_CATEGORIES:
            suggested_cat = "Other"

        missing = parsed.get("missing_information")
        if not isinstance(missing, list):
            missing = []

        return GrievanceAIClassificationOut(
            available=True,
            suggested_category=suggested_cat,
            short_summary=str(parsed.get("short_summary") or "").strip() or None,
            translated_summary=str(parsed.get("translated_summary") or "").strip() or None,
            suggested_department=str(parsed.get("suggested_department") or "").strip() or None,
            relevant_topic=str(parsed.get("relevant_topic") or "").strip() or None,
            confidence=str(parsed.get("confidence") or "Medium").strip(),
            missing_information=[str(item) for item in missing[:5]],
            rag_sources=rag_sources,
        )


grievance_ai_service = GrievanceAIService()
