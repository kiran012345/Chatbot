"""Cooperative Membership Guidance service reusing Task 6 LegalService, Jurisdictions & RAG."""

from sqlalchemy.orm import Session

from app.database.legal_repository import legal_repository
from app.database.scheme_repository import scheme_repository
from app.models.cooperative_models import (
    MembershipAskRequest,
    MembershipGuideResponse,
    MembershipGuideSection,
)
from app.models.legal_models import LegalAskRequest, LegalAskResponse
from app.services.embedding_service import EmbeddingServiceError
from app.services.jurisdiction_service import jurisdiction_service
from app.services.language_service import language_service
from app.services.legal_service import legal_service
from app.services.retrieval_service import retrieval_service


class MembershipService:
    """Provides jurisdiction-aware membership guidance and RAG Q&A without duplicating legal infrastructure."""

    def get_membership_guidance(
        self,
        db: Session,
        jurisdiction_id: str = "central-mscs",
        society_type: str = "Primary Agricultural Credit Societies (PACS)",
        language: str = "en",
    ) -> MembershipGuideResponse:
        jur = jurisdiction_service.get_jurisdiction(db, jurisdiction_id)
        norm_lang = language_service.normalize_language_input(language) or "en"
        if norm_lang == "auto":
            norm_lang = "en"

        official_sources = [
            {
                "title": s.document_name,
                "url": s.official_url,
                "authority": s.issuing_authority,
                "last_verified_date": s.last_verified_date,
            }
            for s in scheme_repository.get_sources_for_entity(db, "legal", jur.jurisdiction_id)
        ]

        rag_excerpts: list[dict] = []
        try:
            hits = retrieval_service.retrieve(
                f"cooperative society membership eligibility rights duties voting termination {jur.name} {society_type}",
                top_k=4,
            )
            rag_excerpts = [
                {
                    "document_id": h.document_id,
                    "document_name": h.document_name,
                    "page": h.page,
                    "similarity": h.similarity,
                    "text": h.text[:400],
                }
                for h in hits
            ]
        except EmbeddingServiceError:
            rag_excerpts = []

        sections = [
            MembershipGuideSection(
                title="1. Who Can Become a Member",
                content=(
                    f"General eligibility depends on the applicable law ({jur.primary_legislation}) and the society's "
                    f"registered bye-laws for {society_type}. Typically, competent adult individuals residing or working "
                    "within the society's area of operation, and permitted classes such as self-help groups or primary "
                    "societies, may apply."
                ),
                points=[
                    "Must satisfy statutory age and legal capacity requirements.",
                    "Must reside or conduct eligible agricultural/economic activity within the society's operational jurisdiction.",
                    "Must not hold disqualifying competing business or conflict of interest barred by the society's bye-laws.",
                ],
            ),
            MembershipGuideSection(
                title="2. Membership Eligibility & Verification",
                content=(
                    "Do not assume uniform state-wide eligibility thresholds. Exact share capital, nominal vs active "
                    "member categories, and borrower conditions are governed strictly by registered society bye-laws."
                ),
                points=[
                    "Check whether ordinary, nominal, or associate membership tiers apply.",
                    "Confirm landholding, dairy supply, or occupational conditions directly in the society's bye-laws.",
                ],
            ),
            MembershipGuideSection(
                title="3. Application Process",
                content=(
                    "Applicants generally submit the prescribed membership form with supporting identity/residence documents "
                    "and prescribed admission/share amount to the society's Managing Committee / Board for consideration."
                ),
                points=[
                    "Obtain the application form from the society secretary/office or official state cooperative portal.",
                    "Attach identity, residence, and any activity-specific declarations required by bye-laws.",
                    "Board/Committee reviews eligibility and records admission decisions; statutory appeal routes apply to wrongful refusal.",
                ],
            ),
            MembershipGuideSection(
                title="4. Rights of Cooperative Members",
                content="Cooperative principles recognize democratic member control and equitable participation.",
                points=[
                    "Attend and participate in Annual and Special General Body Meetings.",
                    "Democratic voting principle (typically one member, one vote, subject to governing Act rules).",
                    "Access fair society services, audited financial reports, and patronage/dividend per bye-laws.",
                ],
            ),
            MembershipGuideSection(
                title="5. Responsibilities of Members",
                content="Members uphold financial integrity and participatory governance.",
                points=[
                    "Abide by the Act, Rules, and registered bye-laws of the society.",
                    "Repay credit/dues on schedule and utilize member services faithfully.",
                    "Participate constructively in General Body oversight and elections.",
                ],
            ),
            MembershipGuideSection(
                title="6. Voting & Democratic Participation",
                content=(
                    "Active participation thresholds (such as minimum attendance or patronage to vote or contest board elections) "
                    "vary across State Cooperative Acts and the Multi-State Cooperative Societies Act, 2002."
                ),
                points=[
                    "Verify active-member voter list deadlines prior to cooperative elections.",
                    "Check quorum and proxy restrictions (in-person voting rules generally apply to primary members).",
                ],
            ),
            MembershipGuideSection(
                title="7. Withdrawal or Termination of Membership",
                content=(
                    "A member may apply to withdraw voluntarily per bye-law notice periods after clearing dues, or face "
                    "cessation/expulsion only through statutory notice and fair hearing procedures defined by law."
                ),
                points=[
                    "Voluntary resignation generally requires settlement of any outstanding society loans or guarantees.",
                    "Involuntary removal requires due notice, opportunity to be heard, and compliance with Registrar/General Body rules.",
                ],
            ),
            MembershipGuideSection(
                title="8. Where to Raise Membership-Related Complaints",
                content=(
                    "Membership denials, irregular removals, or governance disputes can be escalated through society internal "
                    "redressal, the State Registrar of Cooperative Societies / Central Registrar (CRCS), cooperative tribunals/arbitration, "
                    "or tracked via Cooperative Connect's Grievance Portal."
                ),
                points=[
                    f"Registrar Authority for this jurisdiction: {jur.competent_authority}",
                    "Use the Cooperative Connect Grievance Registration module to document and track society complaints.",
                ],
            ),
        ]

        return MembershipGuideResponse(
            jurisdiction_name=jur.name,
            jurisdiction_id=jur.jurisdiction_id,
            society_type=society_type,
            response_language=norm_lang,
            guidance_disclaimer=(
                "General educational guidance only. Membership criteria, fees, forms, and appeal timelines vary by "
                f"State Act and registered society bye-laws. Authoritative Act for {jur.name}: {jur.primary_legislation}."
            ),
            sections=sections,
            official_sources=official_sources,
            rag_excerpts=rag_excerpts,
            rag_grounded=len(rag_excerpts) > 0,
        )

    def ask_membership_question(
        self,
        db: Session,
        payload: MembershipAskRequest,
    ) -> LegalAskResponse:
        enriched_question = (
            f"[Cooperative Membership Question | Society Category: {payload.society_type}] "
            f"{payload.question.strip()}"
        )
        legal_req = LegalAskRequest(
            question=enriched_question,
            jurisdiction_id=payload.jurisdiction_id,
            topic_id="membership-rights",
            language=payload.language,
        )
        return legal_service.ask_legal_question(db, legal_req)


membership_service = MembershipService()
