"""Customer inquiry (request) models and their status history."""

from __future__ import annotations

from datetime import datetime
from typing import Optional

from sqlalchemy import Enum, Float, ForeignKey, Index, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, created_at_column, updated_at_column
from app.models.enums import InquiryStatus, InquiryType


def _inquiry_type_enum() -> Enum:
    return Enum(
        InquiryType,
        name="inquirytype",
        native_enum=False,
        length=20,
        values_callable=lambda enum_cls: [member.value for member in enum_cls],
        validate_strings=True,
    )


def _inquiry_status_enum() -> Enum:
    return Enum(
        InquiryStatus,
        name="inquirystatus",
        native_enum=False,
        length=20,
        values_callable=lambda enum_cls: [member.value for member in enum_cls],
        validate_strings=True,
    )


class Inquiry(Base):
    __tablename__ = "inquiries"
    __table_args__ = (
        Index("ix_inquiries_status_created_at", "status", "created_at"),
        Index("ix_inquiries_type_created_at", "type", "created_at"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    type: Mapped[InquiryType] = mapped_column(_inquiry_type_enum(), nullable=False, index=True)
    status: Mapped[InquiryStatus] = mapped_column(
        _inquiry_status_enum(), nullable=False, default=InquiryStatus.NEW, index=True
    )
    contact_name: Mapped[str] = mapped_column(String(150), nullable=False)
    company_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    phone: Mapped[str] = mapped_column(String(30), nullable=False)
    email: Mapped[str] = mapped_column(String(200), nullable=False)
    product_type: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    quantity: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    cargo_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    pickup_location: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    destination: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    extra_info: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = created_at_column()
    updated_at: Mapped[datetime] = updated_at_column()

    history: Mapped[list["InquiryHistory"]] = relationship(
        back_populates="inquiry",
        cascade="all, delete-orphan",
        order_by="InquiryHistory.id",
    )


class InquiryHistory(Base):
    """Audit trail of inquiry status transitions and internal notes."""

    __tablename__ = "inquiry_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    inquiry_id: Mapped[int] = mapped_column(
        ForeignKey("inquiries.id", ondelete="CASCADE"), nullable=False, index=True
    )
    from_status: Mapped[Optional[InquiryStatus]] = mapped_column(
        _inquiry_status_enum(), nullable=True
    )
    to_status: Mapped[InquiryStatus] = mapped_column(_inquiry_status_enum(), nullable=False)
    note: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    changed_by_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    changed_by_name: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    created_at: Mapped[datetime] = created_at_column()

    inquiry: Mapped[Inquiry] = relationship(back_populates="history")
