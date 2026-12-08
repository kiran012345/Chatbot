"""Server-side analytics aggregation strictly from real SQLite tables."""

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.database.analytics_repository import analytics_repository
from app.models.analytics_models import (
    AnalyticsOverviewResponse,
    ChatbotAnalyticsResponse,
    GrievanceAnalyticsResponse,
    LabelCountItem,
    LanguageAnalyticsResponse,
    LanguageTrendPoint,
    MultiTrendPoint,
    NotificationAnalyticsResponse,
    RegionalStatItem,
    SchemeAnalyticsResponse,
    SchemeViewStat,
    TrendPoint,
    TrendsAnalyticsResponse,
    VoiceAnalyticsResponse,
)
from app.models.document_models import DocumentRecord
from app.models.grievance_models import (
    GRIEVANCE_CATEGORIES,
    GRIEVANCE_STATUSES,
    GrievanceHistoryRecord,
    GrievanceRecord,
)
from app.models.notification_models import (
    NOTIFICATION_CATEGORIES,
    AnnouncementRecord,
    NotificationRecord,
)
from app.models.scheme_models import SchemeRecord

LANGUAGE_NAMES: dict[str, str] = {
    "en": "English",
    "te": "Telugu",
    "hi": "Hindi",
    "ta": "Tamil",
    "kn": "Kannada",
    "ml": "Malayalam",
}


