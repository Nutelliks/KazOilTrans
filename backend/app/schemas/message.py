"""Contact message schemas - contract section 5 and 6."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.schemas.common import ORMModel, UtcDateTime


class ContactCreate(BaseModel):
    name: str = Field(min_length=2, max_length=150)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=30)
    subject: Optional[str] = Field(default=None, max_length=200)
    message: str = Field(min_length=5, max_length=2000)


class ContactAccepted(BaseModel):
    id: int
    created_at: UtcDateTime
    message: str


class MessageOut(ORMModel):
    id: int
    name: str
    email: str
    phone: Optional[str] = None
    subject: Optional[str] = None
    message: str
    is_read: bool
    created_at: UtcDateTime


class MessageUpdate(BaseModel):
    is_read: bool


__all__ = ["ContactCreate", "ContactAccepted", "MessageOut", "MessageUpdate"]
