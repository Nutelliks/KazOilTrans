"""Database engine and session management."""

from __future__ import annotations

import sqlite3
from typing import Any, Generator

from sqlalchemy import create_engine, event
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


def _unicode_lower(value: Any) -> Any:
    """Unicode aware ``lower()`` used on SQLite.

    The SQLite built-in only folds ASCII, so Cyrillic text would never match a
    search pattern. PostgreSQL folds Unicode natively, so registering this
    function keeps both backends behaviourally identical.
    """
    if isinstance(value, str):
        return value.lower()
    return value


def install_sqlite_unicode_functions(engine: Engine) -> Engine:
    """Register the Unicode aware ``lower()`` on a SQLite engine."""
    if engine.dialect.name != "sqlite":
        return engine

    @event.listens_for(engine, "connect")
    def _register(dbapi_connection, _connection_record) -> None:
        if isinstance(dbapi_connection, sqlite3.Connection):
            dbapi_connection.create_function("lower", 1, _unicode_lower)

    return engine


def _engine_kwargs(database_url: str) -> dict:
    kwargs = {"pool_pre_ping": True, "future": True}
    if database_url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    return kwargs


engine: Engine = create_engine(settings.DATABASE_URL, **_engine_kwargs(settings.DATABASE_URL))
install_sqlite_unicode_functions(engine)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a request scoped session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_engine() -> Engine:
    return engine


def get_session_factory():
    return SessionLocal
