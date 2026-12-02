"""Admin-only schemas: user management, dashboard and uploads."""

from __future__ import annotations

from typing import Dict, List, Optional

from pydantic import BaseModel, EmailStr, Field

from app.models.enums import InquiryStatus, InquiryType, UserRole
from app.schemas.common import ORMModel, UtcDateTime


# --------------------------------------------------------------------------- #
# Users
# --------------------------------------------------------------------------- #
class UserCreate(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=8, max_length=256)
    role: UserRole = UserRole.EDITOR
    is_active: bool = True


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    password: Optional[str] = Field(default=None, min_length=8, max_length=256)
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class ResetPasswordRequest(BaseModel):
    new_password: str = Field(min_length=8, max_length=256)


# --------------------------------------------------------------------------- #
# Dashboard
# --------------------------------------------------------------------------- #
class RecentInquiry(ORMModel):
    id: int
    type: InquiryType
    contact_name: str
    company_name: Optional[str] = None
    status: InquiryStatus
    created_at: UtcDateTime


class RecentMessage(ORMModel):
    id: int
    name: str
    subject: Optional[str] = None
    is_read: bool
    created_at: UtcDateTime


class MonthlyTrendEntry(BaseModel):
    month: str
    total: int = 0
    wholesale: int = 0
    logistics: int = 0
    general: int = 0


class DashboardOut(BaseModel):
    total_inquiries: int = 0
    new_inquiries: int = 0
    in_progress_inquiries: int = 0
    completed_inquiries: int = 0
    rejected_inquiries: int = 0
    total_messages: int = 0
    unread_messages: int = 0
    total_stations: int = 0
    total_products: int = 0
    total_services: int = 0
    total_news: int = 0
    inquiries_by_type: Dict[str, int] = Field(default_factory=dict)
    inquiries_by_status: Dict[str, int] = Field(default_factory=dict)
    monthly_trend: List[MonthlyTrendEntry] = Field(default_factory=list)
    recent_inquiries: List[RecentInquiry] = Field(default_factory=list)
    recent_messages: List[RecentMessage] = Field(default_factory=list)


# --------------------------------------------------------------------------- #
# Uploads
# --------------------------------------------------------------------------- #
class UploadOut(ORMModel):
    id: int
    filename: str
    url: str
    content_type: str
    size_bytes: int


__all__ = [
    "UserCreate",
    "UserUpdate",
    "ResetPasswordRequest",
    "DashboardOut",
    "MonthlyTrendEntry",
    "RecentInquiry",
    "RecentMessage",
    "UploadOut",
]
