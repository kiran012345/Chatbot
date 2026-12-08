"""SQLite repository and clearly-marked demo directory seeding for Cooperative Societies."""

from sqlalchemy import exists, or_
from sqlalchemy.orm import Session

from app.database.connection import Base, SessionLocal, engine
from app.models.cooperative_models import (
    CooperativeAuditLogRecord,
    CooperativeDocumentRecord,
    CooperativeServiceRecord,
    CooperativeSocietyRecord,
)

# Clearly-marked UNVERIFIED demonstration entries (zero invented real names/reg numbers/contacts)
DEMO_DIRECTORY_ENTRIES: list[dict] = [
    {
        "society_name": "Sample Agricultural Credit Cooperative (Demo Record — Telangana)",
        "society_type": "Primary Agricultural Credit Societies (PACS)",
        "registration_number": None,
        "registration_date": None,
        "registration_status": "Unverified / Demo",
        "state": "Telangana",
        "district": "Warangal",
        "location": "Warangal District Headquarters (Approximate Demo Pin)",
        "address": "District Cooperative Central Region, Warangal, Telangana (Demonstration Entry)",
        "latitude": 17.9689,
        "longitude": 79.5941,
        "phone": None,
        "email": None,
        "website": "https://cooperation.gov.in/",
        "description": (
            "Unverified demonstration entry illustrating how Primary Agricultural Credit "
            "Societies (PACS) support seasonal crop credit, agricultural input distribution, "
            "and PMFBY insurance facilitation. Administrators can add or verify official society records."
        ),
        "descriptions_i18n": {
            "te": "ప్రాథమిక వ్యవసాయ సహకార క్రెడిట్ సంఘాల (PACS) సమాచారం కోసం నమూనా ప్రదర్శన నమోదు (ధృవీకరించబడలేదు). రైతులకు పంట రుణాలు మరియు ఎరువుల పంపిణీ సేవలను వివరిస్తుంది.",
            "hi": "प्राथमिक कृषि ऋण समितियों (PACS) की जानकारी दिखाने के लिए एक अप्रमाणित डेमो प्रविष्टि। अधिकृत प्रशासक सत्यापित रिकॉर्ड जोड़ सकते हैं।",
        },
        "membership_info": {
            "eligibility": "Generally adult cultivators/rural residents within the society's notified operational jurisdiction under the State Cooperative Act.",
            "required_documents": [
                "Prescribed membership application form",
                "Proof of identity & residence",
                "Land cultivation / agricultural activity declaration (varies by state bye-laws)",
            ],
            "application_process": "Apply through the local society office or District Cooperative Registrar channel subject to society bye-laws.",
            "membership_fees": "Varies by state and society bye-laws; confirm directly with the Registrar / society.",
            "rights_and_responsibilities": "Right to General Body voting (one member, one vote), dividends/patronage per bye-laws, and obligation to repay loans timely.",
        },
        "official_source": "Demonstration Directory Template (Unverified)",
        "last_verified_date": None,
        "verification_status": "Unverified",
        "is_demo_record": True,
        "services": [
            ("Agricultural credit", "Short-term and medium-term seasonal agricultural credit facilities."),
            ("Fertilizer and seed distribution", "Distribution of certified seeds and agricultural inputs to members."),
            ("Insurance assistance", "PMFBY crop insurance facilitation for borrowing and non-borrowing members."),
        ],
    },
    {
        "society_name": "Sample Dairy Producers Cooperative (Demo Record — Andhra Pradesh)",
        "society_type": "Dairy Cooperatives",
        "registration_number": None,
        "registration_date": None,
        "registration_status": "Unverified / Demo",
        "state": "Andhra Pradesh",
        "district": "Guntur",
        "location": "Guntur District Region (Approximate Demo Pin)",
        "address": "Guntur Dairy Cooperative Zone, Andhra Pradesh (Demonstration Entry)",
        "latitude": 16.3067,
        "longitude": 80.4365,
        "phone": None,
        "email": None,
        "website": "https://cooperation.gov.in/",
        "description": (
            "Unverified demonstration entry illustrating Dairy Cooperative services including "
            "daily milk collection, quality testing, chilling, and dairy farmer marketing support."
        ),
        "descriptions_i18n": {
            "te": "పాల ఉత్పత్తిదారుల సహకార సంఘం సేవలను చూపే నమూనా ప్రదర్శన నమోదు (ధృవీకరించబడలేదు).",
            "hi": "डेयरी उत्पादक सहकारी समिति की सेवाओं को दर्शाने वाली अप्रमाणित डेमो प्रविष्टि।",
        },
        "membership_info": {
            "eligibility": "Milk-producing farmers residing within the village society milk-shed jurisdiction.",
            "required_documents": [
                "Membership application form",
                "Identity & local address verification",
                "Share capital receipt per bye-laws",
            ],
            "application_process": "Submit application to the village dairy cooperative Managing Committee per applicable State Cooperative Act.",
            "membership_fees": "Defined in the respective society's registered bye-laws.",
            "rights_and_responsibilities": "Transparent milk testing/payment access, AGM voting rights, and quality milk supply obligations.",
        },
        "official_source": "Demonstration Directory Template (Unverified)",
        "last_verified_date": None,
        "verification_status": "Unverified",
        "is_demo_record": True,
        "services": [
            ("Dairy collection", "Daily village-level milk procurement and fat/SNF quality testing."),
            ("Agricultural marketing", "Collective processing and fair market access for milk producers."),
            ("Storage and warehousing", "Bulk milk cooling and cold-chain support."),
        ],
    },
    {
        "society_name": "Sample Farmer Producer Cooperative (Demo Record — Tamil Nadu)",
        "society_type": "Farmer Producer Organizations",
        "registration_number": None,
        "registration_date": None,
        "registration_status": "Unverified / Demo",
        "state": "Tamil Nadu",
        "district": "Coimbatore",
        "location": "Coimbatore District Region (Approximate Demo Pin)",
        "address": "Coimbatore Cooperative Agricultural Marketing Zone, Tamil Nadu (Demonstration Entry)",
        "latitude": 11.0168,
        "longitude": 76.9558,
        "phone": None,
        "email": None,
        "website": "https://www.enam.gov.in/",
        "description": (
            "Unverified demonstration entry showing Farmer Producer Organization (FPO) "
            "cooperative capabilities such as collective produce aggregation, grading, "
            "warehousing, and value-added marketing linkages."
        ),
        "descriptions_i18n": {
            "ta": "உழவர் உற்பத்தியாளர் கூட்டுறவு அமைப்பின் சேவைகளை விளக்கும் சரிபார்க்கப்படாத மாதிரி பதிவு.",
            "hi": "किसान उत्पादक संगठन (FPO) की सेवाओं को दर्शाने वाली अप्रमाणित डेमो प्रविष्टि।",
        },
        "membership_info": {
            "eligibility": "Primary agricultural producers / small & marginal farmers within the FPO cluster.",
            "required_documents": [
                "Producer membership form",
                "Identity & residence verification",
                "Farmer producer activity confirmation",
            ],
            "application_process": "Contact the cooperative FPO office or State Agriculture/Cooperation department.",
            "membership_fees": "Determined by the organization's registered bye-laws.",
            "rights_and_responsibilities": "Equal voting rights, collective input/marketing access, and participation in Annual General Meetings.",
        },
        "official_source": "Demonstration Directory Template (Unverified)",
        "last_verified_date": None,
        "verification_status": "Unverified",
        "is_demo_record": True,
        "services": [
            ("Agricultural marketing", "Collective crop aggregation, grading, and e-NAM market linkages."),
            ("Storage and warehousing", "Shared post-harvest storage support."),
            ("Savings and financial services", "Member credit facilitation and scheme advisory."),
        ],
    },
]


