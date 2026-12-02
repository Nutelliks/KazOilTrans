"""The command line utilities - ``create_admin`` and ``seed``."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

import pytest
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]


def _run_cli(module: str, *args: str, database_url: str) -> subprocess.CompletedProcess:
    env = dict(os.environ)
    env["DATABASE_URL"] = database_url
    env["SECRET_KEY"] = "cli-test-secret-key-0123456789-0123456789-abcdefgh"
    env["JWT_SECRET_KEY"] = "cli-test-jwt-secret-key-0123456789-0123456789-abcdefgh"
    env["ENVIRONMENT"] = "testing"
    return subprocess.run(
        [sys.executable, "-m", module, *args],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=180,
    )


@pytest.fixture()
def cli_database(tmp_path) -> tuple[str, Path]:
    """An empty SQLite database with the schema applied."""
    path = tmp_path / "cli.db"
    url = f"sqlite:///{path.as_posix()}"

    engine = create_engine(url, future=True)
    from app.db.base import Base
    import app.models  # noqa: F401

    Base.metadata.create_all(engine)
    engine.dispose()
    return url, path


def test_create_admin_creates_an_admin_account(cli_database) -> None:
    url, path = cli_database
    result = _run_cli(
        "app.cli.create_admin",
        "--email",
        "chief@example.com",
        "--password",
        "Str0ngAdminPass!2026",
        "--full-name",
        "Главный Администратор",
        "--role",
        "ADMIN",
        database_url=url,
    )
    assert result.returncode == 0, result.stderr
    assert "Created user 'chief@example.com' with role ADMIN." in result.stdout

    engine = create_engine(url, future=True)
    with sessionmaker(bind=engine)() as session:
        rows = session.execute(
            text("SELECT email, full_name, role, is_active, hashed_password FROM users")
        ).all()
    engine.dispose()

    assert len(rows) == 1
    email, full_name, role, is_active, hashed_password = rows[0]
    assert email == "chief@example.com"
    assert full_name == "Главный Администратор"
    assert role == "ADMIN"
    assert is_active == 1
    # The password is stored as an Argon2 hash, never in clear text.
    assert hashed_password.startswith("$argon2")
    assert "Str0ngAdminPass!2026" not in hashed_password


def test_create_admin_can_create_an_editor(cli_database) -> None:
    url, _ = cli_database
    result = _run_cli(
        "app.cli.create_admin",
        "--email",
        "editor@example.com",
        "--password",
        "Str0ngEditorPass!2026",
        "--full-name",
        "Редактор",
        "--role",
        "EDITOR",
        database_url=url,
    )
    assert result.returncode == 0, result.stderr
    assert "role EDITOR" in result.stdout


def test_create_admin_generates_a_strong_password(cli_database) -> None:
    url, path = cli_database
    result = _run_cli(
        "app.cli.create_admin",
        "--email",
        "generated@example.com",
        "--generate-password",
        "--full-name",
        "Сгенерированный",
        database_url=url,
    )
    assert result.returncode == 0, result.stderr
    assert "Generated password:" in result.stdout

    generated = [
        line.split("Generated password: ", 1)[1].strip()
        for line in result.stdout.splitlines()
        if line.startswith("Generated password: ")
    ]
    assert len(generated) == 1
    password = generated[0]
    assert len(password) >= 12
    assert len(set(password)) >= 4

    engine = create_engine(url, future=True)
    with sessionmaker(bind=engine)() as session:
        stored = session.execute(
            text("SELECT hashed_password FROM users WHERE email = 'generated@example.com'")
        ).scalar_one()
    engine.dispose()
    assert stored.startswith("$argon2")
    assert password not in stored


def test_create_admin_refuses_a_weak_password(cli_database) -> None:
    url, path = cli_database
    result = _run_cli(
        "app.cli.create_admin",
        "--email",
        "weak@example.com",
        "--password",
        "abc",
        "--full-name",
        "Слабый",
        database_url=url,
    )
    assert result.returncode != 0
    assert "at least 8 characters" in (result.stderr + result.stdout)
    # Nothing was written to the database.
    engine = create_engine(url, future=True)
    with sessionmaker(bind=engine)() as session:
        count = session.execute(text("SELECT COUNT(*) FROM users")).scalar_one()
    engine.dispose()
    assert count == 0


def test_create_admin_requires_an_email(cli_database) -> None:
    url, _ = cli_database
    result = _run_cli(
        "app.cli.create_admin", "--password", "Str0ngAdminPass!2026", database_url=url
    )
    assert result.returncode != 0
    assert "--email is required" in (result.stderr + result.stdout)


def test_create_admin_rejects_a_duplicate_email(cli_database) -> None:
    url, _ = cli_database
    args = (
        "app.cli.create_admin",
        "--email",
        "dup@example.com",
        "--password",
        "Str0ngAdminPass!2026",
        "--full-name",
        "Дубликат",
    )
    first = _run_cli(*args, database_url=url)
    assert first.returncode == 0, first.stderr
    second = _run_cli(*args, database_url=url)
    assert second.returncode != 0
    assert "already exists" in (second.stderr + second.stdout)


def test_seed_inserts_the_documented_demo_dataset(cli_database) -> None:
    url, path = cli_database
    result = _run_cli("app.cli.seed", "--demo", database_url=url)
    assert result.returncode == 0, result.stderr
    assert "Seed complete" in result.stdout
    assert "is_demo = true" in result.stdout

    engine = create_engine(url, future=True)
    with sessionmaker(bind=engine)() as session:
        counts = {
            table: session.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar_one()
            for table in (
                "services",
                "product_categories",
                "products",
                "stations",
                "news_articles",
            )
        }
        demo_counts = {
            table: session.execute(
                text(f"SELECT COUNT(*) FROM {table} WHERE is_demo = 1")
            ).scalar_one()
            for table in counts
        }
        settings_row = session.execute(
            text(
                "SELECT company_name, legal_name, director, registration_date, phone, email, "
                'address, working_hours, activities, "values" FROM site_settings'
            )
        ).one()
        categories = [
            str(row)
            for row in session.execute(
                text("SELECT code FROM product_categories ORDER BY sort_order")
            ).scalars().all()
        ]
        stations = [
            str(row)
            for row in session.execute(
                text("SELECT verification_status FROM stations")
            ).scalars().all()
        ]
        users = session.execute(text("SELECT COUNT(*) FROM users")).scalar_one()
        inquiries = session.execute(text("SELECT COUNT(*) FROM inquiries")).scalar_one()
    engine.dispose()

    # The counts of docs/DEMO_DATA.md.
    assert counts == {
        "services": 4,
        "product_categories": 6,
        "products": 8,
        "stations": 4,
        "news_articles": 3,
    }
    assert demo_counts == counts
    assert categories == [
        "DIESEL",
        "GASOLINE",
        "PETROL_95",
        "PETROL_92",
        "LPG",
        "OIL",
    ]
    assert set(stations) == {"PENDING"}
    # The demo admin account and the demo submissions are NOT created.
    assert users == 0
    assert inquiries == 0

    company_name, legal_name, director, registration_date, phone, email, address, hours, activities, values = settings_row
    assert company_name == "ТОО «КАЗОЙЛТРАНС»"
    assert legal_name == "ТОО «КАЗОЙЛТРАНС»"
    assert director == "МАХАТОВ АСЛАН АСЫЛБЕКҰЛЫ"
    assert str(registration_date) == "2023-09-25"
    # No contact details are invented.
    assert phone == ""
    assert email == ""
    assert address == ""
    assert hours == ""
    assert activities
    assert values


def test_seed_is_idempotent(cli_database) -> None:
    url, _ = cli_database
    first = _run_cli("app.cli.seed", "--demo", database_url=url)
    assert first.returncode == 0, first.stderr
    second = _run_cli("app.cli.seed", "--demo", database_url=url)
    assert second.returncode == 0, second.stderr

    engine = create_engine(url, future=True)
    with sessionmaker(bind=engine)() as session:
        counts = {
            table: session.execute(text(f"SELECT COUNT(*) FROM {table}")).scalar_one()
            for table in (
                "services",
                "product_categories",
                "products",
                "stations",
                "news_articles",
            )
        }
        settings_rows = session.execute(text("SELECT COUNT(*) FROM site_settings")).scalar_one()
    engine.dispose()

    assert counts == {
        "services": 4,
        "product_categories": 6,
        "products": 8,
        "stations": 4,
        "news_articles": 3,
    }
    assert settings_rows == 1


def test_seed_requires_the_demo_flag(cli_database) -> None:
    url, _ = cli_database
    result = _run_cli("app.cli.seed", database_url=url)
    assert result.returncode != 0
    assert "nothing to do" in (result.stderr + result.stdout)


def test_migrations_create_every_table(cli_database) -> None:
    """``alembic upgrade head`` produces the full schema on SQLite."""
    url, path = cli_database
    # Start from an empty file so the migration creates everything.
    path.unlink(missing_ok=True)

    env = dict(os.environ)
    env["DATABASE_URL"] = url
    result = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=180,
    )
    assert result.returncode == 0, result.stderr

    engine = create_engine(url, future=True)
    tables = set(inspect(engine).get_table_names())
    engine.dispose()

    expected = {
        "users",
        "refresh_tokens",
        "site_settings",
        "services",
        "product_categories",
        "products",
        "stations",
        "news_articles",
        "inquiries",
        "inquiry_history",
        "contact_messages",
        "media_assets",
        "alembic_version",
    }
    assert expected.issubset(tables), f"missing tables: {expected - tables}"


def test_models_and_migration_do_not_drift(cli_database) -> None:
    """``alembic check`` reports no pending operations."""
    url, path = cli_database
    path.unlink(missing_ok=True)

    env = dict(os.environ)
    env["DATABASE_URL"] = url
    upgrade = subprocess.run(
        [sys.executable, "-m", "alembic", "upgrade", "head"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=180,
    )
    assert upgrade.returncode == 0, upgrade.stderr

    check = subprocess.run(
        [sys.executable, "-m", "alembic", "check"],
        cwd=str(BACKEND_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=180,
    )
    assert check.returncode == 0, check.stdout + check.stderr
    assert "No new upgrade operations detected" in (check.stdout + check.stderr)
