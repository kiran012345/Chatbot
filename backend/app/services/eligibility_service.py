"""Preliminary scheme eligibility guidance engine using verified criteria and RAG."""

from sqlalchemy.orm import Session

from app.database.scheme_repository import scheme_repository
from app.models.scheme_models import (
    EligibilityCriterionResult,
    EligibilityRequest,
    EligibilityResponse,
)
from app.services.embedding_service import EmbeddingServiceError
from app.services.gemini_service import GeminiServiceError, gemini_service
from app.services.language_service import language_service
from app.services.retrieval_service import retrieval_service
from app.services.scheme_service import SchemeServiceError


class EligibilityService:
    """Evaluates preliminary scheme fit strictly against verified official criteria."""

    def evaluate(self, db: Session, req: EligibilityRequest) -> EligibilityResponse:
        scheme = scheme_repository.get_scheme(db, req.scheme_id)
        if not scheme:
            raise SchemeServiceError(
                f"Scheme '{req.scheme_id}' was not found.", status_code=404
            )

        applicant = req.applicant_type.strip().lower()
        activity = req.agricultural_activity.strip().lower()
        land_cat = (req.land_or_project_category or "").strip().lower()
        state = req.state.strip()

        breakdown: list[EligibilityCriterionResult] = []
        not_met_count = 0
        verify_count = 0

        # 1. State applicability check
        states_lower = [s.lower() for s in (scheme.state_applicability or [])]
        if any("all india" in s for s in states_lower):
            if "state notification" in " ".join(states_lower) or "state" in " ".join(states_lower):
                verify_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="State / Jurisdiction Coverage",
                        status="needs_verification",
                        explanation=(
                            f"{scheme.short_name} is a Central scheme implemented through participating States. "
                            f"Verify current seasonal/district notifications for {state} on the official portal."
                        ),
                    )
                )
            else:
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="State / Jurisdiction Coverage",
                        status="satisfied",
                        explanation=f"{scheme.short_name} applies across All India, including {state}.",
                    )
                )
        elif any(state.lower() in s for s in states_lower):
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="State / Jurisdiction Coverage",
                    status="satisfied",
                    explanation=f"{state} is listed in the scheme's applicability scope.",
                )
            )
        else:
            not_met_count += 1
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="State / Jurisdiction Coverage",
                    status="not_met",
                    explanation=f"{state} is not listed under this scheme's verified geographic coverage.",
                )
            )

        # 2. Scheme-specific verified criteria rules
        sid = scheme.scheme_id
        if sid == "pm-kisan":
            is_institutional = any(
                org in applicant
                for org in ("fpo", "organisation", "organization", "cooperative", "pacs", "society", "shg")
            )
            is_farmer = (not is_institutional) and (
                "individual farmer" in applicant or "farmer" in applicant
            )
            if not is_farmer:
                not_met_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Beneficiary Category (Landholding Farmer Family)",
                        status="not_met",
                        explanation=(
                            "PM-KISAN applies to individual landholding farmer families, not institutional "
                            "entities, cooperatives, or FPOs."
                        ),
                    )
                )
            else:
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Beneficiary Category (Individual Farmer)",
                        status="satisfied",
                        explanation="You indicated Individual Farmer status, which aligns with PM-KISAN beneficiary rules.",
                    )
                )

            if "landholding" in land_cat or "cultivable" in land_cat or "small" in land_cat or "marginal" in land_cat:
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Cultivable Landholding Record",
                        status="satisfied",
                        explanation="Cultivable landholding recorded in State land records is required and appears met.",
                    )
                )
            elif "tenant" in land_cat or "landless" in land_cat:
                not_met_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Cultivable Landholding Record",
                        status="not_met",
                        explanation=(
                            "PM-KISAN guidelines require cultivable land ownership in State/UT land records; "
                            "landless or non-owner tenant farmers generally do not qualify."
                        ),
                    )
                )
            else:
                verify_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Cultivable Landholding & Exclusion Check",
                        status="needs_verification",
                        explanation=(
                            "Verify that cultivable land is recorded in your family's name and that no "
                            "statutory exclusion criteria (income-tax payer, constitutional post, etc.) apply."
                        ),
                    )
                )

        elif sid == "pmfby":
            is_cultivator = any(
                k in applicant for k in ("farmer", "tenant", "sharecropper", "pacs", "cooperative")
            )
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="Eligible Cultivator / Loanee Status",
                    status="satisfied" if is_cultivator else "needs_verification",
                    explanation=(
                        "Farmers, sharecroppers, tenant farmers, and PACS crop-loan members are eligible "
                        "to enroll voluntarily under PMFBY."
                        if is_cultivator
                        else "Confirm whether you directly cultivate notified crops in the notified insurance unit."
                    ),
                )
            )
            verify_count += 1
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="Notified Crop & Season Cut-Off",
                    status="needs_verification",
                    explanation=(
                        f"Verify on pmfby.gov.in or with your PACS/bank whether your crop ({req.agricultural_activity}) "
                        f"and village/taluka are notified by {state} for the current season."
                    ),
                )
            )

        elif sid == "aif":
            eligible_org = any(
                k in applicant
                for k in ("cooperative", "pacs", "fpo", "shg", "entrepreneur", "farmer")
            )
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="Eligible Entity Type",
                    status="satisfied" if eligible_org else "needs_verification",
                    explanation=(
                        "PACS, Cooperative Societies, FPOs, SHGs, Farmers, and Agri-entrepreneurs are "
                        "explicitly listed as eligible entities under AIF."
                    ),
                )
            )
            is_infra = any(
                k in (land_cat + " " + activity + " " + (req.assistance_goal or "").lower())
                for k in ("storage", "warehouse", "cold", "processing", "grading", "infra", "custom hiring")
            )
            if is_infra:
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Eligible Post-Harvest / Community Asset Project",
                        status="satisfied",
                        explanation="Your stated focus aligns with AIF post-harvest or community farming assets.",
                    )
                )
            else:
                verify_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Eligible Post-Harvest / Community Asset Project",
                        status="needs_verification",
                        explanation=(
                            "AIF financing applies specifically to post-harvest infrastructure (warehouses, cold "
                            "storage, sorting/grading, primary processing) or viable community farming assets."
                        ),
                    )
                )

        elif sid == "fpo-10000":
            is_collective = any(k in applicant for k in ("fpo", "cooperative", "collective", "group"))
            if is_collective:
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Collective / Organization Structure",
                        status="satisfied",
                        explanation="Scheme targets farmer collectives (FPOs/Cooperatives) formed via Implementing Agencies.",
                    )
                )
            else:
                verify_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Collective Formation Requirement",
                        status="needs_verification",
                        explanation=(
                            "This scheme supports collectives of farmers (generally 300 in plains / 100 in hilly areas) "
                            "rather than single individuals acting alone."
                        ),
                    )
                )

        elif sid == "cooperative-pacs-dev":
            is_coop = any(k in applicant for k in ("cooperative", "pacs", "society"))
            if is_coop:
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Registered PACS / Cooperative Status",
                        status="satisfied",
                        explanation="Initiatives specifically target functional PACS, LAMPS, and cooperative societies.",
                    )
                )
            else:
                not_met_count += 1
                breakdown.append(
                    EligibilityCriterionResult(
                        criterion="Registered PACS / Cooperative Status",
                        status="not_met",
                        explanation="PACS Computerization applies to registered PACS/LAMPS recommended by State authorities, not individual farmers directly.",
                    )
                )

        else:
            # PMKSY, Soil Health Card, KCC
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="Beneficiary Fit",
                    status="satisfied",
                    explanation=(
                        f"Your profile ({req.applicant_type}) aligns with the listed beneficiary groups: "
                        f"{', '.join(scheme.applicable_beneficiaries or [])}."
                    ),
                )
            )
            verify_count += 1
            breakdown.append(
                EligibilityCriterionResult(
                    criterion="State Implementation & Document Verification",
                    status="needs_verification",
                    explanation=(
                        f"Confirm local implementation rules and required documents in {state} via the "
                        f"official portal ({scheme.official_portal_url})."
                    ),
                )
            )

        if not_met_count > 0:
            prelim_status = "May Not Qualify (Preliminary)"
            summary = (
                f"Based on your inputs, one or more core criteria for {scheme.short_name} do not appear "
                "to be met. Review the breakdown below and confirm with official authorities."
            )
        elif verify_count > 0:
            prelim_status = "Needs Verification"
            summary = (
                f"You meet initial profile conditions for {scheme.short_name}, but state-level notifications "
                "or supporting records require verification with the concerned authority."
            )
        else:
            prelim_status = "Likely Eligible (Preliminary)"
            summary = (
                f"Your inputs appear aligned with the primary verified criteria for {scheme.short_name}. "
                "Final eligibility is determined solely by the competent government authority."
            )

        # Fetch RAG chunks & official sources
        sources = [
            scheme_repository.source_to_out(s)
            for s in scheme_repository.get_sources_for_entity(db, "scheme", scheme.scheme_id)
        ]
        rag_sources: list[dict] = []
        try:
            hits = retrieval_service.retrieve(
                f"{scheme.name} eligibility {req.applicant_type} {state}", top_k=3
            )
            rag_sources = [
                {
                    "document_id": h.document_id,
                    "document_name": h.document_name,
                    "page": h.page,
                    "similarity": h.similarity,
                }
                for h in hits
            ]
        except EmbeddingServiceError:
            rag_sources = []

        norm_lang = language_service.normalize_language_input(req.language) or "en"
        if norm_lang == "auto":
            norm_lang = "en"

        if norm_lang != "en" and gemini_service.is_configured:
            try:
                lang_instr = language_service.build_language_instruction(norm_lang, "manual")
                translated_summary = gemini_service.generate_reply(
                    message=(
                        f"Translate this preliminary eligibility summary faithfully into {language_service.get_language_name(norm_lang)} "
                        f"without changing rules or promising approval:\n\n"
                        f"Status: {prelim_status}\nSummary: {summary}"
                    ),
                    response_language=norm_lang,
                    mode="manual",
                    custom_system_instruction=(
                        "You are Cooperative Connect AI. Translate the preliminary guidance faithfully "
                        "while preserving official scheme names.\n\n" + lang_instr
                    ),
                )
                summary = translated_summary
            except GeminiServiceError:
                pass

        return EligibilityResponse(
            scheme_id=scheme.scheme_id,
            scheme_name=scheme.name,
            preliminary_status=prelim_status,
            summary=summary,
            criteria_breakdown=breakdown,
            official_sources=sources,
            rag_sources=rag_sources,
            response_language=norm_lang,
        )


eligibility_service = EligibilityService()
