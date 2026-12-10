"""SQLite repository and verified seed data for Cooperative Legal Assistance."""

from sqlalchemy.orm import Session

from app.database.connection import Base, SessionLocal, engine
from app.models.legal_models import JurisdictionRecord, LegalTopicRecord
from app.models.scheme_models import OfficialSourceRecord


def _seed_jurisdictions() -> list[dict]:
    return [
        {
            "jurisdiction_id": "central-mscs",
            "name": "Central / Multi-State (All India)",
            "level": "Central",
            "primary_legislation": "Multi-State Cooperative Societies Act, 2002 (as amended in 2023) & MSCS Rules, 2002",
            "competent_authority": "Central Registrar of Cooperative Societies (CRCS), Ministry of Cooperation",
            "model_bye_laws_note": (
                "Applies ONLY to cooperative societies whose objects are not confined to one State and "
                "which serve members in more than one State. Does not override State Acts for single-state societies."
            ),
            "registration_notes": [
                "Applies when the proposed cooperative society operates across two or more States.",
                "Promoters from at least two States are required as prescribed under Section 6 of the MSCS Act, 2002.",
                "Applications are filed online via the CRCS portal (crcs.gov.in) along with bye-laws, feasibility report, and NOC/bank balance details.",
            ],
            "official_portal": "https://crcs.gov.in",
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "jurisdiction_id": "ap-coop",
            "name": "Andhra Pradesh",
            "level": "State",
            "primary_legislation": "Andhra Pradesh Cooperative Societies Act, 1964 & AP Mutually Aided Cooperative Societies Act, 1995",
            "competent_authority": "Registrar of Cooperative Societies, Government of Andhra Pradesh",
            "model_bye_laws_note": (
                "State-level cooperative societies in Andhra Pradesh are governed by the AP Cooperative "
                "Societies Act, 1964 (or APMACS Act, 1995 for mutually aided societies), state rules, and "
                "the society's registered bye-laws—not the Central MSCS Act."
            ),
            "registration_notes": [
                "Verify whether the society will register under the APCS Act, 1964 or the APMACS Act, 1995.",
                "Check minimum promoter/member count, area of operation, and share capital under AP Cooperative Rules.",
                "Submit proposed bye-laws and prescribed forms to the District Cooperative Officer / Registrar.",
            ],
            "official_portal": "https://cooperation.ap.gov.in",
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "jurisdiction_id": "tg-coop",
            "name": "Telangana",
            "level": "State",
            "primary_legislation": "Telangana Cooperative Societies Act, 1964 & Telangana Mutually Aided Cooperative Societies Act, 1995",
            "competent_authority": "Registrar of Cooperative Societies, Government of Telangana",
            "model_bye_laws_note": (
                "Single-state societies in Telangana follow Telangana Cooperative legislation, state "
                "model bye-laws adopted by the Registrar, and their own registered bye-laws."
            ),
            "registration_notes": [
                "Choose between the Telangana Cooperative Societies Act, 1964 and the Telangana Mutually Aided Cooperative Societies Act, 1995.",
                "Prepare promoter member lists, proposed bye-laws, and economic viability/bank details as per State Rules.",
                "File with the District Cooperative Officer / Registrar having territorial jurisdiction.",
            ],
            "official_portal": "https://cooperation.telangana.gov.in",
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "jurisdiction_id": "tn-coop",
            "name": "Tamil Nadu",
            "level": "State",
            "primary_legislation": "Tamil Nadu Cooperative Societies Act, 1983 & TN Cooperative Societies Rules, 1988",
            "competent_authority": "Registrar of Cooperative Societies, Government of Tamil Nadu",
            "model_bye_laws_note": (
                "Cooperatives operating within Tamil Nadu are governed by the TN Cooperative Societies "
                "Act, 1983, the 1988 Rules, and the individual society's registered bye-laws."
            ),
            "registration_notes": [
                "Verify society classification and minimum member threshold under the TN Cooperative Societies Act, 1983.",
                "Prepare model-aligned bye-laws and organizational statements for the Deputy Registrar / Circle office.",
                "Ensure statutory compliance and registration certificate issuance before commencing society business.",
            ],
            "official_portal": "https://www.rcs.tn.gov.in",
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "jurisdiction_id": "ka-coop",
            "name": "Karnataka",
            "level": "State",
            "primary_legislation": "Karnataka Cooperative Societies Act, 1959 & Karnataka Souharda Sahakari Act, 1997",
            "competent_authority": "Registrar of Cooperative Societies, Government of Karnataka",
            "model_bye_laws_note": (
                "Karnataka recognizes societies under the Karnataka Cooperative Societies Act, 1959 as well "
                "as Souharda cooperatives under the 1997 Act; Central MSCS Act applies only to multi-state societies."
            ),
            "registration_notes": [
                "Determine whether to register under the Karnataka Cooperative Societies Act, 1959 or the Souharda Sahakari Act, 1997.",
                "Confirm promoter eligibility, share capital deposit, and area of operation per State Rules.",
                "Submit application and proposed bye-laws to the jurisdictional Assistant/Deputy Registrar.",
            ],
            "official_portal": "https://sahakara.karnataka.gov.in",
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "jurisdiction_id": "kl-coop",
            "name": "Kerala",
            "level": "State",
            "primary_legislation": "Kerala Cooperative Societies Act, 1969 & Kerala Cooperative Societies Rules, 1969",
            "competent_authority": "Registrar of Cooperative Societies, Government of Kerala",
            "model_bye_laws_note": (
                "Cooperative societies within Kerala are governed by the Kerala Cooperative Societies Act, 1969, "
                "the 1969 Rules, and individual society bye-laws approved by the Registrar."
            ),
            "registration_notes": [
                "Verify society classification and overlapping-area rules under the Kerala Cooperative Societies Act, 1969.",
                "Prepare promoter signatures, proposed bye-laws, and feasibility details as required under Kerala Rules.",
                "Submit to the Assistant Registrar (General) / Joint Registrar having jurisdiction.",
            ],
            "official_portal": "https://cooperation.kerala.gov.in",
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
    ]


def _seed_legal_topics() -> list[dict]:
    return [
        {
            "topic_id": "registration",
            "category_number": 1,
            "title": "Cooperative Society Registration",
            "short_description": "Legal conditions, promoter rules, bye-law drafting, and authority scrutiny for registering a new cooperative.",
            "overview": (
                "Registration gives a cooperative society separate legal personality, perpetual succession, "
                "and capacity to hold property and enter into contracts. Exact minimum promoter numbers, forms, "
                "and fees depend on whether the society is single-state (State Act) or multi-state (MSCS Act)."
            ),
            "central_vs_state_distinction": (
                "Single-state cooperatives must register under the respective State Cooperative Societies Act with the "
                "State Registrar. Only societies serving members across two or more States register under the "
                "Multi-State Cooperative Societies Act, 2002 with the Central Registrar."
            ),
            "model_vs_society_byelaws_note": (
                "Model bye-laws serve as reference templates; legal binding force arises only when a society adopts "
                "its own bye-laws and gets them registered by the competent Registrar."
            ),
            "key_provisions": [
                "Verify single-state vs. multi-state area of operation before selecting legislation.",
                "Meet minimum adult promoter membership and non-overlapping area rules under the applicable Act.",
                "Obtain Registration Certificate before using the word 'Cooperative' in official transactions.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "society-types",
            "category_number": 2,
            "title": "Types of Cooperative Societies",
            "short_description": "Credit (PACS), dairy, marketing, consumer, housing, fishery, farming, and multi-purpose cooperatives.",
            "overview": (
                "Cooperative statutes classify societies based on their primary economic object—such as Primary "
                "Agricultural Credit Societies (PACS), Dairy Cooperatives, Agricultural Marketing Societies, "
                "Consumer Cooperatives, Housing Cooperatives, and Labour/Fishery Cooperatives."
            ),
            "central_vs_state_distinction": (
                "Classifications and sub-categories vary by State Cooperative Rules, whereas the MSCS Act, 2002 "
                "also recognizes national and multi-state cooperative societies across sectors."
            ),
            "model_vs_society_byelaws_note": (
                "A society's objects clause in its registered bye-laws defines its permitted activities and "
                "statutory classification."
            ),
            "key_provisions": [
                "Primary societies serve individual members directly at village or block level.",
                "Federal / Apex societies have other cooperative societies as members at district, state, or national level.",
                "Multi-purpose PACS may diversify activities when permitted by State-adopted bye-laws.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "membership-rights",
            "category_number": 3,
            "title": "Membership Rights and Responsibilities",
            "short_description": "Democratic voting ('one member, one vote'), inspection of records, share redemption, and member duties.",
            "overview": (
                "Members are both owners and users of a cooperative society. Core rights typically include "
                "attending General Body Meetings, voting on a 'one member, one vote' basis, receiving notices, "
                "inspecting specified books, and participating in surplus/dividend distribution where declared."
            ),
            "central_vs_state_distinction": (
                "Classes of membership (active, nominal, associate) and voting eligibility thresholds "
                "are governed specifically by the applicable State Act or MSCS Act."
            ),
            "model_vs_society_byelaws_note": (
                "Individual society bye-laws specify admission fees, minimum share purchase, attendance "
                "requirements, and grounds for disqualification or expulsion (subject to natural justice)."
            ),
            "key_provisions": [
                "Democratic control: one member, one vote regardless of share capital held (for regular members).",
                "Right to inspect bye-laws, audit reports, and member registers as permitted under the Act.",
                "Duty to adhere to registered bye-laws, attend meetings, and honor financial commitments to the society.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "management-governance",
            "category_number": 4,
            "title": "Society Management and Governance",
            "short_description": "Division of powers between the General Body, Board/Managing Committee, and Chief Executive/Secretary.",
            "overview": (
                "Cooperative governance balances supreme authority of the General Body of members with "
                "day-to-day oversight by an elected Board of Directors / Managing Committee and operational "
                "execution by a Chief Executive Officer or Secretary."
            ),
            "central_vs_state_distinction": (
                "Constitutional 97th Amendment principles, State Cooperative Acts, and the MSCS (Amendment) Act, 2023 "
                "establish governance norms, supersession safeguards, and transparency duties according to jurisdiction."
            ),
            "model_vs_society_byelaws_note": (
                "Society bye-laws detail committee structures, quorum rules, conflict-of-interest standards, "
                "and signing authorities within statutory limits."
            ),
            "key_provisions": [
                "Final authority vests in the General Body of members subject to the Act and Rules.",
                "Management vests in an elected Board/Managing Committee accountable to members.",
                "Mandatory maintenance of statutory registers, minutes books, and annual returns.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "board-of-directors",
            "category_number": 5,
            "title": "Board of Directors",
            "short_description": "Board composition, fiduciary duties, reservations, disqualifications, and meeting requirements.",
            "overview": (
                "The Board of Directors (or Managing Committee) formulates society policies, approves budgets "
                "for General Body sanction, admits members, oversees staff, and ensures statutory compliance."
            ),
            "central_vs_state_distinction": (
                "Maximum board size, term of office (typically 5 years under constitutional/statutory norms), "
                "and reserved seats (SC/ST and women) are prescribed by the governing State Act or MSCS Act."
            ),
            "model_vs_society_byelaws_note": (
                "Individual bye-laws set meeting frequency, sub-committee powers, and eligibility qualifications "
                "consistent with the parent statute."
            ),
            "key_provisions": [
                "Directors owe fiduciary duties of care, loyalty, and avoidance of conflicts of interest.",
                "Defaulting on society loans or undisclosed conflicts can trigger statutory disqualification.",
                "Restrictions on employing close relatives of directors exist in updated cooperative laws (e.g., MSCS Amendment 2023).",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "general-body-meetings",
            "category_number": 6,
            "title": "General Body Meetings",
            "short_description": "Annual General Meetings (AGM), Special General Meetings, quorum, and member resolutions.",
            "overview": (
                "The Annual General Meeting (AGM) is convened each year to review audited accounts, approve the "
                "annual budget and audit report, consider bye-law amendments, and approve surplus distribution."
            ),
            "central_vs_state_distinction": (
                "Statutory deadline for holding the AGM (commonly within 6 months of financial year close) and "
                "notice periods depend on the applicable State Cooperative Act or MSCS Act."
            ),
            "model_vs_society_byelaws_note": (
                "Individual society bye-laws prescribe notice delivery methods, quorum counts, and adjourned "
                "meeting procedures within statutory limits."
            ),
            "key_provisions": [
                "Annual approval of audited financial statements, audit compliance report, and annual budget.",
                "Special General Meetings may be requisitioned by members or the Registrar under statutory conditions.",
                "Bye-law amendments generally require a special majority at a duly convened General Body meeting and Registrar registration.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "elections",
            "category_number": 7,
            "title": "Elections",
            "short_description": "Cooperative election authorities, voter rolls, term limits, and fair election rules.",
            "overview": (
                "Cooperative laws mandate timely, impartial elections to the Board of Directors before the "
                "expiry of the outgoing board's term so democratic member control is preserved."
            ),
            "central_vs_state_distinction": (
                "State cooperatives conduct elections through the respective State Cooperative Election Commission / "
                "Authority as per State law, whereas multi-state societies conduct elections under the Cooperative "
                "Election Authority established by the MSCS (Amendment) Act, 2023."
            ),
            "model_vs_society_byelaws_note": (
                "Society bye-laws define constituency structure and candidate eligibility, while election timelines "
                "and returning officer procedures are controlled by statutory election rules."
            ),
            "key_provisions": [
                "Outgoing board must initiate election requests within the statutory window prior to term expiry.",
                "Preparation and publication of eligible voter lists with opportunity for objections.",
                "Secret ballot and independent supervision by the designated election authority.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "financial-management",
            "category_number": 8,
            "title": "Financial Management",
            "short_description": "Share capital, statutory reserve funds, investments, borrowing limits, and surplus disposal.",
            "overview": (
                "Cooperatives operate on member-contributed share capital, deposits/borrowings within "
                "permitted limits, and prudent surplus allocation—requiring mandatory transfers to statutory "
                "reserve funds and cooperative education funds before declaring dividends."
            ),
            "central_vs_state_distinction": (
                "Permitted investment avenues, maximum borrowing multiples, and reserve fund percentages "
                "(e.g., 25% of net profits under many Acts) are defined in the relevant State Act or MSCS Act."
            ),
            "model_vs_society_byelaws_note": (
                "Individual bye-laws specify share face value, maximum individual shareholding caps, and "
                "patronage rebate rules."
            ),
            "key_provisions": [
                "Mandatory allocation to Statutory Reserve Fund before dividend distribution.",
                "Borrowing and deposit acceptance restricted by statutory caps and RBI rules (for cooperative banks).",
                "Proper books of accounts maintained in prescribed formats.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "auditing-compliance",
            "category_number": 9,
            "title": "Auditing and Compliance",
            "short_description": "Annual statutory audit, auditor panels, rectification reports, and Registrar filings.",
            "overview": (
                "Every registered cooperative society must undergo an annual financial and compliance audit "
                "by a qualified auditor or cooperative audit department within statutory deadlines."
            ),
            "central_vs_state_distinction": (
                "State laws govern State Cooperative Audit Directorates or approved auditor panels, whereas "
                "MSCS Act societies select auditors from approved panels and submit returns to the Central Registrar."
            ),
            "model_vs_society_byelaws_note": (
                "Bye-laws require placing the audit report and rectification memo before the next AGM."
            ),
            "key_provisions": [
                "Annual audit of accounts within statutory period after financial year end.",
                "Submission of audit rectification report addressing any audit objections.",
                "Statutory inspection and inquiry powers vested in the Registrar upon complaint or default.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "dispute-resolution",
            "category_number": 10,
            "title": "Dispute Resolution",
            "short_description": "Internal grievance redressal, statutory arbitration, cooperative tribunals, and Co-operative Ombudsman.",
            "overview": (
                "Disputes touching the constitution, management, or business of a cooperative society—between "
                "members, past members, office-bearers, and the society—are generally resolved through statutory "
                "arbitration, Cooperative Tribunals, or designated Ombudsman mechanisms rather than ordinary civil suits."
            ),
            "central_vs_state_distinction": (
                "State disputes go to the State Registrar / Arbitrator / State Cooperative Tribunal under the "
                "State Act; multi-state society disputes are governed by Section 84 arbitration and the "
                "Co-operative Ombudsman provisions under the MSCS Act, 2002 (as amended in 2023)."
            ),
            "model_vs_society_byelaws_note": (
                "Bye-laws may outline internal grievance committees as a first step before statutory referral."
            ),
            "key_provisions": [
                "First raise grievances in writing with the Society Secretary / Managing Committee.",
                "Refer unresolved statutory disputes to the Registrar or Arbitrator under applicable law.",
                "Appeals typically lie before the designated Cooperative Tribunal.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
        {
            "topic_id": "closure-liquidation",
            "category_number": 11,
            "title": "Cooperative Society Closure and Liquidation",
            "short_description": "Voluntary winding up, Registrar-ordered liquidation, liquidator powers, and cancellation of registration.",
            "overview": (
                "A cooperative society may be wound up voluntarily by General Body resolution or by order "
                "of the Registrar after inquiry/inspection if membership falls below statutory minimums or "
                "the society ceases functioning."
            ),
            "central_vs_state_distinction": (
                "Winding-up triggers, liquidator appointment, creditor priority, and appeal rights are governed "
                "by the specific State Cooperative Act or Chapter X of the MSCS Act, 2002."
            ),
            "model_vs_society_byelaws_note": (
                "Registered bye-laws specify how any residual surplus after clearing all liabilities is applied "
                "(usually not distributed privately to members, but transferred to cooperative/public purposes as per statute)."
            ),
            "key_provisions": [
                "Appointment of a Liquidator who takes custody of society assets, books, and claims.",
                "Settlement of creditor liabilities in statutory priority order.",
                "Final cancellation of registration certificate upon completion of liquidation proceedings.",
            ],
            "last_verified_date": "2026-12-08",
            "verification_status": "verified",
        },
    ]


def _seed_legal_sources() -> list[dict]:
    return [
        {
            "source_id": "SRC-MSCS-2002",
            "entity_type": "legal",
            "entity_id": "central-mscs",
            "document_name": "Multi-State Cooperative Societies Act, 2002 & Amendment Act, 2023",
            "issuing_authority": "Ministry of Cooperation / Ministry of Law & Justice, Government of India",
            "official_url": "https://crcs.gov.in",
            "publication_date": "2023-08-03",
            "effective_date": "2023-08-03",
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Central / Multi-State",
            "document_version": "Act 39 of 2002 (Amended 2023)",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-AP-1964",
            "entity_type": "legal",
            "entity_id": "ap-coop",
            "document_name": "Andhra Pradesh Cooperative Societies Act, 1964 & APMACS Act, 1995",
            "issuing_authority": "Department of Cooperation, Government of Andhra Pradesh",
            "official_url": "https://cooperation.ap.gov.in",
            "publication_date": None,
            "effective_date": None,
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Andhra Pradesh",
            "document_version": "State Legislation Reference",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-TG-1964",
            "entity_type": "legal",
            "entity_id": "tg-coop",
            "document_name": "Telangana Cooperative Societies Act, 1964 & TMACS Act, 1995",
            "issuing_authority": "Department of Cooperation, Government of Telangana",
            "official_url": "https://cooperation.telangana.gov.in",
            "publication_date": None,
            "effective_date": None,
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Telangana",
            "document_version": "State Legislation Reference",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-TN-1983",
            "entity_type": "legal",
            "entity_id": "tn-coop",
            "document_name": "Tamil Nadu Cooperative Societies Act, 1983 & Rules, 1988",
            "issuing_authority": "Registrar of Cooperative Societies, Government of Tamil Nadu",
            "official_url": "https://www.rcs.tn.gov.in",
            "publication_date": None,
            "effective_date": None,
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Tamil Nadu",
            "document_version": "State Legislation Reference",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-KA-1959",
            "entity_type": "legal",
            "entity_id": "ka-coop",
            "document_name": "Karnataka Cooperative Societies Act, 1959 & Souharda Sahakari Act, 1997",
            "issuing_authority": "Department of Cooperation, Government of Karnataka",
            "official_url": "https://sahakara.karnataka.gov.in",
            "publication_date": None,
            "effective_date": None,
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Karnataka",
            "document_version": "State Legislation Reference",
            "verification_status": "verified",
            "is_outdated": False,
        },
        {
            "source_id": "SRC-KL-1969",
            "entity_type": "legal",
            "entity_id": "kl-coop",
            "document_name": "Kerala Cooperative Societies Act, 1969 & Rules, 1969",
            "issuing_authority": "Department of Cooperation, Government of Kerala",
            "official_url": "https://cooperation.kerala.gov.in",
            "publication_date": None,
            "effective_date": None,
            "last_verified_date": "2026-12-08",
            "applicable_jurisdiction": "Kerala",
            "document_version": "State Legislation Reference",
            "verification_status": "verified",
            "is_outdated": False,
        },
    ]


def init_legal_tables_and_seed() -> None:
    """Create legal tables and seed jurisdictions, topics, and legal sources if absent."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        for jur in _seed_jurisdictions():
            if not db.query(JurisdictionRecord).filter(JurisdictionRecord.jurisdiction_id == jur["jurisdiction_id"]).first():
                db.add(JurisdictionRecord(**jur))
        for topic in _seed_legal_topics():
            if not db.query(LegalTopicRecord).filter(LegalTopicRecord.topic_id == topic["topic_id"]).first():
                db.add(LegalTopicRecord(**topic))
        for src in _seed_legal_sources():
            if not db.query(OfficialSourceRecord).filter(OfficialSourceRecord.source_id == src["source_id"]).first():
                db.add(OfficialSourceRecord(**src))
        db.commit()
    finally:
        db.close()


class LegalRepository:
    """SQLite data access for cooperative legal jurisdictions and topics."""

    def list_jurisdictions(self, db: Session) -> list[JurisdictionRecord]:
        return (
            db.query(JurisdictionRecord)
            .order_by(JurisdictionRecord.level.asc(), JurisdictionRecord.name.asc())
            .all()
        )

    def get_jurisdiction(self, db: Session, jurisdiction_id: str) -> JurisdictionRecord | None:
        return (
            db.query(JurisdictionRecord)
            .filter(JurisdictionRecord.jurisdiction_id == jurisdiction_id)
            .first()
        )

    def list_topics(self, db: Session) -> list[LegalTopicRecord]:
        return (
            db.query(LegalTopicRecord)
            .order_by(LegalTopicRecord.category_number.asc())
            .all()
        )

    def get_topic(self, db: Session, topic_id: str) -> LegalTopicRecord | None:
        return (
            db.query(LegalTopicRecord)
            .filter(LegalTopicRecord.topic_id == topic_id)
            .first()
        )


legal_repository = LegalRepository()
