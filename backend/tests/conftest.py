"""Shared pytest fixtures.

The whole suite runs against an isolated in-memory SQLite database that is
created once per test session. Every test starts with empty tables, and the
FastAPI dependency ``get_db`` is overridden so that the application always
talks to the test database instead of the configured one.
"""

from __future__ import annotations

import os
import tempfile
from pathlib import Path
from typing import Iterator

import pytest

BACKEND_DIR = Path(__file__).resolve().parents[1]

# The environment must be configured *before* ``app`` is imported: the settings
# singleton is created at import time.
os.environ.setdefault("ENVIRONMENT", "testing")
os.environ.setdefault("RATE_LIMIT_ENABLED", "false")
os.environ.setdefault("LOG_LEVEL", "WARNING")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-the-automated-test-suite-0123456789")
os.environ.setdefault("JWT_SECRET_KEY", "test-jwt-secret-for-the-automated-test-suite-0123456789")

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import Session, sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

import app.models  # noqa: E402,F401  (register every model on the metadata)
from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import get_db, install_sqlite_unicode_functions  # noqa: E402
from app.main import app as fastapi_app  # noqa: E402
from app.models.content import (  # noqa: E402
    NewsArticle,
    Product,
    ProductCategory,
    Service,
    Station,
)
from app.models.enums import UserRole, VerificationStatus  # noqa: E402
from app.models.user import User  # noqa: E402

ADMIN_EMAIL = "admin.test@kazoiltrans.kz"
EDITOR_EMAIL = "editor.test@kazoiltrans.kz"
ADMIN_PASSWORD = "Adm1nTestPass!2026"
EDITOR_PASSWORD = "Ed1torTestPass!2026"


@pytest.fixture(scope="session")
def engine():
    """A single in-memory SQLite database shared by the whole session."""
    test_engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    install_sqlite_unicode_functions(test_engine)
    Base.metadata.create_all(test_engine)
    yield test_engine
    test_engine.dispose()


@pytest.fixture(scope="session")
def session_factory(engine):
    return sessionmaker(
        bind=engine, autoflush=False, autocommit=False, expire_on_commit=False
    )


@pytest.fixture(autouse=True)
def override_get_db(engine, session_factory) -> Iterator[None]:
    """Route every request of the application to the test database."""
    fastapi_app.dependency_overrides.pop(get_db, None)

    def _get_db() -> Iterator[Session]:
        session = session_factory()
        try:
            yield session
        finally:
            session.close()

    fastapi_app.dependency_overrides[get_db] = _get_db
    try:
        yield
    finally:
        fastapi_app.dependency_overrides.pop(get_db, None)


@pytest.fixture(autouse=True)
def clean_tables(engine) -> Iterator[None]:
    """Every test starts from an empty database."""
    with engine.begin() as connection:
        for table in reversed(Base.metadata.sorted_tables):
            connection.execute(table.delete())
    yield


@pytest.fixture()
def db(session_factory) -> Iterator[Session]:
    session = session_factory()
    try:
        yield session
    finally:
        session.close()


