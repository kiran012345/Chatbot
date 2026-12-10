"""Backend search, filtering, sorting, and multilingual query expansion for Cooperatives."""

from sqlalchemy.orm import Session

from app.database.cooperative_repository import cooperative_repository
from app.models.cooperative_models import (
    COOPERATIVE_CATEGORIES,
    STANDARD_COOPERATIVE_SERVICES,
    CooperativeCategoryCountOut,
    CooperativeListResponse,
    CooperativeLocationsResponse,
    CooperativeServiceItemOut,
    CooperativeSocietyRecord,
    CooperativeSummaryOut,
)

# Multilingual keyword expansion so rural users can search using native category words
MULTILINGUAL_SEARCH_SYNONYMS: dict[str, list[str]] = {
    "pacs": ["Primary Agricultural Credit Societies", "Agricultural credit"],
    "credit": ["Primary Agricultural Credit Societies", "Agricultural credit"],
    "రుణ": ["Primary Agricultural Credit Societies", "Agricultural credit"],
    "ऋण": ["Primary Agricultural Credit Societies", "Agricultural credit"],
    "కடன்": ["Primary Agricultural Credit Societies", "Agricultural credit"],
    "dairy": ["Dairy Cooperatives", "milk"],
    "milk": ["Dairy Cooperatives", "Dairy collection"],
    "పాలు": ["Dairy Cooperatives", "milk"],
    "డైరీ": ["Dairy Cooperatives"],
    "डेयरी": ["Dairy Cooperatives"],
    "दूध": ["Dairy Cooperatives"],
    "பால்": ["Dairy Cooperatives"],
    "ಹಾಲು": ["Dairy Cooperatives"],
    "പാൽ": ["Dairy Cooperatives"],
    "fpo": ["Farmer Producer Organizations", "Farmer Producer"],
    "farmer": ["Farmer Producer Organizations", "Agricultural"],
    "రైతు": ["Farmer Producer Organizations", "Primary Agricultural Credit Societies"],
    "किसान": ["Farmer Producer Organizations", "Primary Agricultural Credit Societies"],
    "விவசாய": ["Farmer Producer Organizations", "Primary Agricultural Credit Societies"],
    "housing": ["Housing Cooperatives"],
    "గృహ": ["Housing Cooperatives"],
    "आवास": ["Housing Cooperatives"],
    "fisheries": ["Fisheries Cooperatives"],
    "చేప": ["Fisheries Cooperatives"],
    "मत्स्य": ["Fisheries Cooperatives"],
    "consumer": ["Consumer Cooperatives"],
    "marketing": ["Agricultural Marketing Cooperatives"],
}


def expand_multilingual_terms(query: str | None) -> list[str] | None:
    if not query or not query.strip():
        return None
    cleaned = query.strip()
    terms: list[str] = [cleaned]
    lowered = cleaned.lower()
    for token, aliases in MULTILINGUAL_SEARCH_SYNONYMS.items():
        if token in lowered:
            for alias in aliases:
                if alias not in terms:
                    terms.append(alias)
    return terms


def to_summary_out(rec: CooperativeSocietyRecord) -> CooperativeSummaryOut:
    return CooperativeSummaryOut(
        id=rec.id,
        society_name=rec.society_name,
        society_type=rec.society_type,
        registration_number=rec.registration_number,
        registration_date=rec.registration_date,
        registration_status=rec.registration_status,
        state=rec.state,
        district=rec.district,
        location=rec.location,
        address=rec.address,
        latitude=rec.latitude,
        longitude=rec.longitude,
        phone=rec.phone,
        email=rec.email,
        website=rec.website,
        description=rec.description,
        descriptions_i18n=rec.descriptions_i18n or {},
        official_source=rec.official_source,
        last_verified_date=rec.last_verified_date,
        verification_status=rec.verification_status,
        verified_by=rec.verified_by,
        verified_at=rec.verified_at,
        is_archived=rec.is_archived,
        is_demo_record=rec.is_demo_record,
        services=[
            CooperativeServiceItemOut(
                id=s.id,
                society_id=s.society_id,
                service_name=s.service_name,
                service_description=s.service_description,
            )
            for s in (rec.services or [])
        ],
        created_at=rec.created_at,
        updated_at=rec.updated_at,
    )


class CooperativeSearchService:
    """Server-side search, filter, sort, and location metadata engine."""

    def search_societies(
        self,
        db: Session,
        q: str | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        registration_status: str | None = None,
        verification_status: str | None = None,
        service: str | None = None,
        include_archived: bool = False,
        sort_by: str = "society_name",
        page: int = 1,
        page_size: int = 12,
    ) -> CooperativeListResponse:
        terms = expand_multilingual_terms(q)
        items, total = cooperative_repository.query_societies(
            db=db,
            search_terms=terms,
            state=state,
            district=district,
            category=category,
            registration_status=registration_status,
            verification_status=verification_status,
            service_name=service,
            include_archived=include_archived,
            sort_by=sort_by,
            page=page,
            page_size=page_size,
        )
        return CooperativeListResponse(
            societies=[to_summary_out(r) for r in items],
            total=total,
            page=page,
            page_size=page_size,
        )

    def list_categories(self, db: Session) -> list[CooperativeCategoryCountOut]:
        counts = cooperative_repository.get_category_counts(db)
        return [
            CooperativeCategoryCountOut(name=cat, count=counts.get(cat, 0))
            for cat in COOPERATIVE_CATEGORIES
        ]

    def list_locations(self, db: Session) -> CooperativeLocationsResponse:
        states, districts_by_state, db_services = cooperative_repository.get_locations(db)
        merged_services = sorted(set(STANDARD_COOPERATIVE_SERVICES) | set(db_services))
        return CooperativeLocationsResponse(
            states=states,
            districts_by_state=districts_by_state,
            available_services=merged_services,
        )


cooperative_search_service = CooperativeSearchService()
