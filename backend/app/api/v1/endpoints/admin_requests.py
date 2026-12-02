"""Admin inquiry management - contract section 6."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import PaginationParams, pagination_params, require_staff
from app.db.session import get_db
from app.models.enums import InquiryStatus, InquiryType
from app.models.user import User
from app.schemas.common import Page, build_page
from app.schemas.inquiry import (
    HistoryEntryOut,
    InquiryDetailOut,
    InquiryOut,
    NoteCreateRequest,
    StatusUpdateRequest,
)
from app.services import inquiry_service

router = APIRouter(prefix="/admin/requests", tags=["admin-requests"], dependencies=[Depends(require_staff)])


def _normalize(moment: Optional[datetime]) -> Optional[datetime]:
    """Convert an aware datetime to naive UTC so it matches the stored values."""
    if moment is None:
        return None
    if moment.tzinfo is not None:
        return moment.astimezone(timezone.utc).replace(tzinfo=None)
    return moment


@router.get("", response_model=Page[InquiryOut], summary="List inquiries")
def list_requests(
    params: PaginationParams = Depends(pagination_params),
    type: Optional[InquiryType] = Query(default=None),
    status: Optional[InquiryStatus] = Query(default=None),
    search: Optional[str] = Query(default=None, max_length=200),
    date_from: Optional[datetime] = Query(default=None),
    date_to: Optional[datetime] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[InquiryOut]:
    items, total = inquiry_service.list_inquiries(
        db,
        page=params.page,
        page_size=params.page_size,
        inquiry_type=type,
        inquiry_status=status,
        search=search,
        date_from=_normalize(date_from),
        date_to=_normalize(date_to),
    )
    return build_page(
        [InquiryOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.get("/{inquiry_id}", response_model=InquiryDetailOut, summary="Inquiry detail")
def get_request(inquiry_id: int, db: Session = Depends(get_db)) -> InquiryDetailOut:
    inquiry = inquiry_service.get_inquiry(db, inquiry_id)
    history = inquiry_service.get_history(db, inquiry.id)
    return InquiryDetailOut(
        **InquiryOut.model_validate(inquiry).model_dump(),
        notes=inquiry.notes,
        history=[HistoryEntryOut.model_validate(entry) for entry in history],
    )


@router.patch("/{inquiry_id}/status", response_model=InquiryOut, summary="Change inquiry status")
def update_request_status(
    inquiry_id: int,
    payload: StatusUpdateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
) -> InquiryOut:
    inquiry = inquiry_service.get_inquiry(db, inquiry_id)
    updated = inquiry_service.update_status(db, inquiry, payload.status, payload.note, user)
    return InquiryOut.model_validate(updated)


@router.post("/{inquiry_id}/notes", response_model=InquiryOut, summary="Append an internal note")
def add_request_note(
    inquiry_id: int,
    payload: NoteCreateRequest,
    db: Session = Depends(get_db),
    user: User = Depends(require_staff),
) -> InquiryOut:
    inquiry = inquiry_service.get_inquiry(db, inquiry_id)
    updated = inquiry_service.add_note(db, inquiry, payload.note, user)
    return InquiryOut.model_validate(updated)


@router.get(
    "/{inquiry_id}/history",
    response_model=List[HistoryEntryOut],
    summary="Status history and internal notes log",
)
def get_request_history(inquiry_id: int, db: Session = Depends(get_db)) -> List[HistoryEntryOut]:
    inquiry = inquiry_service.get_inquiry(db, inquiry_id)
    history = inquiry_service.get_history(db, inquiry.id)
    return [HistoryEntryOut.model_validate(entry) for entry in history]


__all__ = ["router"]
