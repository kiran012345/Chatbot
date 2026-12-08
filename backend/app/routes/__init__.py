"""API router registry for the FastAPI application."""

from fastapi import APIRouter

from app.routes.admin_cooperatives import router as admin_cooperatives_router
from app.routes.admin_grievances import router as admin_grievances_router
from app.routes.agriculture import router as agriculture_router
from app.routes.analytics import router as analytics_router
from app.routes.announcements import admin_router as admin_announcements_router
from app.routes.announcements import router as announcements_router
from app.routes.auth import router as auth_router
from app.routes.chat import router as chat_router
from app.routes.cooperatives import router as cooperatives_router
from app.routes.crop_advisory import router as crop_advisory_router
from app.routes.crop_diseases import router as crop_diseases_router
from app.routes.documents import router as documents_router
from app.routes.grievances import router as grievances_router
from app.routes.health import router as health_router
from app.routes.legal import router as legal_router
from app.routes.notifications import router as notifications_router
from app.routes.pest_management import router as pest_management_router
from app.routes.reports import router as reports_router
from app.routes.schemes import router as schemes_router
from app.routes.soil_health import router as soil_health_router
from app.routes.users import admin_router as admin_users_router
from app.routes.users import router as users_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health_router, tags=["Health"])

__all__ = [
    "api_router",
    "analytics_router",
    "auth_router",
    "chat_router",
    "documents_router",
    "grievances_router",
    "admin_grievances_router",
    "cooperatives_router",
    "admin_cooperatives_router",
    "notifications_router",
    "announcements_router",
    "admin_announcements_router",
    "health_router",
    "legal_router",
    "reports_router",
    "schemes_router",
    "users_router",
    "admin_users_router",
    "agriculture_router",
    "crop_advisory_router",
    "crop_diseases_router",
    "pest_management_router",
    "soil_health_router",
]
