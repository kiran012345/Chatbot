"""Verified Agricultural Knowledge service for Diseases, IPM Pests, Soil Health & Schemes."""

from sqlalchemy.orm import Session

from app.database.agriculture_repository import agriculture_repository
from app.database.scheme_repository import scheme_repository
from app.models.agriculture_models import (
    AgriCitation,
    AgriculturalKnowledgeItemOut,
    AgriculturalKnowledgeListResponse,
    SoilHealthAnalyzeRequest,
    SoilHealthAnalyzeResponse,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.retrieval_service import retrieval_service


class AgricultureServiceError(Exception):
    def __init__(self, message: str, status_code: int = 404) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _to_knowledge_out(rec) -> AgriculturalKnowledgeItemOut:
    return AgriculturalKnowledgeItemOut(
        id=rec.id,
        topic=rec.topic,
        crop_name=rec.crop_name,
        category=rec.category,
        content=rec.content or {},
        source_url=rec.source_url,
        source_authority=rec.source_authority,
        verification_status=rec.verification_status,
        last_verified_at=rec.last_verified_at,
    )


class AgricultureKnowledgeService:
    """Retrieves verified crop disease, pest IPM, soil health, and agricultural scheme data."""

    def list_knowledge(
        self,
        db: Session,
        category: str,
        q: str | None = None,
        crop_name: str | None = None,
        page: int = 1,
        page_size: int = 12,
    ) -> AgriculturalKnowledgeListResponse:
        items, total = agriculture_repository.search_knowledge(
            db=db,
            category=category,
            q_text=q,
            crop_name=crop_name,
            page=page,
            page_size=page_size,
        )
        return AgriculturalKnowledgeListResponse(
            items=[_to_knowledge_out(r) for r in items],
            total=total,
            page=page,
            page_size=page_size,
        )

    def get_knowledge_item(
        self, db: Session, item_id: int, category: str
    ) -> AgriculturalKnowledgeItemOut:
        rec = agriculture_repository.get_knowledge_by_id(db, item_id, category=category)
        if not rec:
            raise AgricultureServiceError(
                "Requested agricultural guidance record was not found.", status_code=404
            )
        return _to_knowledge_out(rec)

    def get_soil_guidance(self) -> dict:
        return {
            "soil_types": [
                {
                    "name": "Alluvial Soil",
                    "characteristics": "Fertile river-basin soils rich in potash; well suited for cereals, pulses, and oilseeds with proper drainage.",
                },
                {
                    "name": "Black Cotton (Regur) Soil",
                    "characteristics": "High clay content and moisture retention; cracks on drying. Needs careful drainage to prevent waterlogging.",
                },
                {
                    "name": "Red Loamy Soil",
                    "characteristics": "Well-drained and friable; often lower in nitrogen and organic carbon — responds strongly to FYM/compost.",
                },
                {
                    "name": "Sandy Loam Soil",
                    "characteristics": "Warm, porous, and easy to work (well suited for groundnut and vegetables), requires frequent lighter irrigation and organic matter.",
                },
            ],
            "soil_health_card_overview": (
                "The Government of India Soil Health Card (SHC) programme provides laboratory testing across 12 soil parameters "
                "including pH, Electrical Conductivity (EC), Organic Carbon, Nitrogen (N), Phosphorus (P), Potassium (K), and micronutrients. "
                "Always obtain an official lab test every 2 years before deciding nutrient schedules."
            ),
            "composting_practices": [
                "Use Farm Yard Manure (FYM), vermicompost, or enriched crop residue compost to build water-holding capacity and beneficial microbes.",
                "Incorporate green manure crops (e.g., sunhemp, dhaincha) before flowering to enrich organic matter naturally.",
                "Adopt crop rotation including pulses/legumes to naturally support nitrogen cycling.",
            ],
            "official_resources": [
                {
                    "title": "Soil Health Card Portal (Ministry of Agriculture & Farmers Welfare)",
                    "url": "https://soilhealth.dac.gov.in/",
                    "authority": "Department of Agriculture & Farmers Welfare, Govt. of India",
                },
                {
                    "title": "Indian Council of Agricultural Research (ICAR)",
                    "url": "https://icar.org.in/",
                    "authority": "ICAR",
                },
            ],
        }

    def analyze_soil_health(
        self, db: Session, payload: SoilHealthAnalyzeRequest
    ) -> SoilHealthAnalyzeResponse:
        # 1. Interpret pH safely without fabricating chemical quantities
        if payload.ph is None:
            ph_note = (
                "Soil pH was not provided. Testing soil pH at an authorized Soil Health Card laboratory "
                "helps verify nutrient availability (most crops thrive around neutral pH 6.5–7.5)."
            )
        elif payload.ph < 5.5:
            ph_note = (
                f"Entered Soil pH ({payload.ph}) indicates strongly acidic conditions. Micronutrient toxicity or phosphorus fixation may occur; "
                "consult your local KVK / Soil Testing Lab regarding site-specific soil amelioration."
            )
        elif payload.ph < 6.5:
            ph_note = f"Entered Soil pH ({payload.ph}) is slightly acidic, acceptable for several crops though legume/pulse nodulation benefits from periodic pH monitoring."
        elif payload.ph <= 7.5:
            ph_note = f"Entered Soil pH ({payload.ph}) falls in the favorable neutral range (6.5–7.5) where major nutrients remain broadly available."
        elif payload.ph <= 8.5:
            ph_note = f"Entered Soil pH ({payload.ph}) is mildly to moderately alkaline; organic matter (FYM/compost) and green manuring help buffer availability."
        else:
            ph_note = (
                f"Entered Soil pH ({payload.ph}) indicates strongly alkaline / sodic conditions. "
                "Consult a State Soil Testing Lab / KVK before planning amendments or sensitive crops."
            )

        observations: list[str] = []
        recommendations: list[str] = []

        if payload.nitrogen_status == "Low":
            observations.append("Nitrogen (N) reported as Low.")
            recommendations.append(
                "Integrate green manuring, legume intercropping/rotation, and split nitrogen schedules guided by your official Soil Health Card."
            )
        elif payload.nitrogen_status == "High":
            observations.append("Nitrogen (N) reported as High — avoid excess urea applications that increase pest/disease susceptibility.")

        if payload.phosphorus_status == "Low":
            observations.append("Phosphorus (P) reported as Low — root establishment and flowering may be constrained.")
            recommendations.append("Incorporate composted organic matter and PSB bio-fertilizer alongside soil-test-based basal phosphorus.")

        if payload.potassium_status == "Low":
            observations.append("Potassium (K) reported as Low — crop drought tolerance and grain quality benefit from balanced potash nutrition.")

        if payload.organic_carbon_status == "Low":
            observations.append("Organic Carbon reported as Low — indicates depleted soil biological health.")
            recommendations.append(
                "Prioritize Farm Yard Manure (FYM), vermicompost, mulching, and crop residue recycling rather than burning stubble."
            )

        if not observations:
            observations.append(
                "Limited or balanced soil nutrient ratings entered. Conduct a complete 12-parameter laboratory test if any status is Unknown."
            )

        recommendations.append(
            "Do not apply fixed blanket fertilizer quantities; confirm exact crop-specific dosages on the Soil Health Card Portal or with your nearest KVK."
        )

        rag_citations: list[AgriCitation] = []
        try:
            hits = retrieval_service.retrieve(
                f"soil health fertilizer organic carbon {payload.soil_type} {payload.crop_name or ''}",
                top_k=2,
            )
            rag_citations = [
                AgriCitation(
                    document_id=h.document_id,
                    document_name=h.document_name,
                    page=h.page,
                    similarity=h.similarity,
                )
                for h in hits
            ]
        except EmbeddingServiceError:
            rag_citations = []

        return SoilHealthAnalyzeResponse(
            ph_interpretation=ph_note,
            nutrient_observations=observations,
            educational_recommendations=recommendations,
            official_resources=self.get_soil_guidance()["official_resources"],
            rag_citations=rag_citations,
        )

    def get_agricultural_schemes(self, db: Session) -> list[dict]:
        """Fetch verified agricultural/cooperative government schemes directly from Task 6 scheme_repository."""
        schemes = scheme_repository.list_schemes(db)
        results: list[dict] = []
        for s in schemes:
            results.append(
                {
                    "scheme_id": s.scheme_id,
                    "scheme_name": s.name,
                    "short_name": s.short_name,
                    "category": s.category,
                    "objective": s.short_description,
                    "eligible_beneficiaries": s.applicable_beneficiaries or [],
                    "benefits_summary": (s.benefits or [])[:3],
                    "required_documents": (s.required_documents or [])[:4],
                    "application_guidance": (s.application_procedure or [])[:2],
                    "official_website": s.official_portal_url,
                    "last_verified_date": s.last_verified_date,
                    "verification_status": s.verification_status,
                }
            )
        return results


agriculture_knowledge_service = AgricultureKnowledgeService()
