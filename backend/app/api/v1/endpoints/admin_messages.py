"""Admin contact message management - contract section 6."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.deps import PaginationParams, pagination_params, require_staff
from app.db.session import get_db
from app.schemas.common import Page, build_page
from app.schemas.message import MessageOut, MessageUpdate
from app.services import message_service

router = APIRouter(prefix="/admin/messages", tags=["admin-messages"], dependencies=[Depends(require_staff)])


@router.get("", response_model=Page[MessageOut], summary="List contact messages")
def list_messages(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    is_read: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[MessageOut]:
    items, total = message_service.list_messages(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        is_read=is_read,
    )
    return build_page(
        [MessageOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.patch("/{message_id}", response_model=MessageOut, summary="Mark a message read/unread")
def update_message(
    message_id: int, payload: MessageUpdate, db: Session = Depends(get_db)
) -> MessageOut:
    message = message_service.get_message(db, message_id)
    updated = message_service.set_read_state(db, message, payload.is_read)
    return MessageOut.model_validate(updated)


@router.delete("/{message_id}", status_code=status.HTTP_204_NO_CONTENT, summary="Delete a message")
def delete_message(message_id: int, db: Session = Depends(get_db)) -> Response:
    message = message_service.get_message(db, message_id)
    message_service.delete_message(db, message)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


__all__ = ["router"]
