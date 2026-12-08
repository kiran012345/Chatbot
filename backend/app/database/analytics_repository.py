"""SQLite repository for analytics event logging and indexed date-range queries."""

from datetime import datetime
from sqlalchemy.orm import Session

from app.database.connection import Base, SessionLocal, engine
from app.models.analytics_models import AnalyticsEventRecord


def init_analytics_tables() -> None:
    """Create analytics_events table safely without touching existing data."""
    Base.metadata.create_all(bind=engine)


class AnalyticsRepository:
    """Stores and retrieves minimal non-sensitive analytics events."""

    def log_event(
        self,
        db: Session | None,
        event_type: str,
        user_id: str | None = None,
        entity_type: str | None = None,
        entity_id: str | None = None,
        language: str | None = None,
        metadata: dict | None = None,
    ) -> None:
        """Persist an analytics event cleanly without failing the caller request."""
        own_session = db is None
        session = db or SessionLocal()
        try:
            rec = AnalyticsEventRecord(
                event_type=event_type,
                user_id=user_id,
                entity_type=entity_type,
                entity_id=entity_id,
                language=language,
                event_metadata=metadata or {},
            )
            session.add(rec)
            session.commit()
        except Exception:
            session.rollback()
        finally:
            if own_session:
                session.close()

    def query_events(
        self,
        db: Session,
        event_types: list[str] | None = None,
        start_dt: datetime | None = None,
        end_dt: datetime | None = None,
    ) -> list[AnalyticsEventRecord]:
        q = db.query(AnalyticsEventRecord)
        if event_types:
            q = q.filter(AnalyticsEventRecord.event_type.in_(event_types))
        if start_dt:
            q = q.filter(AnalyticsEventRecord.created_at >= start_dt)
        if end_dt:
            q = q.filter(AnalyticsEventRecord.created_at <= end_dt)
        return q.order_by(AnalyticsEventRecord.created_at.asc()).all()


analytics_repository = AnalyticsRepository()
