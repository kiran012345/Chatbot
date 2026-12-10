"""Safe CSV and PyMuPDF PDF report generation from real SQLite data."""

import csv
from datetime import datetime, timezone
import io
import pymupdf
from sqlalchemy.orm import Session

from app.models.analytics_models import (
    GrievanceReportResponse,
    GrievanceReportRow,
    SchemeReportResponse,
)
from app.services.analytics_service import (
    _filter_grievances,
    analytics_service,
    parse_date_range,
)


def _sanitize_csv_cell(value: object) -> str:
    """Prevent CSV formula injection when opened in spreadsheet tools."""
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


class ReportService:
    """Generates privacy-safe grievance, scheme, and chatbot reports in JSON, CSV, and PDF."""

    def build_grievance_report(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        status: str | None = None,
    ) -> GrievanceReportResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        rows = _filter_grievances(
            db, start_dt, end_dt, state=state, district=district, category=category, status=status
        )
        analytics = analytics_service.get_grievance_analytics(
            db, start_date=start_date, end_date=end_date, state=state, district=district, category=category, status=status
        )

        # Exclude private complaint descriptions and owner_id from analytics exports
        report_rows = [
            GrievanceReportRow(
                tracking_id=g.tracking_id,
                category=g.category,
                state=g.state,
                district=g.district,
                current_status=g.current_status,
                preferred_language=g.preferred_language,
                assigned_department=g.assigned_department,
                created_at=g.created_at.isoformat(),
            )
            for g in rows
        ]

        return GrievanceReportResponse(
            report_title="Cooperative Connect — Grievance Analytics Summary Report",
            generated_at=datetime.now(timezone.utc).isoformat(),
            filters_applied={
                "start_date": start_date or "All",
                "end_date": end_date or "All",
                "state": state or "All",
                "district": district or "All",
                "category": category or "All",
                "status": status or "All",
            },
            summary={
                "total_grievances": analytics.total_grievances,
                "resolved_grievances": analytics.resolved_grievances,
                "pending_grievances": analytics.pending_grievances,
                "rejected_grievances": analytics.rejected_grievances,
                "resolution_rate": analytics.resolution_rate,
                "average_resolution_hours": analytics.average_resolution_hours,
            },
            rows=report_rows,
        )

    def build_scheme_report(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> SchemeReportResponse:
        stats = analytics_service.get_scheme_analytics(
            db, start_date=start_date, end_date=end_date
        )
        return SchemeReportResponse(
            report_title="Cooperative Connect — Government Scheme Engagement Report",
            generated_at=datetime.now(timezone.utc).isoformat(),
            filters_applied={
                "start_date": start_date or "All",
                "end_date": end_date or "All",
            },
            summary={
                "total_schemes_available": stats.total_schemes_available,
                "total_scheme_views": stats.total_scheme_views,
                "total_eligibility_checks": stats.total_eligibility_checks,
            },
            rows=stats.most_viewed_schemes,
        )

    def export_csv(
        self,
        db: Session,
        report_type: str,
        start_date: str | None = None,
        end_date: str | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        status: str | None = None,
    ) -> tuple[bytes, str]:
        buf = io.StringIO()
        writer = csv.writer(buf)

        if report_type == "schemes":
            rep = self.build_scheme_report(db, start_date=start_date, end_date=end_date)
            writer.writerow([rep.report_title])
            writer.writerow(["Generated At", rep.generated_at])
            writer.writerow(["Total Schemes", rep.summary["total_schemes_available"], "Total Views", rep.summary["total_scheme_views"]])
            writer.writerow([])
            writer.writerow(["Scheme ID", "Scheme Name", "Category", "Detail Views", "Eligibility Checks"])
            for r in rep.rows:
                writer.writerow([
                    _sanitize_csv_cell(r.scheme_id),
                    _sanitize_csv_cell(r.scheme_name),
                    _sanitize_csv_cell(r.category),
                    r.views,
                    r.eligibility_checks,
                ])
            filename = "cooperative_schemes_report.csv"
        elif report_type == "chatbot":
            chat = analytics_service.get_chatbot_analytics(db, start_date=start_date, end_date=end_date)
            langs = analytics_service.get_language_analytics(db, start_date=start_date, end_date=end_date)
            writer.writerow(["Cooperative Connect — AI Chatbot & Multilingual Usage Report"])
            writer.writerow(["Generated At", datetime.now(timezone.utc).isoformat()])
            writer.writerow(["Total Questions", chat.total_questions, "RAG Answered", chat.rag_answered_count, "Errors", chat.error_count])
            writer.writerow([])
            writer.writerow(["Language", "Total Interactions"])
            for item in langs.interactions_by_language:
                writer.writerow([_sanitize_csv_cell(item.label), item.count])
            filename = "cooperative_chatbot_report.csv"
        else:
            rep = self.build_grievance_report(
                db, start_date=start_date, end_date=end_date, state=state, district=district, category=category, status=status
            )
            writer.writerow([rep.report_title])
            writer.writerow(["Generated At", rep.generated_at])
            writer.writerow(["Total", rep.summary["total_grievances"], "Resolved", rep.summary["resolved_grievances"], "Pending", rep.summary["pending_grievances"], "Rejected", rep.summary["rejected_grievances"]])
            writer.writerow([])
            writer.writerow(["Tracking ID", "Category", "State", "District", "Status", "Language", "Assigned Department", "Created At"])
            for r in rep.rows:
                writer.writerow([
                    _sanitize_csv_cell(r.tracking_id),
                    _sanitize_csv_cell(r.category),
                    _sanitize_csv_cell(r.state),
                    _sanitize_csv_cell(r.district),
                    _sanitize_csv_cell(r.current_status),
                    _sanitize_csv_cell(r.preferred_language),
                    _sanitize_csv_cell(r.assigned_department or "Pending"),
                    _sanitize_csv_cell(r.created_at),
                ])
            filename = "cooperative_grievances_report.csv"

        return buf.getvalue().encode("utf-8-sig"), filename

    def export_pdf(
        self,
        db: Session,
        report_type: str,
        start_date: str | None = None,
        end_date: str | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        status: str | None = None,
    ) -> tuple[bytes, str]:
        doc = pymupdf.open()
        page = doc.new_page(width=595, height=842)
        y = 50

        def write_line(text: str, fontsize: int = 10, bold: bool = False):
            nonlocal page, y
            if y > 790:
                page = doc.new_page(width=595, height=842)
                y = 50
            fontname = "helv" if not bold else "hebo"
            page.insert_text((45, y), text[:110], fontsize=fontsize, fontname=fontname)
            y += fontsize + 6

        if report_type == "schemes":
            rep = self.build_scheme_report(db, start_date=start_date, end_date=end_date)
            write_line(rep.report_title, 14, True)
            write_line(f"Generated: {rep.generated_at}", 9)
            write_line(f"Filters: Start={rep.filters_applied['start_date']}, End={rep.filters_applied['end_date']}", 9)
            y += 6
            write_line(
                f"Total Schemes: {rep.summary['total_schemes_available']} | "
                f"Total Views: {rep.summary['total_scheme_views']} | "
                f"Eligibility Checks: {rep.summary['total_eligibility_checks']}",
                10,
                True,
            )
            y += 8
            write_line("Scheme Engagement Breakdown:", 11, True)
            if not rep.rows:
                write_line("No scheme engagement events recorded in this period.", 10)
            for r in rep.rows:
                write_line(f"- {r.scheme_name} [{r.category}] | Views: {r.views} | Eligibility Checks: {r.eligibility_checks}", 9)
            filename = "cooperative_schemes_report.pdf"
        elif report_type == "chatbot":
            chat = analytics_service.get_chatbot_analytics(db, start_date=start_date, end_date=end_date)
            langs = analytics_service.get_language_analytics(db, start_date=start_date, end_date=end_date)
            write_line("Cooperative Connect — AI Chatbot & Language Usage Report", 14, True)
            write_line(f"Generated: {datetime.now(timezone.utc).isoformat()}", 9)
            y += 6
            write_line(
                f"Questions: {chat.total_questions} | RAG Answered: {chat.rag_answered_count} | "
                f"Non-RAG: {chat.non_rag_count} | Errors: {chat.error_count}",
                10,
                True,
            )
            y += 8
            write_line("Language Distribution:", 11, True)
            for item in langs.interactions_by_language:
                write_line(f"- {item.label}: {item.count}", 9)
            filename = "cooperative_chatbot_report.pdf"
        else:
            rep = self.build_grievance_report(
                db, start_date=start_date, end_date=end_date, state=state, district=district, category=category, status=status
            )
            write_line(rep.report_title, 14, True)
            write_line(f"Generated: {rep.generated_at}", 9)
            write_line(
                f"Filters: Start={rep.filters_applied['start_date']}, End={rep.filters_applied['end_date']}, "
                f"State={rep.filters_applied['state']}, Status={rep.filters_applied['status']}",
                9,
            )
            y += 6
            rate_str = f"{rep.summary['resolution_rate']}%" if rep.summary["resolution_rate"] is not None else "N/A"
            write_line(
                f"Total: {rep.summary['total_grievances']} | Resolved: {rep.summary['resolved_grievances']} | "
                f"Pending: {rep.summary['pending_grievances']} | Rejected: {rep.summary['rejected_grievances']} | "
                f"Rate: {rate_str}",
                10,
                True,
            )
            y += 8
            write_line("Grievance Records (Privacy-Safe Summary):", 11, True)
            if not rep.rows:
                write_line("No grievance records matched the selected filters.", 10)
            for r in rep.rows:
                write_line(
                    f"{r.tracking_id} | {r.current_status} | {r.category} | {r.district}, {r.state} | Dept: {r.assigned_department or 'Pending'}",
                    9,
                )
            filename = "cooperative_grievances_report.pdf"

        pdf_bytes = doc.tobytes()
        doc.close()
        return pdf_bytes, filename


report_service = ReportService()
