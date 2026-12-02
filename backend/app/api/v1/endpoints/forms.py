"""Public submission endpoints - contract section 5."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.inquiry import InquiryAccepted, InquiryCreate
from app.schemas.message import ContactAccepted, ContactCreate
from app.services import inquiry_service, message_service

router = APIRouter(tags=["public-forms"])


@router.post(
    "/requests",
    response_model=InquiryAccepted,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a request (wholesale / logistics / general)",
)
def create_request(payload: InquiryCreate, db: Session = Depends(get_db)) -> InquiryAccepted:
    inquiry = inquiry_service.create_inquiry(db, payload)
    return InquiryAccepted(
        id=inquiry.id,
        type=inquiry.type,
        status=inquiry.status,
        created_at=inquiry.created_at,
        message="Заявка принята",
    )


@router.post(
    "/contact",
    response_model=ContactAccepted,
    status_code=status.HTTP_201_CREATED,
    summary="Send a contact message",
)
def create_contact_message(payload: ContactCreate, db: Session = Depends(get_db)) -> ContactAccepted:
    message = message_service.create_message(db, payload)
    return ContactAccepted(
        id=message.id, created_at=message.created_at, message="Сообщение отправлено"
    )


__all__ = ["router"]
