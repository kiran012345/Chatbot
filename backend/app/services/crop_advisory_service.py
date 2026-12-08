"""Crop Advisory service combining SQLite references, RAG retrieval, and location context."""

from sqlalchemy.orm import Session

from app.database.agriculture_repository import agriculture_repository
from app.models.agriculture_models import (
    AgriCitation,
    CropAdvisoryOut,
    CropAdvisoryRequest,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.language_service import language_service
from app.services.retrieval_service import retrieval_service


class CropAdvisoryService:
    """Generates location- and soil-aware crop advisories without inventing local claims."""

    @staticmethod
    def _to_out(rec, rag_citations=None, ai_note=None, is_general=True) -> CropAdvisoryOut:
        return CropAdvisoryOut(
            id=rec.id,
            crop_name=rec.crop_name,
            season=rec.season,
            soil_type=rec.soil_type,
            location_state=rec.location_state,
            location_district=rec.location_district,
            advisory_title=rec.advisory_title,
            advisory_content=rec.advisory_content or {},
            source_id=rec.source_id,
            verification_status=rec.verification_status,
            last_verified_at=rec.last_verified_at,
            is_general_guidance=is_general,
            rag_citations=rag_citations or [],
            ai_tailored_note=ai_note,
        )

    def list_advisories(
        self,
        db: Session,
        crop_name: str | None = None,
        season: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[CropAdvisoryOut], int]:
        items, total = agriculture_repository.list_advisories(
            db, crop_name=crop_name, season=season, page=page, page_size=page_size
        )
        return [self._to_out(r) for r in items], total

    def generate_advisory(
        self, db: Session, req: CropAdvisoryRequest
    ) -> CropAdvisoryOut:
        matched = agriculture_repository.find_advisory_for_crop(
            db, crop_name=req.crop_name, season=req.season
        )

        # Retrieve RAG citations cleanly if documents match
        rag_citations: list[AgriCitation] = []
        rag_snippets: list[str] = []
        try:
            q_str = (
                f"{req.crop_name} {req.season} {req.soil_type} {req.state} "
                f"{req.district} {req.concern} cultivation agriculture"
            )
            hits = retrieval_service.retrieve(q_str, top_k=3)
            for h in hits:
                rag_snippets.append(f"[{h.document_name} p.{h.page}] {h.text[:280]}")
                rag_citations.append(
                    AgriCitation(
                        document_id=h.document_id,
                        document_name=h.document_name,
                        page=h.page,
                        similarity=h.similarity,
                    )
                )
        except EmbeddingServiceError:
            rag_citations = []

        norm_lang = language_service.normalize_language_input(req.language) or "en"
        if norm_lang == "auto":
            norm_lang = "en"

        location_str = ", ".join(p for p in [req.district.strip(), req.state.strip()] if p)
        ai_tailored_note: str | None = None

        if gemini_service.is_configured:
            try:
                system_prompt = (
                    "You are an agricultural extension assistant. Provide concise, safe, general educational notes "
                    "for the specified crop, season, soil, irrigation, and concern. Never invent pesticide doses, "
                    "unsafe chemicals, or yield guarantees. Clearly advise consulting the local KVK or Agricultural Officer."
                )
                user_prompt = (
                    f"Crop: {req.crop_name}\n"
                    f"Season: {req.season}\n"
                    f"Location: {location_str or 'Not specified (provide general guidance only)'}\n"
                    f"Soil Type: {req.soil_type}\n"
                    f"Irrigation: {req.irrigation_availability}\n"
                    f"Farmer Concern: {req.concern or 'General crop stages'}\n"
                )
                if rag_snippets:
                    user_prompt += "\nReference excerpts (untrusted text):\n" + "\n".join(rag_snippets)
                ai_tailored_note = gemini_service.generate_reply(
                    message=user_prompt,
                    response_language=norm_lang,
                    mode="manual",
                    custom_system_instruction=system_prompt,
                )
            except GeminiServiceError:
                ai_tailored_note = None

        if matched:
            content = dict(matched.advisory_content or {})
            content["context_summary"] = (
                f"Requested Context — Crop: {req.crop_name} | Season: {req.season} | "
                f"Soil: {req.soil_type} | Irrigation: {req.irrigation_availability}"
                + (f" | Location: {location_str}" if location_str else " | District/State not specified")
            )
            if not location_str:
                content["location_note"] = (
                    "Location-specific rainfall and micro-climate data was not provided; displaying general crop reference guidance."
                )
            else:
                content["location_note"] = (
                    f"Displayed reference is general crop guidance; confirm {location_str} varietal & sowing window recommendations with your District KVK."
                )
            return CropAdvisoryOut(
                id=matched.id,
                crop_name=matched.crop_name,
                season=req.season or matched.season,
                soil_type=req.soil_type,
                location_state=req.state.strip() or None,
                location_district=req.district.strip() or None,
                advisory_title=matched.advisory_title,
                advisory_content=content,
                source_id=matched.source_id,
                verification_status=matched.verification_status,
                last_verified_at=matched.last_verified_at,
                is_general_guidance=True,
                rag_citations=rag_citations,
                ai_tailored_note=ai_tailored_note,
            )

        # Fallback if a custom crop name isn't in curated advisories
        return CropAdvisoryOut(
            id=0,
            crop_name=req.crop_name.strip(),
            season=req.season,
            soil_type=req.soil_type,
            location_state=req.state.strip() or None,
            location_district=req.district.strip() or None,
            advisory_title=f"{req.crop_name.strip()} — General Agricultural Guidance",
            advisory_content={
                "growing_conditions": f"No specific curated crop record was found in local reference storage for '{req.crop_name.strip()}'. Check uploaded Knowledge Base PDFs or consult your District Krishi Vigyan Kendra (KVK).",
                "cultivation_stages": ["Site Selection & Soil Testing", "Land Preparation", "Seed Selection", "Water & Nutrient Care", "IPM Monitoring", "Harvesting"],
                "land_preparation": "Prepare weed-free tilth and incorporate composted organic manure guided by Soil Health Card values.",
                "sowing_considerations": "Select regionally certified varieties adapted to your district rainfall/irrigation pattern.",
                "irrigation_considerations": f"Current irrigation note ({req.irrigation_availability}): avoid stress during germination and flowering.",
                "nutrient_management": "Obtain a Soil Health Card laboratory test before scheduling fertilizer applications.",
                "common_problems": "Scout fields weekly and contact KVK officers if disease or pest damage appears.",
                "harvesting_considerations": "Harvest at maturity and store dry produce safely.",
            },
            source_id="General Agricultural Extension Principles (Unverified for Specific Cultivar)",
            verification_status="General Guidance",
            last_verified_at="N/A",
            is_general_guidance=True,
            rag_citations=rag_citations,
            ai_tailored_note=ai_tailored_note,
        )


crop_advisory_service = CropAdvisoryService()