def init_cooperative_tables_and_seed() -> None:
    """Create cooperative directory tables safely and seed demo templates once if empty."""
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(CooperativeSocietyRecord).count() == 0:
            for item in DEMO_DIRECTORY_ENTRIES:
                services_data = item.get("services", [])
                soc = CooperativeSocietyRecord(
                    society_name=item["society_name"],
                    society_type=item["society_type"],
                    registration_number=item["registration_number"],
                    registration_date=item["registration_date"],
                    registration_status=item["registration_status"],
                    state=item["state"],
                    district=item["district"],
                    location=item["location"],
                    address=item["address"],
                    latitude=item["latitude"],
                    longitude=item["longitude"],
                    phone=item["phone"],
                    email=item["email"],
                    website=item["website"],
                    description=item["description"],
                    descriptions_i18n=item["descriptions_i18n"],
                    membership_info=item["membership_info"],
                    official_source=item["official_source"],
                    last_verified_date=item["last_verified_date"],
                    verification_status=item["verification_status"],
                    is_demo_record=item["is_demo_record"],
                )
                db.add(soc)
                db.flush()
                for s_name, s_desc in services_data:
                    db.add(
                        CooperativeServiceRecord(
                            society_id=soc.id,
                            service_name=s_name,
                            service_description=s_desc,
                        )
                    )
                db.add(
                    CooperativeAuditLogRecord(
                        society_id=soc.id,
                        action="demo_seeded",
                        changed_by="system",
                        change_summary="Seeded clearly-marked unverified demonstration template.",
                    )
                )
            db.commit()
    finally:
        db.close()


