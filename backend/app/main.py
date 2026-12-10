"""Main FastAPI application entry point."""

import asyncio
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.agriculture_repository import init_agriculture_tables_and_seed
from app.database.analytics_repository import init_analytics_tables
from app.database.cooperative_repository import init_cooperative_tables_and_seed
from app.database.document_repository import init_document_tables
from app.database.grievance_repository import init_grievance_tables
from app.database.legal_repository import init_legal_tables_and_seed
from app.database.notification_repository import init_notification_tables
from app.database.scheme_repository import init_scheme_tables_and_seed
from app.database.user_repository import init_user_tables
from app.routes import (
    admin_announcements_router,
    admin_cooperatives_router,
    admin_grievances_router,
    admin_users_router,
    agriculture_router,
    analytics_router,
    announcements_router,
    api_router,
    auth_router,
    chat_router,
    cooperatives_router,
    crop_advisory_router,
    crop_diseases_router,
    documents_router,
    grievances_router,
    health_router,
    legal_router,
    notifications_router,
    pest_management_router,
    reports_router,
    schemes_router,
    soil_health_router,
    users_router,
)
from app.services.ws_manager import ws_manager
from app.utils.config import get_settings

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Initialize SQLite tables, verified seed data, WebSocket loop, and directories."""
    settings.uploads_dir.mkdir(parents=True, exist_ok=True)
    settings.grievance_attachments_dir.mkdir(parents=True, exist_ok=True)
    settings.cooperative_docs_dir.mkdir(parents=True, exist_ok=True)
    settings.faiss_index_dir.mkdir(parents=True, exist_ok=True)
    settings.metadata_dir.mkdir(parents=True, exist_ok=True)
    init_document_tables()
    init_scheme_tables_and_seed()
    init_legal_tables_and_seed()
    init_grievance_tables()
    init_notification_tables()
    init_analytics_tables()
    init_user_tables()
    init_cooperative_tables_and_seed()
    init_agriculture_tables_and_seed()
    ws_manager.set_event_loop(asyncio.get_running_loop())
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    lifespan=lifespan,
    description=(
        "AI-powered multilingual platform helping farmers, cooperative society members, "
        "and rural stakeholders access cooperative laws, government schemes, agricultural "
        "assistance, financial guidance, grievance tracking, and real-time alerts."
    ),
)

# Restrict CORS to configured frontend development origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# Mount routers
app.include_router(health_router, tags=["Health"])
app.include_router(api_router)
app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(documents_router)
app.include_router(schemes_router)
app.include_router(legal_router)
app.include_router(grievances_router)
app.include_router(admin_grievances_router)
app.include_router(notifications_router)
app.include_router(announcements_router)
app.include_router(admin_announcements_router)
app.include_router(analytics_router)
app.include_router(reports_router)
app.include_router(users_router)
app.include_router(admin_users_router)
app.include_router(cooperatives_router)
app.include_router(admin_cooperatives_router)
app.include_router(agriculture_router)
app.include_router(crop_advisory_router)
app.include_router(crop_diseases_router)
app.include_router(pest_management_router)
app.include_router(soil_health_router)


@app.get("/", tags=["Root"], summary="Root API information")
def read_root() -> dict[str, str]:
    """Return basic service information and helpful endpoint paths."""
    return {
        "message": "Welcome to the Multilingual Cooperative Governance & Legal Assistance Chatbot API",
        "version": settings.app_version,
        "health_check": "/health",
        "chat_endpoint": "/api/chat",
        "documents_endpoint": "/api/documents",
        "schemes_endpoint": "/api/schemes",
        "legal_endpoint": "/api/legal",
        "grievances_endpoint": "/api/grievances",
        "admin_grievances_endpoint": "/api/admin/grievances",
        "notifications_endpoint": "/api/notifications",
        "announcements_endpoint": "/api/announcements",
        "api_base": "/api/v1",
        "docs": "/docs",
    }
