"""Admin user management - contract section 6."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.enums import UserRole
from app.models.user import User


def test_users_are_listed_without_the_password(admin_client: TestClient, admin_user) -> None:
    response = admin_client.get("/api/v1/admin/users")
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == {"items", "total", "page", "page_size", "pages"}
    assert body["total"] >= 1
    item = body["items"][0]
    assert set(item) == {"id", "email", "full_name", "role", "is_active", "created_at"}
    assert "hashed_password" not in item


def test_user_can_be_created(admin_client: TestClient, client: TestClient, db: Session) -> None:
    response = admin_client.post(
        "/api/v1/admin/users",
        json={
            "email": "new.user@kazoiltrans.kz",
            "full_name": "Новый Пользователь",
            "password": "N3wUserPass!2026",
            "role": "EDITOR",
            "is_active": True,
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["email"] == "new.user@kazoiltrans.kz"
    assert body["role"] == "EDITOR"
    assert body["is_active"] is True
    assert "hashed_password" not in body

    stored = db.query(User).filter(User.email == "new.user@kazoiltrans.kz").one()
    assert stored.role == UserRole.EDITOR
    assert stored.hashed_password != "N3wUserPass!2026"
    assert stored.hashed_password.startswith("$argon2")

    # The created account can sign in.
    login = client.post(
        "/api/v1/auth/login",
        json={"email": "new.user@kazoiltrans.kz", "password": "N3wUserPass!2026"},
    )
    assert login.status_code == 200, login.text


def test_duplicate_email_is_rejected(admin_client: TestClient, admin_user) -> None:
    response = admin_client.post(
        "/api/v1/admin/users",
        json={
            "email": admin_user.email,
            "full_name": "Дубликат",
            "password": "N3wUserPass!2026",
            "role": "EDITOR",
        },
    )
    assert response.status_code == 409


def test_weak_password_is_rejected(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/api/v1/admin/users",
        json={
            "email": "weak.user@kazoiltrans.kz",
            "full_name": "Слабый Пароль",
            "password": "aaa",
            "role": "EDITOR",
        },
    )
    assert response.status_code == 422


def test_user_can_be_updated(admin_client: TestClient, admin_user, db: Session) -> None:
    target = User(
        email="target.user@kazoiltrans.kz",
        full_name="Целевой Пользователь",
        hashed_password="$argon2id$v=19$m=1,t=1,p=1$aaaa$bbbb",
        role=UserRole.EDITOR,
        is_active=True,
    )
    db.add(target)
    db.commit()
    db.refresh(target)

    response = admin_client.patch(
        f"/api/v1/admin/users/{target.id}", json={"full_name": "Новое Имя"}
    )
    assert response.status_code == 200, response.text
    assert response.json()["full_name"] == "Новое Имя"

    role = admin_client.patch(
        f"/api/v1/admin/users/{target.id}", json={"role": "ADMIN"}
    )
    assert role.status_code == 200
    assert role.json()["role"] == "ADMIN"

    deactivated = admin_client.patch(
        f"/api/v1/admin/users/{target.id}", json={"is_active": False}
    )
    assert deactivated.status_code == 200
    assert deactivated.json()["is_active"] is False


def test_user_password_can_be_reset(admin_client: TestClient, client: TestClient, admin_user) -> None:
    response = admin_client.post(
        f"/api/v1/admin/users/{admin_user.id}/reset-password",
        json={"new_password": "Reset3dPass!2026"},
    )
    assert response.status_code == 204, response.text

    login = client.post(
        "/api/v1/auth/login",
        json={"email": admin_user.email, "password": "Reset3dPass!2026"},
    )
    assert login.status_code == 200, login.text


def test_reset_password_rejects_a_weak_password(
    admin_client: TestClient, admin_user
) -> None:
    response = admin_client.post(
        f"/api/v1/admin/users/{admin_user.id}/reset-password", json={"new_password": "weak"}
    )
    assert response.status_code == 422


def test_user_can_be_deleted(admin_client: TestClient, admin_user, db: Session) -> None:
    other = User(
        email="delete.me@kazoiltrans.kz",
        full_name="Удаляемый",
        hashed_password="$argon2id$v=19$m=1,t=1,p=1$aaaa$bbbb",
        role=UserRole.EDITOR,
        is_active=True,
    )
    db.add(other)
    db.commit()
    db.refresh(other)

    response = admin_client.delete(f"/api/v1/admin/users/{other.id}")
    assert response.status_code == 204, response.text
    db.expunge_all()
    assert db.get(User, other.id) is None


def test_admin_cannot_delete_itself(admin_client: TestClient, admin_user) -> None:
    response = admin_client.delete(f"/api/v1/admin/users/{admin_user.id}")
    assert response.status_code == 400
    assert "your own account" in response.json()["detail"]


def test_missing_user_returns_404(admin_client: TestClient) -> None:
    assert admin_client.get("/api/v1/admin/users/999999").status_code == 404
    assert admin_client.patch("/api/v1/admin/users/999999", json={"full_name": "X"}).status_code == 404
    assert admin_client.delete("/api/v1/admin/users/999999").status_code == 404


def test_users_can_be_filtered(admin_client: TestClient, admin_user, editor_user) -> None:
    by_role = admin_client.get("/api/v1/admin/users?role=EDITOR").json()
    assert by_role["total"] == 1
    assert by_role["items"][0]["email"] == editor_user.email

    by_search = admin_client.get("/api/v1/admin/users?search=admin.test").json()
    assert by_search["total"] == 1
    assert by_search["items"][0]["email"] == admin_user.email


def test_users_are_paginated(admin_client: TestClient, admin_user, editor_user) -> None:
    response = admin_client.get("/api/v1/admin/users?page=1&page_size=1")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 2
    assert body["page_size"] == 1
    assert body["pages"] == 2
    assert len(body["items"]) == 1
