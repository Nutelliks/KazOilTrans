"""Inquiry (request) services."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.enums import InquiryStatus, InquiryType
from app.models.inquiry import Inquiry, InquiryHistory
from app.models.user import User
from app.repositories.inquiries import InquiryHistoryRepository, InquiryRepository
from app.schemas.inquiry import InquiryCreate


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def create_inquiry(db: Session, payload: InquiryCreate) -> Inquiry:
    """Persist a public request. The customer only ever sees the acknowledgement."""
    repository = InquiryRepository(db)
    data = payload.model_dump()
    inquiry = Inquiry(
        type=data["type"],
        status=InquiryStatus.NEW,
        contact_name=data["contact_name"].strip(),
        company_name=(data.get("company_name") or None),
        phone=data["phone"].strip(),
        email=data["email"].strip().lower(),
        product_type=data.get("product_type"),
        quantity=data.get("quantity"),
        message=data.get("message"),
        cargo_description=data.get("cargo_description"),
        pickup_location=data.get("pickup_location"),
        destination=data.get("destination"),
        extra_info=data.get("extra_info"),
    )
    db.add(inquiry)
    db.commit()
    db.refresh(inquiry)
    return inquiry


def list_inquiries(
    db: Session,
    *,
    page: int,
    page_size: int,
    inquiry_type: Optional[InquiryType] = None,
    inquiry_status: Optional[InquiryStatus] = None,
    search: Optional[str] = None,
    date_from: Optional[datetime] = None,
    date_to: Optional[datetime] = None,
) -> Tuple[List[Inquiry], int]:
    repository = InquiryRepository(db)
    items = repository.list_inquiries(
        inquiry_type=inquiry_type,
        status=inquiry_status,
        search=search,
        date_from=date_from,
        date_to=date_to,
        offset=(page - 1) * page_size,
        limit=page_size,
    )
    total = repository.count_inquiries(
        inquiry_type=inquiry_type,
        status=inquiry_status,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )
    return items, total


def get_inquiry(db: Session, inquiry_id: int) -> Inquiry:
    inquiry = InquiryRepository(db).get(inquiry_id)
    if inquiry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Inquiry not found"
        )
    return inquiry


def get_history(db: Session, inquiry_id: int) -> List[InquiryHistory]:
    return InquiryHistoryRepository(db).for_inquiry(inquiry_id)


def update_status(
    db: Session, inquiry: Inquiry, new_status: InquiryStatus, note: Optional[str], user: User
) -> Inquiry:
    """Change the status and record the transition in ``inquiry_history``."""
    previous = inquiry.status
    inquiry.status = new_status
    if note:
        inquiry.notes = _append_note(inquiry.notes, note)
    db.add(
        InquiryHistory(
            inquiry_id=inquiry.id,
            from_status=previous,
            to_status=new_status,
            note=note,
            changed_by_id=user.id,
            changed_by_name=user.full_name,
        )
    )
    db.commit()
    db.refresh(inquiry)
    return inquiry


def add_note(db: Session, inquiry: Inquiry, note: str, user: User) -> Inquiry:
    """Append an internal note to the inquiry and log it in the history."""
    inquiry.notes = _append_note(inquiry.notes, note)
    db.add(
        InquiryHistory(
            inquiry_id=inquiry.id,
            from_status=inquiry.status,
            to_status=inquiry.status,
            note=note,
            changed_by_id=user.id,
            changed_by_name=user.full_name,
        )
    )
    db.commit()
    db.refresh(inquiry)
    return inquiry


def _append_note(existing: Optional[str], note: str) -> str:
    stamp = _now().strftime("%Y-%m-%d %H:%M")
    entry = f"[{stamp}] {note}"
    if existing:
        return f"{existing}\n{entry}"
    return entry


__all__ = [
    "create_inquiry",
    "list_inquiries",
    "get_inquiry",
    "get_history",
    "update_status",
    "add_note",
]
