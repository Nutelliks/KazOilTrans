"""Declarative base and shared column helpers."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List

from sqlalchemy import DateTime, MetaData, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}


class Base(DeclarativeBase):
    """Base class for every ORM model."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


def utcnow() -> datetime:
    """Naive UTC timestamp (stored consistently on SQLite and PostgreSQL)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)


def timestamp_column(**kwargs: Any) -> Mapped[datetime]:
    return mapped_column(DateTime, nullable=False, default=utcnow, **kwargs)


def created_at_column() -> Mapped[datetime]:
    return mapped_column(DateTime, nullable=False, default=utcnow, index=True)


def updated_at_column() -> Mapped[datetime]:
    return mapped_column(
        DateTime, nullable=False, default=utcnow, onupdate=utcnow, server_default=func.now()
    )


def json_column(**kwargs: Any) -> Mapped[Dict[str, Any]]:
    from sqlalchemy import JSON

    return mapped_column(JSON, nullable=False, default=dict, **kwargs)


def json_list_column(**kwargs: Any) -> Mapped[List[Any]]:
    """A JSON column holding a list (the default is a fresh empty list)."""
    from sqlalchemy import JSON

    return mapped_column(JSON, nullable=False, default=list, **kwargs)
