"""Inquiry (request) schemas - contract sections 5 and 6."""

from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models.enums import InquiryStatus, InquiryType
from app.schemas.common import ORMModel, UtcDateTime


class InquiryCreate(BaseModel):
    """Payload of ``POST /requests`` with per-type conditional requirements."""

    type: InquiryType
    contact_name: str = Field(min_length=2, max_length=150)
    company_name: Optional[str] = Field(default=None, max_length=200)
    phone: str = Field(min_length=7, max_length=30)
    email: EmailStr
    product_type: Optional[str] = Field(default=None, max_length=150)
    quantity: Optional[float] = Field(default=None, gt=0)
    message: Optional[str] = Field(default=None, max_length=2000)
    cargo_description: Optional[str] = Field(default=None, max_length=2000)
    pickup_location: Optional[str] = Field(default=None, max_length=300)
    destination: Optional[str] = Field(default=None, max_length=300)
    extra_info: Optional[str] = Field(default=None, max_length=2000)

    @model_validator(mode="after")
    def _check_type_requirements(self) -> "InquiryCreate":
        if self.type == InquiryType.WHOLESALE:
            missing = []
            if not self.product_type:
                missing.append("product_type")
            if self.quantity is None:
                missing.append("quantity")
            if missing:
                raise ValueError(
                    "Field is required for WHOLESALE requests: " + ", ".join(missing)
                )
        if self.type == InquiryType.LOGISTICS:
            missing = []
            if not self.cargo_description:
                missing.append("cargo_description")
            if not self.pickup_location:
                missing.append("pickup_location")
            if not self.destination:
                missing.append("destination")
            if missing:
                raise ValueError(
                    "Field is required for LOGISTICS requests: " + ", ".join(missing)
                )
        return self


class InquiryAccepted(BaseModel):
    """Response of ``POST /requests``."""

    id: int
    type: InquiryType
    status: InquiryStatus
    created_at: UtcDateTime
    message: str


class InquiryOut(ORMModel):
    id: int
    type: InquiryType
    status: InquiryStatus
    contact_name: str
    company_name: Optional[str] = None
    phone: str
    email: str
    product_type: Optional[str] = None
    quantity: Optional[float] = None
    message: Optional[str] = None
    cargo_description: Optional[str] = None
    pickup_location: Optional[str] = None
    destination: Optional[str] = None
    extra_info: Optional[str] = None
    created_at: UtcDateTime
    updated_at: UtcDateTime


class HistoryEntryOut(ORMModel):
    id: int
    from_status: Optional[InquiryStatus] = None
    to_status: InquiryStatus
    note: Optional[str] = None
    changed_by_id: Optional[int] = None
    changed_by_name: Optional[str] = None
    created_at: UtcDateTime


class InquiryDetailOut(InquiryOut):
    """``GET /admin/requests/{id}`` - inquiry plus internal notes and history."""

    notes: Optional[str] = None
    history: List[HistoryEntryOut] = Field(default_factory=list)


class StatusUpdateRequest(BaseModel):
    status: InquiryStatus
    note: Optional[str] = Field(default=None, max_length=2000)


class NoteCreateRequest(BaseModel):
    note: str = Field(min_length=1, max_length=2000)


__all__ = [
    "InquiryCreate",
    "InquiryAccepted",
    "InquiryOut",
    "InquiryDetailOut",
    "HistoryEntryOut",
    "StatusUpdateRequest",
    "NoteCreateRequest",
]
