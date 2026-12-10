"""Service layer package for AI integration, multilingual intelligence, RAG, Schemes, and Legal."""

from app.services.agriculture_ai_service import (
    AgricultureAIService,
    AgricultureAIServiceError,
    agriculture_ai_service,
)
from app.services.agriculture_knowledge_service import (
    AgricultureKnowledgeService,
    AgricultureServiceError,
    agriculture_knowledge_service,
)
from app.services.ai_service import GeminiAIService, ai_service
from app.services.crop_advisory_service import CropAdvisoryService, crop_advisory_service
from app.services.weather_service import WeatherService, weather_service
from app.services.analytics_service import AnalyticsService, AnalyticsValidationError, analytics_service
from app.services.auth_service import AuthService, AuthServiceError, auth_service
from app.services.cooperative_search_service import CooperativeSearchService, cooperative_search_service
from app.services.cooperative_service import CooperativeService, CooperativeServiceError, cooperative_service
from app.services.document_service import DocumentService, DocumentServiceError, document_service
from app.services.membership_service import MembershipService, membership_service
from app.services.password_service import PasswordService, PasswordServiceError, password_service
from app.services.user_service import UserService, UserServiceError, user_service
from app.services.eligibility_service import EligibilityService, eligibility_service
from app.services.embedding_service import EmbeddingService, EmbeddingServiceError, embedding_service
from app.services.gemini_service import GeminiService, GeminiServiceError, gemini_service
from app.services.grievance_ai_service import GrievanceAIService, grievance_ai_service
from app.services.grievance_service import GrievanceService, GrievanceServiceError, grievance_service
from app.services.jurisdiction_service import JurisdictionService, JurisdictionServiceError, jurisdiction_service
from app.services.announcement_service import AnnouncementService, AnnouncementServiceError, announcement_service
from app.services.email_service import EmailService, email_service
from app.services.language_service import LanguageResolution, LanguageService, language_service
from app.services.legal_service import LegalService, LegalServiceError, legal_service
from app.services.notification_service import NotificationService, NotificationServiceError, notification_service
from app.services.notification_translation_service import NotificationTranslationService, notification_translation_service
from app.services.ws_manager import NotificationWSManager, ws_manager
from app.services.pdf_processor import ExtractedPage, PDFExtractionResult, PDFProcessingError, PDFProcessor, pdf_processor
from app.services.rag_service import RAGService, rag_service
from app.services.report_service import ReportService, report_service
from app.services.retrieval_service import RetrievalService, RetrievedChunk, retrieval_service
from app.services.scheme_service import SchemeService, SchemeServiceError, scheme_service
from app.services.text_chunker import DocumentChunk, TextChunker, text_chunker
from app.services.vector_store import FAISSVectorStore, VectorStoreError, vector_store

__all__ = [
    "GeminiAIService",
    "ai_service",
    "GeminiService",
    "GeminiServiceError",
    "gemini_service",
    "LanguageResolution",
    "LanguageService",
    "language_service",
    "PDFProcessor",
    "PDFProcessingError",
    "PDFExtractionResult",
    "ExtractedPage",
    "pdf_processor",
    "TextChunker",
    "DocumentChunk",
    "text_chunker",
    "EmbeddingService",
    "EmbeddingServiceError",
    "embedding_service",
    "FAISSVectorStore",
    "VectorStoreError",
    "vector_store",
    "RetrievalService",
    "RetrievedChunk",
    "retrieval_service",
    "DocumentService",
    "DocumentServiceError",
    "document_service",
    "RAGService",
    "rag_service",
    "SchemeService",
    "SchemeServiceError",
    "scheme_service",
    "EligibilityService",
    "eligibility_service",
    "JurisdictionService",
    "JurisdictionServiceError",
    "jurisdiction_service",
    "LegalService",
    "LegalServiceError",
    "legal_service",
    "AnalyticsService",
    "AnalyticsValidationError",
    "analytics_service",
    "ReportService",
    "report_service",
    "AuthService",
    "AuthServiceError",
    "auth_service",
    "UserService",
    "UserServiceError",
    "user_service",
    "PasswordService",
    "PasswordServiceError",
    "password_service",
    "CooperativeService",
    "CooperativeServiceError",
    "cooperative_service",
    "CooperativeSearchService",
    "cooperative_search_service",
    "MembershipService",
    "membership_service",
    "AgricultureAIService",
    "AgricultureAIServiceError",
    "agriculture_ai_service",
    "AgricultureKnowledgeService",
    "AgricultureServiceError",
    "agriculture_knowledge_service",
    "CropAdvisoryService",
    "crop_advisory_service",
    "WeatherService",
    "weather_service",
]
