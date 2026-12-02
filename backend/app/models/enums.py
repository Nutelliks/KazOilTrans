"""Enumerations shared by models, schemas and the API contract."""

from __future__ import annotations

import enum


class UserRole(str, enum.Enum):
    ADMIN = "ADMIN"
    EDITOR = "EDITOR"


class InquiryType(str, enum.Enum):
    WHOLESALE = "WHOLESALE"
    LOGISTICS = "LOGISTICS"
    GENERAL = "GENERAL"


class InquiryStatus(str, enum.Enum):
    NEW = "NEW"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    REJECTED = "REJECTED"


class VerificationStatus(str, enum.Enum):
    VERIFIED = "VERIFIED"
    UNVERIFIED = "UNVERIFIED"
    PENDING = "PENDING"


class FuelCategory(str, enum.Enum):
    DIESEL = "DIESEL"
    GASOLINE = "GASOLINE"
    PETROL_95 = "PETROL_95"
    PETROL_92 = "PETROL_92"
    JET_A1 = "JET_A1"
    LPG = "LPG"
    OIL = "OIL"
    OTHER = "OTHER"


class ContentType(str, enum.Enum):
    """Supported upload content types (the ``FuelCategory`` of the media)."""

    JPEG = "image/jpeg"
    PNG = "image/png"
    WEBP = "image/webp"


__all__ = [
    "UserRole",
    "InquiryType",
    "InquiryStatus",
    "VerificationStatus",
    "FuelCategory",
    "ContentType",
]
