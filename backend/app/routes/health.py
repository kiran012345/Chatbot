"""Health check and service readiness routes."""

from datetime import datetime, timezone
from fastapi import APIRouter

from app.database.connection import check_database_connection
from app.services.ai_service import ai_service
from app.utils.config import get_settings

router = APIRouter()


@router.get("/health", summary="Application health check")
def health_check() -> dict:
    """Return service, database, and AI configuration status."""
    settings = get_settings()
    db_connected = check_database_connection()

    return {
        "status": "healthy" if db_connected else "degraded",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "database": {
            "backend": settings.database_backend,
            "connected": db_connected,
        },
        "ai": ai_service.get_status(),
    }
