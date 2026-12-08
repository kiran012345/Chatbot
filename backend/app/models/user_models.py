"""SQLAlchemy ORM models and Pydantic schemas for Users, Refresh Tokens, and Password Resets."""

from datetime import datetime, timezone
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base
from app.models.base import TimestampMixin

USER_ROLES: tuple[str, ...] = ("citizen", "admin", "super_admin")
PUBLIC_USER_TYPES: tuple[str, ...] = ("Citizen", "Cooperative Member", "Farmer")
ALL_USER_TYPES: tuple[str, ...] = (
    "Citizen",
    "Cooperative Member",
    "Farmer",
    "Administrator",
    "Super Administrator",
)


class UserRecord(TimestampMixin, Base):
    """Registered user account supporting citizens, members, admins, and super admins."""

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    full_name: Mapped[str] = mapped_column(String(140), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    mobile_number: Mapped[str | None] = mapped_column(String(24), nullable=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(30), nullable=False, default="citizen", index=True)
    user_type: Mapped[str] = mapped_column(String(50), nullable=False, default="Citizen")
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    preferred_language: Mapped[str] = mapped_column(String(20), nullable=False, default="en")
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)

    refresh_tokens: Mapped[list["RefreshTokenRecord"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )
    password_reset_tokens: Mapped[list["PasswordResetTokenRecord"]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
    )

    @property
    def subject_id(self) -> str:
        """Canonical owner/subject identifier compatible with grievances & notifications."""
        return f"USER-{self.id}"


class RefreshTokenRecord(Base):
    """Hashed rotating refresh tokens for persistent server-verified sessions."""

    __tablename__ = "refresh_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    replaced_by_hash: Mapped[str | None] = mapped_column(String(128), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user: Mapped["UserRecord"] = relationship(back_populates="refresh_tokens")


class PasswordResetTokenRecord(Base):
    """Single-use, time-limited hashed password reset tokens."""

    __tablename__ = "password_reset_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    token_hash: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    used_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )

    user: Mapped["UserRecord"] = relationship(back_populates="password_reset_tokens")


class RevokedAccessTokenRecord(Base):
    """Server-side JTI revocation list so logged-out JWT access tokens fail immediately."""

    __tablename__ = "revoked_access_tokens"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    jti: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, index=True)
    revoked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )


# --- Pydantic User Schemas (never include password_hash!) ---

class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subject_id: str
    full_name: str
    email: str
    mobile_number: str | None = None
    role: str
    user_type: str
    state: str
    district: str
    preferred_language: str
    is_active: bool
    is_verified: bool
    created_at: datetime
    updated_at: datetime


class UserProfileUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="allow")

    full_name: str | None = Field(default=None, min_length=2, max_length=140)
    mobile_number: str | None = Field(default=None, max_length=24)
    state: str | None = Field(default=None, min_length=2, max_length=100)
    district: str | None = Field(default=None, min_length=2, max_length=100)
    preferred_language: str | None = Field(default=None, max_length=20)
    user_type: Literal["Citizen", "Cooperative Member", "Farmer"] | None = None


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)


class AdminUserListResponse(BaseModel):
    users: list[UserOut]
    total: int
    page: int
    page_size: int


class AdminUserStatusUpdateRequest(BaseModel):
    is_active: bool


class AdminUserRoleUpdateRequest(BaseModel):
    role: Literal["citizen", "admin", "super_admin"]
