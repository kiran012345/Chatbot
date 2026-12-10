"""Pydantic schemas for User Authentication, Token Refresh, and Password Reset APIs."""

from typing import Literal
from pydantic import BaseModel, Field

from app.models.user_models import UserOut


class RegisterRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=140)
    email: str = Field(..., min_length=5, max_length=254)
    mobile_number: str | None = Field(default=None, max_length=24)
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)
    state: str = Field(..., min_length=2, max_length=100)
    district: str = Field(..., min_length=2, max_length=100)
    preferred_language: str = Field(default="en", max_length=20)
    user_type: Literal["Citizen", "Cooperative Member", "Farmer"] = "Citizen"


class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)
    remember_me: bool = False


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in_seconds: int
    user: UserOut


class ForgotPasswordRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=254)


class ForgotPasswordResponse(BaseModel):
    success: bool = True
    message: str
    delivery_mode: str = "configured"
    dev_reset_token: str | None = None


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str = Field(..., min_length=8, max_length=128)


class GenericMessageResponse(BaseModel):
    success: bool = True
    message: str


# Legacy Task 8-10 backward-compatible schemas
class SessionTokenResponse(BaseModel):
    token: str
    role: str
    subject: str


class AdminLoginRequest(BaseModel):
    username: str = Field(default="", max_length=120)
    password: str = Field(default="", max_length=256)
    access_key: str = Field(default="", max_length=256)


class AdminAuthStatusResponse(BaseModel):
    configured: bool
    authenticated_as_admin: bool
    subject: str | None = None
