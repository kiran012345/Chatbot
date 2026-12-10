"""Protected Admin Report Generation and CSV/PDF Export routes."""

from fastapi import APIRouter, Depends, HTTPException, Query
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.models.analytics_models import (
    GrievanceReportResponse,
    SchemeReportResponse,
)
from app.services.analytics_service import AnalyticsValidationError
from app.services.report_service import report_service
from app.utils.auth import require_admin

router = APIRouter(
    prefix="/api/reports",
    tags=["Reports"],
    dependencies=[Depends(require_admin)],
)


@router.get("/grievances", response_model=GrievanceReportResponse, summary="Get grievance summary report (Admin)")
def grievance_report(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> GrievanceReportResponse:
    try:
        return report_service.build_grievance_report(
            db, start_date=start_date, end_date=end_date, state=state, district=district, category=category, status=status
        )
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/schemes", response_model=SchemeReportResponse, summary="Get scheme engagement report (Admin)")
def scheme_report(
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> SchemeReportResponse:
    try:
        return report_service.build_scheme_report(db, start_date=start_date, end_date=end_date)
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/export/csv", summary="Export filtered analytics report as CSV (Admin)")
def export_csv_report(
    report_type: str = Query(default="grievances", pattern="^(grievances|schemes|chatbot)$"),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> Response:
    try:
        csv_bytes, filename = report_service.export_csv(
            db,
            report_type=report_type,
            start_date=start_date,
            end_date=end_date,
            state=state,
            district=district,
            category=category,
            status=status,
        )
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.get("/export/pdf", summary="Export filtered analytics report as PDF (Admin)")
def export_pdf_report(
    report_type: str = Query(default="grievances", pattern="^(grievances|schemes|chatbot)$"),
    start_date: str | None = Query(default=None),
    end_date: str | None = Query(default=None),
    state: str | None = Query(default=None),
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    status: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> Response:
    try:
        pdf_bytes, filename = report_service.export_pdf(
            db,
            report_type=report_type,
            start_date=start_date,
            end_date=end_date,
            state=state,
            district=district,
            category=category,
            status=status,
        )
    except AnalyticsValidationError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
