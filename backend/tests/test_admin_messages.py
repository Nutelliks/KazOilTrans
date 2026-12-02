"""Admin contact message management - contract section 6."""

from __future__ import annotations

from fastapi.testclient import TestClient


def _send_message(
    client: TestClient,
    *,
    name: str = "Мария Мариева",
    email: str = "maria@example.com",
    subject: str = "Вопрос об услугах",
    message: str = "Хочу узнать условия сотрудничества.",
) -> dict:
    response = client.post(
        "/api/v1/contact",
        json={"name": name, "email": email, "subject": subject, "message": message},
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_messages_are_listed(admin_client: TestClient, client: TestClient) -> None:
    _send_message(client)
    response = admin_client.get("/api/v1/admin/messages")
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == {"items", "total", "page", "page_size", "pages"}
    assert body["total"] == 1
    item = body["items"][0]
    for field in (
        "id",
        "name",
        "email",
        "phone",
        "subject",
        "message",
        "is_read",
        "created_at",
    ):
        assert field in item, f"missing field {field}"
    assert item["is_read"] is False


def test_message_can_be_marked_as_read_and_unread(
    admin_client: TestClient, client: TestClient
) -> None:
    created = _send_message(client)

    marked = admin_client.patch(
        f"/api/v1/admin/messages/{created['id']}", json={"is_read": True}
    )
    assert marked.status_code == 200, marked.text
    assert marked.json()["is_read"] is True

    unmarked = admin_client.patch(
        f"/api/v1/admin/messages/{created['id']}", json={"is_read": False}
    )
    assert unmarked.status_code == 200, unmarked.text
    assert unmarked.json()["is_read"] is False


def test_message_can_be_deleted(admin_client: TestClient, client: TestClient) -> None:
    created = _send_message(client)
    response = admin_client.delete(f"/api/v1/admin/messages/{created['id']}")
    assert response.status_code == 204, response.text

    listing = admin_client.get("/api/v1/admin/messages").json()
    assert listing["total"] == 0


def test_messages_can_be_filtered(admin_client: TestClient, client: TestClient) -> None:
    first = _send_message(client, name="Мария", email="maria@example.com")
    _send_message(client, name="Иван", email="ivan@example.com", subject="Сотрудничество")

    unread = admin_client.get("/api/v1/admin/messages?is_read=false").json()
    assert unread["total"] == 2

    admin_client.patch(f"/api/v1/admin/messages/{first['id']}", json={"is_read": True})

    read = admin_client.get("/api/v1/admin/messages?is_read=true").json()
    assert read["total"] == 1
    assert read["items"][0]["id"] == first["id"]

    by_search = admin_client.get("/api/v1/admin/messages?search=ivan@example.com").json()
    assert by_search["total"] == 1


def test_messages_are_paginated(admin_client: TestClient, client: TestClient) -> None:
    for index in range(4):
        _send_message(client, email=f"m{index}@example.com")

    response = admin_client.get("/api/v1/admin/messages?page=2&page_size=3")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 4
    assert body["page"] == 2
    assert body["page_size"] == 3
    assert body["pages"] == 2
    assert len(body["items"]) == 1


def test_missing_message_returns_404(admin_client: TestClient) -> None:
    assert admin_client.get("/api/v1/admin/messages").status_code == 200
    assert (
        admin_client.patch("/api/v1/admin/messages/999999", json={"is_read": True}).status_code
        == 404
    )
    assert admin_client.delete("/api/v1/admin/messages/999999").status_code == 404


def test_editor_can_manage_messages(editor_client: TestClient, client: TestClient) -> None:
    created = _send_message(client)
    response = editor_client.patch(
        f"/api/v1/admin/messages/{created['id']}", json={"is_read": True}
    )
    assert response.status_code == 200, response.text
    assert response.json()["is_read"] is True