class AnalyticsValidationError(Exception):
    """Raised when date filters or query parameters are invalid."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def parse_date_range(
    start_date: str | None, end_date: str | None
) -> tuple[datetime | None, datetime | None]:
    """Parse YYYY-MM-DD strings into timezone-aware UTC bounds."""
    start_dt: datetime | None = None
    end_dt: datetime | None = None

    if start_date and start_date.strip():
        try:
            d = datetime.strptime(start_date.strip(), "%Y-%m-%d")
            start_dt = d.replace(hour=0, minute=0, second=0, microsecond=0, tzinfo=timezone.utc)
        except ValueError as exc:
            raise AnalyticsValidationError(
                "Invalid start_date format. Use YYYY-MM-DD."
            ) from exc

    if end_date and end_date.strip():
        try:
            d = datetime.strptime(end_date.strip(), "%Y-%m-%d")
            end_dt = d.replace(hour=23, minute=59, second=59, microsecond=999999, tzinfo=timezone.utc)
        except ValueError as exc:
            raise AnalyticsValidationError(
                "Invalid end_date format. Use YYYY-MM-DD."
            ) from exc

    if start_dt and end_dt and start_dt > end_dt:
        raise AnalyticsValidationError("start_date cannot be after end_date.")

    return start_dt, end_dt


def _ensure_utc(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _filter_grievances(
    db: Session,
    start_dt: datetime | None = None,
    end_dt: datetime | None = None,
    state: str | None = None,
    district: str | None = None,
    category: str | None = None,
    status: str | None = None,
) -> list[GrievanceRecord]:
    q = db.query(GrievanceRecord)
    if start_dt:
        q = q.filter(GrievanceRecord.created_at >= start_dt)
    if end_dt:
        q = q.filter(GrievanceRecord.created_at <= end_dt)
    if state and state.lower() != "all":
        q = q.filter(GrievanceRecord.state.ilike(f"%{state.strip()}%"))
    if district and district.lower() != "all":
        q = q.filter(GrievanceRecord.district.ilike(f"%{district.strip()}%"))
    if category and category.lower() != "all":
        q = q.filter(GrievanceRecord.category == category)
    if status and status.lower() != "all":
        q = q.filter(GrievanceRecord.current_status == status)
    return q.order_by(GrievanceRecord.created_at.asc()).all()


class AnalyticsService:
    """Computes real analytics across grievances, schemes, chat, languages, voice, and alerts."""

    def get_overview(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        status: str | None = None,
    ) -> AnalyticsOverviewResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        grievances = _filter_grievances(
            db, start_dt, end_dt, state=state, district=district, category=category, status=status
        )

        total_g = len(grievances)
        resolved_g = sum(1 for g in grievances if g.current_status == "Resolved")
        rejected_g = sum(1 for g in grievances if g.current_status == "Rejected")
        closed_g = sum(1 for g in grievances if g.current_status == "Closed")
        pending_g = sum(
            1
            for g in grievances
            if g.current_status in ("Submitted", "Under Review", "Assigned", "In Progress")
        )
        res_rate = round((resolved_g / total_g) * 100, 1) if total_g > 0 else None

        doc_q = db.query(DocumentRecord)
        if start_dt:
            doc_q = doc_q.filter(DocumentRecord.uploaded_at >= start_dt)
        if end_dt:
            doc_q = doc_q.filter(DocumentRecord.uploaded_at <= end_dt)
        total_docs = doc_q.count()

        chat_events = analytics_repository.query_events(
            db, event_types=["chat_interaction", "legal_query"], start_dt=start_dt, end_dt=end_dt
        )

        # Previous period comparison ONLY when both bounds exist and previous data exists
        prev_count: int | None = None
        change_pct: float | None = None
        has_hist = False
        if start_dt and end_dt:
            span = end_dt - start_dt
            prev_end = start_dt - timedelta(microseconds=1)
            prev_start = prev_end - span
            prev_rows = _filter_grievances(
                db, prev_start, prev_end, state=state, district=district, category=category, status=status
            )
            if len(prev_rows) > 0:
                has_hist = True
                prev_count = len(prev_rows)
                change_pct = round(((total_g - prev_count) / prev_count) * 100, 1)

        return AnalyticsOverviewResponse(
            start_date=start_date,
            end_date=end_date,
            total_grievances=total_g,
            resolved_grievances=resolved_g,
            pending_grievances=pending_g,
            rejected_grievances=rejected_g,
            closed_grievances=closed_g,
            resolution_rate=res_rate,
            total_documents=total_docs,
            total_chat_interactions=len(chat_events),
            previous_period_grievances=prev_count,
            grievance_change_percent=change_pct,
            has_historical_comparison=has_hist,
        )

    def get_grievance_analytics(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
        state: str | None = None,
        district: str | None = None,
        category: str | None = None,
        status: str | None = None,
    ) -> GrievanceAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        rows = _filter_grievances(
            db, start_dt, end_dt, state=state, district=district, category=category, status=status
        )

        total = len(rows)
        status_counts: dict[str, int] = {s: 0 for s in GRIEVANCE_STATUSES}
        cat_counts: dict[str, int] = {c: 0 for c in GRIEVANCE_CATEGORIES}
        state_counts: dict[str, int] = defaultdict(int)
        district_counts: dict[str, int] = defaultdict(int)
        trend_buckets: dict[str, int] = defaultdict(int)

        use_monthly = bool(start_dt and end_dt and (end_dt - start_dt).days > 90)
        resolved_hours: list[float] = []

        for g in rows:
            status_counts[g.current_status] = status_counts.get(g.current_status, 0) + 1
            cat_counts[g.category] = cat_counts.get(g.category, 0) + 1
            state_counts[g.state] += 1
            district_counts[f"{g.district}, {g.state}"] += 1

            created = _ensure_utc(g.created_at)
            bucket = created.strftime("%Y-%m") if use_monthly else created.strftime("%Y-%m-%d")
            trend_buckets[bucket] += 1

            if g.current_status == "Resolved":
                resolved_hist = (
                    db.query(GrievanceHistoryRecord)
                    .filter(
                        GrievanceHistoryRecord.grievance_id == g.id,
                        GrievanceHistoryRecord.new_status == "Resolved",
                    )
                    .order_by(GrievanceHistoryRecord.created_at.desc())
                    .first()
                )
                if resolved_hist:
                    delta_hrs = (
                        _ensure_utc(resolved_hist.created_at) - created
                    ).total_seconds() / 3600.0
                    resolved_hours.append(max(0.0, delta_hrs))

        resolved = status_counts["Resolved"]
        rejected = status_counts["Rejected"]
        closed = status_counts["Closed"]
        pending = (
            status_counts["Submitted"]
            + status_counts["Under Review"]
            + status_counts["Assigned"]
            + status_counts["In Progress"]
        )
        res_rate = round((resolved / total) * 100, 1) if total > 0 else None
        avg_hours = (
            round(sum(resolved_hours) / len(resolved_hours), 2)
            if resolved_hours
            else None
        )

        sorted_states = sorted(
            state_counts.items(), key=lambda x: x[1], reverse=True
        )[:10]
        sorted_districts = sorted(
            district_counts.items(), key=lambda x: x[1], reverse=True
        )[:10]

        return GrievanceAnalyticsResponse(
            total_grievances=total,
            resolved_grievances=resolved,
            pending_grievances=pending,
            rejected_grievances=rejected,
            closed_grievances=closed,
            resolution_rate=res_rate,
            average_resolution_hours=avg_hours,
            status_distribution=[
                LabelCountItem(label=s, count=status_counts[s]) for s in GRIEVANCE_STATUSES
            ],
            category_distribution=[
                LabelCountItem(label=c, count=cat_counts[c]) for c in GRIEVANCE_CATEGORIES
            ],
            registration_trend=[
                TrendPoint(period=k, count=trend_buckets[k])
                for k in sorted(trend_buckets.keys())
            ],
            state_distribution=[
                RegionalStatItem(region=r, count=c) for r, c in sorted_states
            ],
            district_distribution=[
                RegionalStatItem(region=r, count=c) for r, c in sorted_districts
            ],
            has_sufficient_regional_data=total > 0,
        )

    def get_scheme_analytics(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> SchemeAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        schemes = db.query(SchemeRecord).all()
        scheme_map = {s.scheme_id: s for s in schemes}

        by_cat: dict[str, int] = defaultdict(int)
        for s in schemes:
            by_cat[s.category] += 1

        events = analytics_repository.query_events(
            db, event_types=["scheme_view", "scheme_eligibility"], start_dt=start_dt, end_dt=end_dt
        )

        view_counts: dict[str, int] = defaultdict(int)
        elig_counts: dict[str, int] = defaultdict(int)
        cat_engagement: dict[str, int] = {cat: 0 for cat in by_cat}

        for ev in events:
            sid = ev.entity_id or ""
            scheme_obj = scheme_map.get(sid)
            cat_name = (
                scheme_obj.category
                if scheme_obj
                else (ev.event_metadata or {}).get("category", "Other")
            )
            if ev.event_type == "scheme_view":
                view_counts[sid] += 1
            elif ev.event_type == "scheme_eligibility":
                elig_counts[sid] += 1
            if cat_name:
                cat_engagement[cat_name] = cat_engagement.get(cat_name, 0) + 1

        most_viewed: list[SchemeViewStat] = []
        for s in schemes:
            v = view_counts.get(s.scheme_id, 0)
            e = elig_counts.get(s.scheme_id, 0)
            if v > 0 or e > 0:
                most_viewed.append(
                    SchemeViewStat(
                        scheme_id=s.scheme_id,
                        scheme_name=s.name,
                        category=s.category,
                        views=v,
                        eligibility_checks=e,
                    )
                )
        most_viewed.sort(key=lambda x: (x.views + x.eligibility_checks), reverse=True)

        return SchemeAnalyticsResponse(
            total_schemes_available=len(schemes),
            total_scheme_views=sum(view_counts.values()),
            total_eligibility_checks=sum(elig_counts.values()),
            schemes_by_category=[
                LabelCountItem(label=k, count=v) for k, v in sorted(by_cat.items())
            ],
            engagement_by_category=[
                LabelCountItem(label=k, count=v) for k, v in sorted(cat_engagement.items())
            ],
            most_viewed_schemes=most_viewed,
        )

    def get_chatbot_analytics(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> ChatbotAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        events = analytics_repository.query_events(
            db, event_types=["chat_interaction", "legal_query"], start_dt=start_dt, end_dt=end_dt
        )

        rag_cnt = 0
        non_rag_cnt = 0
        err_cnt = 0
        latencies: list[float] = []
        session_ids: set[str] = set()
        over_time: dict[str, int] = defaultdict(int)
        topic_counts: dict[str, int] = defaultdict(int)

        for ev in events:
            meta = ev.event_metadata or {}
            if ev.user_id:
                session_ids.add(ev.user_id)
            if meta.get("success", True) is False:
                err_cnt += 1
            elif meta.get("rag_used"):
                rag_cnt += 1
            else:
                non_rag_cnt += 1

            rt = meta.get("response_time_ms")
            if isinstance(rt, (int, float)) and rt >= 0:
                latencies.append(float(rt))

            topic = str(meta.get("topic_label") or "General Cooperative Inquiry")
            topic_counts[topic] += 1

            day = _ensure_utc(ev.created_at).strftime("%Y-%m-%d")
            over_time[day] += 1

        avg_rt = round(sum(latencies) / len(latencies), 1) if latencies else None

        return ChatbotAnalyticsResponse(
            total_conversations=len(session_ids) if session_ids else None,
            total_questions=len(events),
            rag_answered_count=rag_cnt,
            non_rag_count=non_rag_cnt,
            error_count=err_cnt,
            average_response_time_ms=avg_rt,
            interactions_over_time=[
                TrendPoint(period=k, count=over_time[k]) for k in sorted(over_time.keys())
            ],
            rag_vs_non_rag=[
                LabelCountItem(label="Answered with RAG", count=rag_cnt),
                LabelCountItem(label="No RAG Match / General", count=non_rag_cnt),
                LabelCountItem(label="AI Service Errors", count=err_cnt),
            ],
            frequently_discussed_topics=[
                LabelCountItem(label=k, count=v)
                for k, v in sorted(topic_counts.items(), key=lambda x: x[1], reverse=True)[:8]
            ],
        )

    def get_language_analytics(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> LanguageAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        events = analytics_repository.query_events(db, start_dt=start_dt, end_dt=end_dt)
        grievances = _filter_grievances(db, start_dt=start_dt, end_dt=end_dt)

        counts: dict[str, int] = {code: 0 for code in LANGUAGE_NAMES}
        trend_map: dict[str, dict[str, int]] = defaultdict(lambda: {c: 0 for c in LANGUAGE_NAMES})

        for ev in events:
            code = (ev.language or "").strip().lower()
            if code in counts:
                counts[code] += 1
                day = _ensure_utc(ev.created_at).strftime("%Y-%m-%d")
                trend_map[day][code] += 1

        for g in grievances:
            code = (g.preferred_language or "").strip().lower()
            if code in counts:
                counts[code] += 1
                day = _ensure_utc(g.created_at).strftime("%Y-%m-%d")
                trend_map[day][code] += 1

        total = sum(counts.values())
        most_used = None
        if total > 0:
            top_code = max(counts.items(), key=lambda x: x[1])[0]
            most_used = LANGUAGE_NAMES[top_code]

        return LanguageAnalyticsResponse(
            total_interactions=total,
            most_used_language=most_used,
            interactions_by_language=[
                LabelCountItem(label=LANGUAGE_NAMES[c], count=counts[c])
                for c in LANGUAGE_NAMES
            ],
            language_trends=[
                LanguageTrendPoint(period=day, **trend_map[day])
                for day in sorted(trend_map.keys())
            ],
        )

    def get_voice_analytics(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> VoiceAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        events = analytics_repository.query_events(
            db, event_types=["voice_interaction", "voice_recognition"], start_dt=start_dt, end_dt=end_dt
        )

        by_lang: dict[str, int] = {code: 0 for code in LANGUAGE_NAMES}
        over_time: dict[str, int] = defaultdict(int)
        rec_success = 0
        rec_fail = 0

        for ev in events:
            code = (ev.language or "en").strip().lower()
            if code in by_lang:
                by_lang[code] += 1
            day = _ensure_utc(ev.created_at).strftime("%Y-%m-%d")
            over_time[day] += 1

            if ev.event_type == "voice_recognition":
                if (ev.event_metadata or {}).get("success", True):
                    rec_success += 1
                else:
                    rec_fail += 1

        return VoiceAnalyticsResponse(
            total_voice_interactions=len(events),
            recognition_success_count=rec_success,
            recognition_failure_count=rec_fail,
            voice_by_language=[
                LabelCountItem(label=LANGUAGE_NAMES[c], count=by_lang[c])
                for c in LANGUAGE_NAMES
            ],
            voice_over_time=[
                TrendPoint(period=k, count=over_time[k]) for k in sorted(over_time.keys())
            ],
        )

    def get_notification_analytics(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> NotificationAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        q = db.query(NotificationRecord)
        if start_dt:
            q = q.filter(NotificationRecord.created_at >= start_dt)
        if end_dt:
            q = q.filter(NotificationRecord.created_at <= end_dt)
        notifs = q.all()

        total = len(notifs)
        read_cnt = sum(1 for n in notifs if n.is_read)
        unread_cnt = total - read_cnt
        read_rate = round((read_cnt / total) * 100, 1) if total > 0 else None

        cat_counts: dict[str, int] = {c: 0 for c in NOTIFICATION_CATEGORIES}
        for n in notifs:
            cat_counts[n.category] = cat_counts.get(n.category, 0) + 1

        ann_total = db.query(AnnouncementRecord).count()
        ann_pub = (
            db.query(AnnouncementRecord)
            .filter(AnnouncementRecord.publication_status == "published")
            .count()
        )

        return NotificationAnalyticsResponse(
            total_notifications=total,
            read_notifications=read_cnt,
            unread_notifications=unread_cnt,
            read_rate=read_rate,
            by_category=[
                LabelCountItem(label=c, count=cat_counts[c])
                for c in NOTIFICATION_CATEGORIES
            ],
            total_announcements=ann_total,
            published_announcements=ann_pub,
        )

    def get_trends(
        self,
        db: Session,
        start_date: str | None = None,
        end_date: str | None = None,
    ) -> TrendsAnalyticsResponse:
        start_dt, end_dt = parse_date_range(start_date, end_date)
        grievances = _filter_grievances(db, start_dt=start_dt, end_dt=end_dt)
        events = analytics_repository.query_events(db, start_dt=start_dt, end_dt=end_dt)

        timeline: dict[str, dict[str, int]] = defaultdict(
            lambda: {"grievances": 0, "chat": 0, "voice": 0, "schemes": 0}
        )

        for g in grievances:
            day = _ensure_utc(g.created_at).strftime("%Y-%m-%d")
            timeline[day]["grievances"] += 1

        for ev in events:
            day = _ensure_utc(ev.created_at).strftime("%Y-%m-%d")
            if ev.event_type in ("chat_interaction", "legal_query"):
                timeline[day]["chat"] += 1
            elif ev.event_type in ("voice_interaction", "voice_recognition"):
                timeline[day]["voice"] += 1
            elif ev.event_type in ("scheme_view", "scheme_eligibility"):
                timeline[day]["schemes"] += 1

        return TrendsAnalyticsResponse(
            timeline=[
                MultiTrendPoint(period=day, **timeline[day])
                for day in sorted(timeline.keys())
            ]
        )


analytics_service = AnalyticsService()