class CooperativeRepository:
    """SQLite CRUD, indexed search, services, documents, and audit log repository."""

    def get_by_id(self, db: Session, society_id: int) -> CooperativeSocietyRecord | None:
        return (
            db.query(CooperativeSocietyRecord)
            .filter(CooperativeSocietyRecord.id == society_id)
            .first()
        )

    def query_societies(
        self,
        db: Session,
        search_terms: list[str] | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        registration_status: str | None = None,
        verification_status: str | None = None,
        service_name: str | None = None,
        include_archived: bool = False,
        sort_by: str = "society_name",
        page: int = 1,
        page_size: int = 12,
    ) -> tuple[list[CooperativeSocietyRecord], int]:
        q = db.query(CooperativeSocietyRecord)
        if not include_archived:
            q = q.filter(CooperativeSocietyRecord.is_archived.is_(False))

        if search_terms:
            clauses = []
            for term in search_terms:
                like = f"%{term}%"
                clauses.extend(
                    [
                        CooperativeSocietyRecord.society_name.ilike(like),
                        CooperativeSocietyRecord.society_type.ilike(like),
                        CooperativeSocietyRecord.state.ilike(like),
                        CooperativeSocietyRecord.district.ilike(like),
                        CooperativeSocietyRecord.location.ilike(like),
                        CooperativeSocietyRecord.registration_number.ilike(like),
                    ]
                )
            q = q.filter(or_(*clauses))

        if state:
            q = q.filter(CooperativeSocietyRecord.state.ilike(state.strip()))
        if district:
            q = q.filter(CooperativeSocietyRecord.district.ilike(district.strip()))
        if category:
            q = q.filter(CooperativeSocietyRecord.society_type == category.strip())
        if registration_status:
            q = q.filter(
                CooperativeSocietyRecord.registration_status == registration_status.strip()
            )
        if verification_status:
            q = q.filter(
                CooperativeSocietyRecord.verification_status == verification_status.strip()
            )
        if service_name:
            srv_like = f"%{service_name.strip()}%"
            q = q.filter(
                exists().where(
                    (CooperativeServiceRecord.society_id == CooperativeSocietyRecord.id)
                    & (CooperativeServiceRecord.service_name.ilike(srv_like))
                )
            )

        total = q.count()

        if sort_by == "recently_added":
            q = q.order_by(
                CooperativeSocietyRecord.created_at.desc(),
                CooperativeSocietyRecord.id.desc(),
            )
        elif sort_by == "society_category":
            q = q.order_by(
                CooperativeSocietyRecord.society_type.asc(),
                CooperativeSocietyRecord.society_name.asc(),
            )
        else:
            q = q.order_by(
                CooperativeSocietyRecord.society_name.asc(),
                CooperativeSocietyRecord.id.asc(),
            )

        items = q.offset((page - 1) * page_size).limit(page_size).all()
        return items, total

    def get_category_counts(self, db: Session) -> dict[str, int]:
        rows = (
            db.query(CooperativeSocietyRecord.society_type)
            .filter(CooperativeSocietyRecord.is_archived.is_(False))
            .all()
        )
        counts: dict[str, int] = {}
        for (stype,) in rows:
            counts[stype] = counts.get(stype, 0) + 1
        return counts

    def get_locations(self, db: Session) -> tuple[list[str], dict[str, list[str]], list[str]]:
        rows = (
            db.query(CooperativeSocietyRecord.state, CooperativeSocietyRecord.district)
            .filter(CooperativeSocietyRecord.is_archived.is_(False))
            .all()
        )
        districts_map: dict[str, set[str]] = {}
        for st, dist in rows:
            if not st:
                continue
            districts_map.setdefault(st, set())
            if dist:
                districts_map[st].add(dist)

        states = sorted(districts_map.keys())
        districts_by_state = {st: sorted(districts_map[st]) for st in states}

        srv_rows = (
            db.query(CooperativeServiceRecord.service_name)
            .join(
                CooperativeSocietyRecord,
                CooperativeServiceRecord.society_id == CooperativeSocietyRecord.id,
            )
            .filter(CooperativeSocietyRecord.is_archived.is_(False))
            .distinct()
            .all()
        )
        services = sorted({s for (s,) in srv_rows if s})
        return states, districts_by_state, services

    def create(self, db: Session, record: CooperativeSocietyRecord) -> CooperativeSocietyRecord:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    def save(self, db: Session, record: CooperativeSocietyRecord) -> CooperativeSocietyRecord:
        db.add(record)
        db.commit()
        db.refresh(record)
        return record

    def replace_services(
        self,
        db: Session,
        society_id: int,
        services: list[tuple[str, str]],
        replace: bool = False,
    ) -> list[CooperativeServiceRecord]:
        if replace:
            db.query(CooperativeServiceRecord).filter(
                CooperativeServiceRecord.society_id == society_id
            ).delete(synchronize_session=False)

        existing_names = {
            s.service_name.lower()
            for s in db.query(CooperativeServiceRecord)
            .filter(CooperativeServiceRecord.society_id == society_id)
            .all()
        }
        for name, desc in services:
            clean_name = name.strip()
            if not clean_name:
                continue
            if not replace and clean_name.lower() in existing_names:
                continue
            db.add(
                CooperativeServiceRecord(
                    society_id=society_id,
                    service_name=clean_name,
                    service_description=desc.strip(),
                )
            )
        db.commit()
        return (
            db.query(CooperativeServiceRecord)
            .filter(CooperativeServiceRecord.society_id == society_id)
            .order_by(CooperativeServiceRecord.id.asc())
            .all()
        )

    def add_document(
        self, db: Session, doc: CooperativeDocumentRecord
    ) -> CooperativeDocumentRecord:
        db.add(doc)
        db.commit()
        db.refresh(doc)
        return doc

    def get_document(
        self, db: Session, society_id: int, document_id: int
    ) -> CooperativeDocumentRecord | None:
        return (
            db.query(CooperativeDocumentRecord)
            .filter(
                CooperativeDocumentRecord.society_id == society_id,
                CooperativeDocumentRecord.id == document_id,
            )
            .first()
        )

    def add_audit_log(
        self,
        db: Session,
        society_id: int,
        action: str,
        changed_by: str,
        change_summary: str,
    ) -> CooperativeAuditLogRecord:
        rec = CooperativeAuditLogRecord(
            society_id=society_id,
            action=action,
            changed_by=changed_by,
            change_summary=change_summary,
        )
        db.add(rec)
        db.commit()
        db.refresh(rec)
        return rec

    def get_audit_logs(
        self, db: Session, society_id: int
    ) -> list[CooperativeAuditLogRecord]:
        return (
            db.query(CooperativeAuditLogRecord)
            .filter(CooperativeAuditLogRecord.society_id == society_id)
            .order_by(
                CooperativeAuditLogRecord.created_at.desc(),
                CooperativeAuditLogRecord.id.desc(),
            )
            .all()
        )


cooperative_repository = CooperativeRepository()
