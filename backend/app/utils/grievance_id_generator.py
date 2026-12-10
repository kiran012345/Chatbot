"""Concurrency-safe unique grievance tracking ID generator (GRV-YYYY-NNNNNN)."""

from datetime import datetime, timezone
import threading
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.grievance_models import GrievanceRecord

_id_lock = threading.Lock()


def generate_unique_tracking_id(db: Session) -> str:
    """Generate a unique sequential tracking ID such as GRV-2026-000001."""
    year = datetime.now(timezone.utc).year
    prefix = f"GRV-{year}-"

    with _id_lock:
        latest = (
            db.query(func.max(GrievanceRecord.tracking_id))
            .filter(GrievanceRecord.tracking_id.like(f"{prefix}%"))
            .scalar()
        )
        next_seq = 1
        if latest:
            try:
                next_seq = int(str(latest).split("-")[-1]) + 1
            except (ValueError, IndexError):
                next_seq = 1

        return f"{prefix}{next_seq:06d}"
