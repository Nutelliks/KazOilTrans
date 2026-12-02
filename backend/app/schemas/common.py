"""Shared schema helpers: ORM base model, pagination envelope, UTC serialisation."""

from __future__ import annotations

import math
from datetime import date, datetime, timezone
from typing import Annotated, Generic, List, TypeVar

from pydantic import BaseModel, ConfigDict, PlainSerializer


def _iso_utc(value: datetime) -> str:
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    else:
        value = value.astimezone(timezone.utc)
    return value.strftime("%Y-%m-%dT%H:%M:%SZ")


def _iso_date(value: date) -> str:
    return value.isoformat()


#: ``datetime`` rendered as an ISO-8601 UTC string ending with ``Z``.
UtcDateTime = Annotated[datetime, PlainSerializer(_iso_utc, return_type=str, when_used="json")]
#: ``date`` rendered as ``YYYY-MM-DD``.
IsoDate = Annotated[date, PlainSerializer(_iso_date, return_type=str, when_used="json")]


class ORMModel(BaseModel):
    """Base schema able to read attributes from ORM objects."""

    model_config = ConfigDict(from_attributes=True)


T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    """Pagination envelope used by every list endpoint."""

    items: List[T]
    total: int
    page: int
    page_size: int
    pages: int


def build_page(items: List[T], total: int, page: int, page_size: int) -> Page[T]:
    pages = math.ceil(total / page_size) if page_size > 0 else 0
    return Page[T](items=items, total=total, page=page, page_size=page_size, pages=pages)
