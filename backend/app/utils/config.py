"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
import secrets
from dotenv import load_dotenv
from pydantic_settings import BaseSettings, SettingsConfigDict

# Load backend/.env into process environment without overwriting explicit env vars
load_dotenv(override=False)

BACKEND_ROOT = Path(__file__).resolve().parents[2]
_EPHEMERAL_DEV_SECRET = secrets.token_urlsafe(32)


class Settings(BaseSettings):
    """Centralized application settings sourced from .env and environment."""

    app_name: str = "Multilingual Cooperative Governance & Legal Assistance Chatbot"
    app_version: str = "0.1.0"
    environment: str = "development"

    host: str = "127.0.0.1"
    port: int = 8000

    # Comma-separated list of allowed frontend development origins for CORS
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Database connection string (SQLite by default; swap to PostgreSQL URL later)
    database_url: str = "sqlite:///./cooperative_ai.db"

    # Gemini API settings (kept strictly in environment variables)
    gemini_api_key: str = ""
    gemini_model: str = "gemini-2.5-flash"

    # RAG, PDF upload, chunking, embedding, and retrieval configuration
    max_upload_size_mb: int = 20
    chunk_size: int = 700
    chunk_overlap: int = 120
    embedding_model_name: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    retrieval_top_k: int = 5
    retrieval_similarity_threshold: float = 0.28

    # Grievance attachments & authentication settings (kept strictly in environment)
    max_grievance_attachment_mb: int = 5
    secret_key: str = ""
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    reset_token_expire_minutes: int = 30
    session_secret_key: str = ""
    admin_username: str = ""
    admin_password_hash: str = ""
    admin_access_key: str = ""

    # Optional SMTP email notification configuration
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_from_email: str = ""

    # Optional Weather API configuration (never fabricate live weather if unset)
    weather_api_key: str = ""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        """Return parsed list of non-empty CORS origin URLs."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def database_backend(self) -> str:
        """Identify the configured database dialect without exposing credentials."""
        if self.database_url.startswith("sqlite"):
            return "sqlite"
        if self.database_url.startswith("postgresql"):
            return "postgresql"
        return "other"

    @property
    def has_valid_gemini_key(self) -> bool:
        """Return True only if a non-placeholder Gemini API key is configured."""
        key = self.gemini_api_key.strip()
        return bool(key) and key != "your_gemini_api_key"

    @property
    def resolved_gemini_model(self) -> str:
        """Return configured Gemini model name, falling back if placeholder is set."""
        model = self.gemini_model.strip()
        if not model or model == "your_supported_gemini_model":
            return "gemini-2.5-flash"
        return model

    @property
    def resolved_session_secret(self) -> str:
        """Return configured JWT/session signing secret, or ephemeral runtime secret in dev."""
        configured = self.secret_key.strip() or self.session_secret_key.strip()
        return configured if configured else _EPHEMERAL_DEV_SECRET

    @property
    def is_admin_auth_configured(self) -> bool:
        """Return True only when explicit admin credentials are configured in env."""
        has_user_pass = bool(self.admin_username.strip() and self.admin_password_hash.strip())
        has_access_key = bool(self.admin_access_key.strip())
        return has_user_pass or has_access_key

    @property
    def is_smtp_configured(self) -> bool:
        """Return True only when all required SMTP credentials are set."""
        return bool(
            self.smtp_host.strip()
            and self.smtp_username.strip()
            and self.smtp_password.strip()
            and self.smtp_from_email.strip()
        )

    @property
    def data_dir(self) -> Path:
        return BACKEND_ROOT / "data"

    @property
    def uploads_dir(self) -> Path:
        return self.data_dir / "uploads"

    @property
    def grievance_attachments_dir(self) -> Path:
        return self.data_dir / "grievance_attachments"

    @property
    def cooperative_docs_dir(self) -> Path:
        return self.data_dir / "cooperative_documents"

    @property
    def faiss_index_dir(self) -> Path:
        return self.data_dir / "faiss_index"

    @property
    def metadata_dir(self) -> Path:
        return self.data_dir / "metadata"


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()
