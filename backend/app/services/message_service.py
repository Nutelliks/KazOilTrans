"""Contact message services."""

from __future__ import annotations

from typing import List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.message import ContactMessage
from app.repositories.misc import MessageRepository
from app.schemas.message import ContactCreate


def create_message(db: Session, payload: ContactCreate) -> ContactMessage:
    repository = MessageRepository(db)
    message = ContactMessage(
        name=payload.name.strip(),
        email=payload.email.strip().lower(),
        phone=(payload.phone or None),
        subject=(payload.subject or None),
        message=payload.message.strip(),
        is_read=False,
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def list_messages(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: Optional[str] = None,
    is_read: Optional[bool] = None,
) -> Tuple[List[ContactMessage], int]:
    repository = MessageRepository(db)
    items = repository.list_messages(
        search=search, is_read=is_read, offset=(page - 1) * page_size, limit=page_size
    )
    total = repository.count_messages(search=search, is_read=is_read)
    return items, total


def get_message(db: Session, message_id: int) -> ContactMessage:
    message = MessageRepository(db).get(message_id)
    if message is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Message not found"
        )
    return message


def set_read_state(db: Session, message: ContactMessage, is_read: bool) -> ContactMessage:
    message.is_read = is_read
    db.commit()
    db.refresh(message)
    return message


def delete_message(db: Session, message: ContactMessage) -> None:
    db.delete(message)
    db.commit()


__all__ = [
    "create_message",
    "list_messages",
    "get_message",
    "set_read_state",
    "delete_message",
]
