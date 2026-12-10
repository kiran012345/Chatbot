"""Public Cooperative Society Digital Directory, Search & Membership Guidance API routes."""

import time
from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.database.analytics_repository import analytics_repository
from app.database.connection import get_db
from app.models.cooperative_models import (
    CooperativeCategoryCountOut,
    CooperativeDetailOut,
    CooperativeDocumentOut,
    CooperativeListResponse,
    CooperativeLocationsResponse,
    CooperativeServiceItemOut,
    MembershipAskRequest,
    MembershipGuideResponse,
)
from app.models.legal_models import LegalAskResponse
from app.services.cooperative_search_service import cooperative_search_service
from app.services.cooperative_service import CooperativeServiceError, cooperative_service
from app.services.jurisdiction_service import JurisdictionServiceError
from app.services.legal_service import LegalServiceError
from app.services.membership_service import membership_service

router = APIRouter(prefix="/api/cooperatives", tags=["Cooperative Directory"])


@router.get("/categories", response_model=list[CooperativeCategoryCountOut], summary="List cooperative categories with counts")
def list_cooperative_categories(db: Session = Depends(get_db)) -> list[CooperativeCategoryCountOut]:
    return cooperative_search_service.list_categories(db)


@router.get("/locations", response_model=CooperativeLocationsResponse, summary="List available states, districts, and services")
def list_cooperative_locations(db: Session = Depends(get_db)) -> CooperativeLocationsResponse:
    return cooperative_search_service.list_locations(db)


@router.get("/search", response_model=CooperativeListResponse, summary="Search cooperative societies")
def search_cooperatives(
    q: str | None = Query(default=None, max_length=150),
    state: str | None = Query(default=None, max_length=100),
    district: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=120),
    registration_status: str | None = Query(default=None, max_length=60),
    verification_status: str | None = Query(default=None, max_length=40),
    service: str | None = Query(default=None, max_length=140),
    sort_by: str = Query(default="society_name", pattern="^(society_name|recently_added|society_category)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> CooperativeListResponse:
    return cooperative_search_service.search_societies(
        db=db,
        q=q,
        state=state,
        district=district,
        category=category,
        registration_status=registration_status,
        verification_status=verification_status,
        service=service,
        include_archived=False,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.get("/membership-guide", response_model=MembershipGuideResponse, summary="Get jurisdiction-aware membership guidance")
def get_membership_guide(
    jurisdiction_id: str = Query(default="central-mscs", max_length=60),
    society_type: str = Query(default="Primary Agricultural Credit Societies (PACS)", max_length=120),
    language: str = Query(default="en", max_length=50),
    db: Session = Depends(get_db),
) -> MembershipGuideResponse:
    try:
        return membership_service.get_membership_guidance(
            db=db,
            jurisdiction_id=jurisdiction_id,
            society_type=society_type,
            language=language,
        )
    except JurisdictionServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.post("/membership-ask", response_model=LegalAskResponse, summary="Ask a cooperative membership question via RAG")
def ask_membership_question(
    payload: MembershipAskRequest,
    db: Session = Depends(get_db),
) -> LegalAskResponse:
    started_at = time.perf_counter()
    try:
        result = membership_service.ask_membership_question(db, payload)
        elapsed_ms = round((time.perf_counter() - started_at) * 1000.0, 1)
        analytics_repository.log_event(
            db,
            event_type="legal_query",
            entity_type="membership",
            entity_id=payload.jurisdiction_id,
            language=result.response_language,
            metadata={
                "rag_used": result.rag_used,
                "success": True,
                "response_time_ms": elapsed_ms,
                "topic_label": "Cooperative Law & Governance",
            },
        )
        return result
    except (JurisdictionServiceError, LegalServiceError) as exc:
        elapsed_ms = round((time.perf_counter() - started_at) * 1000.0, 1)
        analytics_repository.log_event(
            db,
            event_type="legal_query",
            entity_type="membership",
            entity_id=payload.jurisdiction_id,
            language=payload.language,
            metadata={
                "rag_used": False,
                "success": False,
                "response_time_ms": elapsed_ms,
                "topic_label": "Cooperative Law & Governance",
            },
        )
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/", response_model=CooperativeListResponse, summary="List cooperative societies")
def list_cooperatives(
    q: str | None = Query(default=None, max_length=150),
    state: str | None = Query(default=None, max_length=100),
    district: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=120),
    registration_status: str | None = Query(default=None, max_length=60),
    verification_status: str | None = Query(default=None, max_length=40),
    service: str | None = Query(default=None, max_length=140),
    sort_by: str = Query(default="society_name", pattern="^(society_name|recently_added|society_category)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=50),
    db: Session = Depends(get_db),
) -> CooperativeListResponse:
    return cooperative_search_service.search_societies(
        db=db,
        q=q,
        state=state,
        district=district,
        category=category,
        registration_status=registration_status,
        verification_status=verification_status,
        service=service,
        include_archived=False,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )


@router.get("/{society_id}", response_model=CooperativeDetailOut, summary="Get cooperative society details")
def get_cooperative_details(
    society_id: int,
    db: Session = Depends(get_db),
) -> CooperativeDetailOut:
    try:
        return cooperative_service.get_society_detail(db, society_id, allow_archived=False)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{society_id}/services", response_model=list[CooperativeServiceItemOut], summary="List society services")
def get_cooperative_services(
    society_id: int,
    db: Session = Depends(get_db),
) -> list[CooperativeServiceItemOut]:
    try:
        return cooperative_service.get_services(db, society_id)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{society_id}/documents", response_model=list[CooperativeDocumentOut], summary="List permitted public society documents")
def get_cooperative_documents(
    society_id: int,
    db: Session = Depends(get_db),
) -> list[CooperativeDocumentOut]:
    try:
        return cooperative_service.get_public_documents(db, society_id)
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/{society_id}/documents/{document_id}/download", summary="Download/view a permitted society document")
def download_cooperative_document(
    society_id: int,
    document_id: int,
    db: Session = Depends(get_db),
) -> FileResponse:
    try:
        file_path, orig_name, mime_type = cooperative_service.get_document_file(
            db, society_id, document_id, allow_private=False
        )
    except CooperativeServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return FileResponse(
        path=str(file_path),
        media_type=mime_type,
        headers={"Content-Disposition": f'inline; filename="{orig_name}"'},
    )
