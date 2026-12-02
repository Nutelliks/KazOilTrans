"""Authentication endpoints - contract section 3."""

from __future__ import annotations

from fastapi.testclient import TestClient

from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD, EDITOR_EMAIL, EDITOR_PASSWORD


def test_login_success(client: TestClient, admin_user) -> None:
    response = client.post(
        "/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 1800
    assert body["access_token"]
    assert body["refresh_token"]
    assert body["user"]["email"] == ADMIN_EMAIL
    assert body["user"]["role"] == "ADMIN"
    assert body["user"]["is_active"] is True
    assert "id" in body["user"] and "full_name" in body["user"]
    assert "created_at" in body["user"]
    assert "hashed_password" not in body["user"]


def test_login_wrong_password(client: TestClient, admin_user) -> None:
    response = client.post(
        "/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": "WrongPass!2026"}
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}


def test_login_unknown_email(client: TestClient) -> None:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": "nobody@kazoiltrans.kz", "password": ADMIN_PASSWORD},
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}


def test_login_inactive_user_is_rejected(client: TestClient, inactive_user) -> None:
    response = client.post(
        "/api/v1/auth/login",
        json={"email": inactive_user.email, "password": "Inactiv3Test!2026"},
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid email or password"}


def test_login_validation_error(client: TestClient) -> None:
    response = client.post("/api/v1/auth/login", json={"email": "not-an-email"})
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert {"loc", "msg", "type"} <= set(detail[0])


def test_refresh_rotates_tokens(client: TestClient, admin_user) -> None:
    login = client.post(
        "/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    ).json()

    response = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": login["refresh_token"]}
    )
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["access_token"]
    assert body["refresh_token"] != login["refresh_token"]
    assert body["user"]["email"] == ADMIN_EMAIL

    # The consumed refresh token can no longer be used.
    replay = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": login["refresh_token"]}
    )
    assert replay.status_code == 401
    assert replay.json() == {"detail": "Invalid refresh token"}


def test_refresh_with_invalid_token(client: TestClient) -> None:
    response = client.post("/api/v1/auth/refresh", json={"refresh_token": "not-a-jwt"})
    assert response.status_code == 401
    assert response.json() == {"detail": "Invalid refresh token"}


def test_me_returns_the_current_user(admin_client: TestClient, admin_user) -> None:
    response = admin_client.get("/api/v1/auth/me")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["id"] == admin_user.id
    assert body["email"] == ADMIN_EMAIL
    assert body["role"] == "ADMIN"
    assert body["is_active"] is True
    assert "hashed_password" not in body


def test_me_requires_authentication(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_me_rejects_a_forged_token(client: TestClient) -> None:
    response = client.get("/api/v1/auth/me", headers={"Authorization": "Bearer forged.token"})
    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_change_password(admin_client: TestClient, client: TestClient, admin_user) -> None:
    response = admin_client.post(
        "/api/v1/auth/change-password",
        json={
            "current_password": ADMIN_PASSWORD,
            "new_password": "NewAdm1nPass!2026",
        },
    )
    assert response.status_code == 204, response.text
    assert response.content == b""

    # The old password no longer works, the new one does.
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        ).status_code
        == 401
    )
    assert (
        client.post(
            "/api/v1/auth/login",
            json={"email": ADMIN_EMAIL, "password": "NewAdm1nPass!2026"},
        ).status_code
        == 200
    )


def test_change_password_with_wrong_current_password(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/api/v1/auth/change-password",
        json={"current_password": "TotallyWrong!1", "new_password": "NewAdm1nPass!2026"},
    )
    assert response.status_code == 400
    assert response.json() == {"detail": "Current password is incorrect"}


def test_change_password_rejects_a_short_password(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/api/v1/auth/change-password",
        json={"current_password": ADMIN_PASSWORD, "new_password": "short"},
    )
    assert response.status_code == 422


def test_logout_revokes_the_refresh_token(client: TestClient, admin_user) -> None:
    login = client.post(
        "/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    ).json()
    headers = {"Authorization": f"Bearer {login['access_token']}"}

    response = client.post("/api/v1/auth/logout", headers=headers)
    assert response.status_code == 204, response.text

    refreshed = client.post(
        "/api/v1/auth/refresh", json={"refresh_token": login["refresh_token"]}
    )
    assert refreshed.status_code == 401


def test_logout_requires_authentication(client: TestClient) -> None:
    response = client.post("/api/v1/auth/logout")
    assert response.status_code == 401


def test_editor_can_use_the_admin_endpoints(editor_client: TestClient) -> None:
    response = editor_client.get("/api/v1/auth/me")
    assert response.status_code == 200
    assert response.json()["role"] == "EDITOR"
    assert response.json()["email"] == EDITOR_EMAIL


def test_editor_password_login(editor_client: TestClient) -> None:
    assert editor_client.get("/api/v1/auth/me").status_code == 200