# --------------------------------------------------------------------------- #
# Users and tokens
# --------------------------------------------------------------------------- #
@pytest.fixture()
def admin_user(db: Session) -> User:
    user = User(
        email=ADMIN_EMAIL,
        full_name="Администратор Тестовый",
        hashed_password=hash_password(ADMIN_PASSWORD),
        role=UserRole.ADMIN,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def editor_user(db: Session) -> User:
    user = User(
        email=EDITOR_EMAIL,
        full_name="Редактор Тестовый",
        hashed_password=hash_password(EDITOR_PASSWORD),
        role=UserRole.EDITOR,
        is_active=True,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@pytest.fixture()
def inactive_user(db: Session) -> User:
    user = User(
        email="inactive.test@kazoiltrans.kz",
        full_name="Неактивный Пользователь",
        hashed_password=hash_password("Inactiv3Test!2026"),
        role=UserRole.EDITOR,
        is_active=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def _login(client: TestClient, email: str, password: str) -> dict:
    response = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text
    return response.json()


@pytest.fixture()
def admin_token(client: TestClient, admin_user: User) -> str:
    return _login(client, ADMIN_EMAIL, ADMIN_PASSWORD)["access_token"]


@pytest.fixture()
def editor_token(client: TestClient, editor_user: User) -> str:
    return _login(client, EDITOR_EMAIL, EDITOR_PASSWORD)["access_token"]


# --------------------------------------------------------------------------- #
# Clients
# --------------------------------------------------------------------------- #
@pytest.fixture()
def client() -> Iterator[TestClient]:
    """An anonymous client."""
    with TestClient(fastapi_app) as test_client:
        yield test_client


@pytest.fixture()
def admin_client(admin_token: str) -> Iterator[TestClient]:
    """A client authenticated as an ADMIN user."""
    with TestClient(
        fastapi_app, headers={"Authorization": f"Bearer {admin_token}"}
    ) as test_client:
        yield test_client


@pytest.fixture()
def editor_client(editor_token: str) -> Iterator[TestClient]:
    """A client authenticated as an EDITOR user."""
    with TestClient(
        fastapi_app, headers={"Authorization": f"Bearer {editor_token}"}
    ) as test_client:
        yield test_client


@pytest.fixture()
def raw_client() -> Iterator[TestClient]:
    """A client that does not re-raise unhandled server errors."""
    with TestClient(fastapi_app, raise_server_exceptions=False) as test_client:
        yield test_client


# --------------------------------------------------------------------------- #
# Seeded content
# --------------------------------------------------------------------------- #
@pytest.fixture()
def seeded_content(db: Session) -> dict:
    """A small, deterministic content dataset used by the read endpoints."""
    diesel = ProductCategory(
        name="Дизельное топливо",
        slug="diesel",
        code="DIESEL",
        description="Дизельное топливо.",
        sort_order=1,
    )
    lpg = ProductCategory(
        name="Сжиженный газ",
        slug="lpg",
        code="LPG",
        description="Сжиженный автомобильный газ.",
        sort_order=2,
    )
    db.add_all([diesel, lpg])
    db.commit()
    db.refresh(diesel)
    db.refresh(lpg)

    products = [
        Product(
            name="Дизельное топливо ДТ-2",
            slug="diesel-fuel-dt-2",
            category_id=diesel.id,
            specs={"ГОСТ": "ГОСТ 325-2012"},
            is_published=True,
        ),
        Product(
            name="Сжиженный автомобильный газ (САГ)",
            slug="liquefied-petroleum-gas",
            category_id=lpg.id,
            specs={"Назначение": "Автотранспорт"},
            is_published=True,
        ),
        Product(
            name="Черновик продукта",
            slug="draft-product",
            category_id=diesel.id,
            specs={},
            is_published=False,
        ),
    ]
    services = [
        Service(
            title="Оптовая торговля топливом",
            slug="wholesale-fuel-trading",
            summary="Оптовые поставки топлива.",
            sort_order=1,
            is_published=True,
        ),
        Service(
            title="Черновик услуги",
            slug="draft-service",
            sort_order=2,
            is_published=False,
        ),
    ]
    stations = [
        Station(
            name="АЗС Актобе — Западный",
            address="ул. Абыла хана Жанабаты, 32",
            city="Актобе",
            region="Актобе",
            latitude=50.2839,
            longitude=57.1670,
            verification_status=VerificationStatus.PENDING,
            is_published=True,
        ),
        Station(
            name="АЗС Астана — Северный",
            address="пр. Суюкмак, 10",
            city="Астана",
            region="Астана",
            latitude=51.1694,
            longitude=71.4491,
            verification_status=VerificationStatus.VERIFIED,
            is_published=True,
        ),
    ]
    news = [
        NewsArticle(
            title="Запущены разделы оптовых поставок",
            slug="zapushcheny-razdely-optovyh-postavok",
            summary="Краткое описание.",
            content="Текст новости.",
            is_published=True,
        ),
        NewsArticle(
            title="Черновик новости",
            slug="draft-news",
            summary="Черновик.",
            content="Черновик.",
            is_published=False,
        ),
    ]
    db.add_all(products + services + stations + news)
    db.commit()
    for entity in products + services + stations + news:
        db.refresh(entity)

    return {
        "diesel": diesel,
        "lpg": lpg,
        "products": products,
        "services": services,
        "stations": stations,
        "news": news,
    }


@pytest.fixture()
def media_root(tmp_path, monkeypatch) -> Path:
    """Redirect the upload directory into a temporary folder."""
    from app.core.config import settings

    target = tmp_path / "uploads"
    target.mkdir(parents=True, exist_ok=True)
    monkeypatch.setattr(settings, "MEDIA_ROOT", target)
    return target


@pytest.fixture()
def temp_database_url() -> str:
    """A file based SQLite URL for CLI / subprocess tests."""
    handle = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    handle.close()
    Path(handle.name).unlink(missing_ok=True)
    return f"sqlite:///{Path(handle.name).as_posix()}"
