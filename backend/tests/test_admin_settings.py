"""Admin settings endpoints - contract section 6."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_settings_can_be_read(admin_client: TestClient) -> None:
    response = admin_client.get("/api/v1/admin/settings")
    assert response.status_code == 200, response.text
    body = response.json()
    for field in (
        "company_name",
        "legal_name",
        "director",
        "registration_date",
        "main_activity",
        "activities",
        "mission",
        "values",
        "phone",
        "email",
        "address",
        "working_hours",
        "map_latitude",
        "map_longitude",
        "disclaimer",
    ):
        assert field in body, f"missing field {field}"


def test_settings_are_merged_partially(admin_client: TestClient) -> None:
    first = admin_client.patch(
        "/api/v1/admin/settings",
        json={
            "company_name": "ТОО «КАЗОЙЛТРАНС»",
            "legal_name": "ТОО «КАЗОЙЛТРАНС»",
            "mission": "Надёжные поставки топлива.",
        },
    )
    assert first.status_code == 200, first.text
    assert first.json()["company_name"] == "ТОО «КАЗОЙЛТРАНС»"

    second = admin_client.patch("/api/v1/admin/settings", json={"phone": "+7 700 000 00 00"})
    assert second.status_code == 200, second.text
    assert second.json()["phone"] == "+7 700 000 00 00"
    # The previous values are still there - PATCH merges.
    assert second.json()["company_name"] == "ТОО «КАЗОЙЛТРАНС»"
    assert second.json()["mission"] == "Надёжные поставки топлива."


def test_settings_lists_can_be_replaced(admin_client: TestClient) -> None:
    response = admin_client.patch(
        "/api/v1/admin/settings",
        json={
            "activities": ["Розничная продажа моторного топлива"],
            "values": ["Надёжность", "Прозрачность"],
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["activities"] == ["Розничная продажа моторного топлива"]
    assert response.json()["values"] == ["Надёжность", "Прозрачность"]


def test_settings_require_authentication(client: TestClient) -> None:
    assert client.get("/api/v1/admin/settings").status_code == 401
    assert client.patch("/api/v1/admin/settings", json={}).status_code == 401


def test_editor_can_manage_settings(editor_client: TestClient) -> None:
    response = editor_client.patch("/api/v1/admin/settings", json={"phone": "+7 700 111 22 33"})
    assert response.status_code == 200, response.text
    assert response.json()["phone"] == "+7 700 111 22 33"


def test_settings_reject_an_invalid_registration_date(admin_client: TestClient) -> None:
    response = admin_client.patch(
        "/api/v1/admin/settings", json={"registration_date": "не дата"}
    )
    assert response.status_code == 422
