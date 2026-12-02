"""Authentication schemas (contract section 3)."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models.enums import UserRole
from app.schemas.common import ORMModel, UtcDateTime


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=256)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=1, max_length=4096)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=256)
    new_password: str = Field(min_length=8, max_length=256)


class LogoutRequest(BaseModel):
    """Optional body - without it every active refresh token is revoked."""

    refresh_token: Optional[str] = Field(default=None, max_length=4096)


class UserOut(ORMModel):
    id: int
    email: str
    full_name: str
    role: UserRole
    is_active: bool
    created_at: UtcDateTime


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


__all__ = [
    "LoginRequest",
    "RefreshRequest",
    "ChangePasswordRequest",
    "LogoutRequest",
    "UserOut",
    "TokenResponse",
]
