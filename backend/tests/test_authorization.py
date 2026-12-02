"""Authorization matrix - contract section 7."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient

ADMIN_ONLY_ENDPOINTS = [
    ("get", "/api/v1/admin/users"),
    ("post", "/api/v1/admin/users"),
    ("get", "/api/v1/admin/users/1"),
    ("patch", "/api/v1/admin/users/1"),
    ("delete", "/api/v1/admin/users/1"),
    ("post", "/api/v1/admin/users/1/reset-password"),
]

STAFF_ENDPOINTS = [
    ("get", "/api/v1/admin/dashboard"),
    ("get", "/api/v1/admin/stations"),
    ("get", "/api/v1/admin/products"),
    ("get", "/api/v1/admin/services"),
    ("get", "/api/v1/admin/news"),
    ("get", "/api/v1/admin/product-categories"),
    ("get", "/api/v1/admin/requests"),
    ("get", "/api/v1/admin/messages"),
    ("get", "/api/v1/admin/settings"),
]


@pytest.mark.parametrize("method,path", ADMIN_ONLY_ENDPOINTS)
def test_admin_users_requires_admin(client: TestClient, method: str, path: str) -> None:
    response = getattr(client, method)(path)
    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


@pytest.mark.parametrize("method,path", ADMIN_ONLY_ENDPOINTS)
def test_admin_users_forbids_editor(
    editor_client: TestClient, method: str, path: str
) -> None:
    response = getattr(editor_client, method)(path)
    assert response.status_code == 403, response.text
    assert response.json() == {"detail": "Insufficient permissions"}


@pytest.mark.parametrize("method,path", STAFF_ENDPOINTS)
def test_staff_endpoints_require_authentication(
    client: TestClient, method: str, path: str
) -> None:
    response = getattr(client, method)(path)
    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


@pytest.mark.parametrize("method,path", STAFF_ENDPOINTS)
def test_staff_endpoints_allow_editor(editor_client: TestClient, method: str, path: str) -> None:
    response = getattr(editor_client, method)(path)
    assert response.status_code == 200, response.text


def test_invalid_token_is_rejected(client: TestClient) -> None:
    response = client.get(
        "/api/v1/admin/dashboard", headers={"Authorization": "Bearer not-a-real-token"}
    )
    assert response.status_code == 401
    assert response.json() == {"detail": "Not authenticated"}


def test_refresh_token_cannot_be_used_as_access_token(client: TestClient, admin_user) -> None:
    login = client.post(
        "/api/v1/auth/login",
        json={"email": admin_user.email, "password": "Adm1nTestPass!2026"},
    ).json()
    response = client.get(
        "/api/v1/admin/dashboard",
        headers={"Authorization": f"Bearer {login['refresh_token']}"},
    )
    assert response.status_code == 401


def test_public_endpoints_do_not_require_authentication(client: TestClient) -> None:
    for path in (
        "/api/v1/site-info",
        "/api/v1/services",
        "/api/v1/products",
        "/api/v1/product-categories",
        "/api/v1/stations",
        "/api/v1/news",
    ):
        response = client.get(path)
        assert response.status_code == 200, f"{path} -> {response.text}"


def test_unknown_route_returns_404(client: TestClient) -> None:
    response = client.get("/api/v1/there-is-no-such-endpoint")
    assert response.status_code == 404
