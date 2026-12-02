"""Admin inquiry management - contract section 6."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.enums import InquiryStatus, InquiryType
from app.models.inquiry import Inquiry, InquiryHistory


def _create_inquiry(
    client: TestClient,
    *,
    inquiry_type: str = "WHOLESALE",
    contact_name: str = "Иван Иванов",
    company_name: str | None = "ТОО «Партнёр»",
    phone: str = "+77000000001",
    email: str = "partner@example.com",
    product_type: str | None = "Дизельное топливо",
    quantity: float | None = 5.0,
    message: str | None = "Заявка",
) -> dict:
    payload = {
        "type": inquiry_type,
        "contact_name": contact_name,
        "phone": phone,
        "email": email,
    }
    if company_name is not None:
        payload["company_name"] = company_name
    if product_type is not None:
        payload["product_type"] = product_type
    if quantity is not None:
        payload["quantity"] = quantity
    if message is not None:
        payload["message"] = message
    if inquiry_type == "LOGISTICS":
        payload["cargo_description"] = "Груз"
        payload["pickup_location"] = "Актобе"
        payload["destination"] = "Астана"
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def test_status_transition_writes_an_inquiry_history_row(
    admin_client: TestClient, client: TestClient, db: Session
) -> None:
    created = _create_inquiry(client)

    response = admin_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status",
        json={"status": "IN_PROGRESS", "note": "Взяли в работу"},
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "IN_PROGRESS"

    rows = db.execute(
        select(InquiryHistory).where(InquiryHistory.inquiry_id == created["id"])
    ).scalars().all()
    assert len(rows) == 1
    entry = rows[0]
    assert entry.from_status == InquiryStatus.NEW
    assert entry.to_status == InquiryStatus.IN_PROGRESS
    assert entry.note == "Взяли в работу"
    assert entry.changed_by_name is not None
    assert entry.changed_by_id is not None


def test_status_transition_to_the_same_status_is_still_recorded(
    admin_client: TestClient, client: TestClient, db: Session
) -> None:
    created = _create_inquiry(client)
    response = admin_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status", json={"status": "NEW"}
    )
    assert response.status_code == 200, response.text
    rows = db.execute(
        select(InquiryHistory).where(InquiryHistory.inquiry_id == created["id"])
    ).scalars().all()
    assert len(rows) == 1
    assert rows[0].from_status == InquiryStatus.NEW
    assert rows[0].to_status == InquiryStatus.NEW


def test_status_history_endpoint_returns_the_entries(
    admin_client: TestClient, client: TestClient
) -> None:
    created = _create_inquiry(client)
    admin_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status",
        json={"status": "IN_PROGRESS", "note": "Первая"},
    )
    admin_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status",
        json={"status": "COMPLETED", "note": "Вторая"},
    )

    response = admin_client.get(f"/api/v1/admin/requests/{created['id']}/history")
    assert response.status_code == 200, response.text
    body = response.json()
    assert isinstance(body, list)
    assert len(body) == 2
    assert body[0]["from_status"] == "NEW"
    assert body[0]["to_status"] == "IN_PROGRESS"
    assert body[1]["to_status"] == "COMPLETED"
    for entry in body:
        for field in (
            "id",
            "from_status",
            "to_status",
            "note",
            "changed_by_id",
            "changed_by_name",
            "created_at",
        ):
            assert field in entry, f"missing field {field}"


def test_request_detail_contains_notes_and_history(
    admin_client: TestClient, client: TestClient
) -> None:
    created = _create_inquiry(client)
    admin_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status",
        json={"status": "IN_PROGRESS", "note": "Первая"},
    )

    response = admin_client.get(f"/api/v1/admin/requests/{created['id']}")
    assert response.status_code == 200, response.text
    body = response.json()
    for field in (
        "id",
        "type",
        "status",
        "contact_name",
        "company_name",
        "phone",
        "email",
        "product_type",
        "quantity",
        "message",
        "cargo_description",
        "pickup_location",
        "destination",
        "extra_info",
        "created_at",
        "updated_at",
        "notes",
        "history",
    ):
        assert field in body, f"missing field {field}"
    assert body["status"] == "IN_PROGRESS"
    assert "Первая" in body["notes"]
    assert len(body["history"]) == 1


def test_internal_note_is_appended_and_logged(
    admin_client: TestClient, client: TestClient, db: Session
) -> None:
    created = _create_inquiry(client)

    first = admin_client.post(
        f"/api/v1/admin/requests/{created['id']}/notes", json={"note": "Позвонить клиенту"}
    )
    assert first.status_code == 200, first.text
    assert "Позвонить клиенту" in first.json()["notes"] if "notes" in first.json() else True

    second = admin_client.post(
        f"/api/v1/admin/requests/{created['id']}/notes", json={"note": "Клиент перезвонит"}
    )
    assert second.status_code == 200, second.text

    detail = admin_client.get(f"/api/v1/admin/requests/{created['id']}").json()
    assert "Позвонить клиенту" in detail["notes"]
    assert "Клиент перезвонит" in detail["notes"]
    # Both notes are kept, the second one is appended below the first.
    assert detail["notes"].index("Позвонить клиенту") < detail["notes"].index(
        "Клиент перезвонит"
    )
    assert len(detail["history"]) == 2


def test_note_endpoint_rejects_an_empty_note(
    admin_client: TestClient, client: TestClient
) -> None:
    created = _create_inquiry(client)
    response = admin_client.post(
        f"/api/v1/admin/requests/{created['id']}/notes", json={"note": ""}
    )
    assert response.status_code == 422


def test_status_update_rejects_an_unknown_status(
    admin_client: TestClient, client: TestClient
) -> None:
    created = _create_inquiry(client)
    response = admin_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status", json={"status": "NOT_A_STATUS"}
    )
    assert response.status_code == 422


def test_missing_request_returns_404(admin_client: TestClient) -> None:
    assert admin_client.get("/api/v1/admin/requests/999999").status_code == 404
    assert (
        admin_client.patch(
            "/api/v1/admin/requests/999999/status", json={"status": "COMPLETED"}
        ).status_code
        == 404
    )


def test_requests_are_listed_with_pagination(
    admin_client: TestClient, client: TestClient
) -> None:
    for index in range(5):
        _create_inquiry(client, contact_name=f"Клиент {index}", email=f"c{index}@example.com")

    response = admin_client.get("/api/v1/admin/requests")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 5
    assert body["page"] == 1
    assert body["page_size"] == 20
    assert body["pages"] == 1
    assert len(body["items"]) == 5

    paged = admin_client.get("/api/v1/admin/requests?page=2&page_size=2").json()
    assert paged["total"] == 5
    assert paged["page"] == 2
    assert paged["page_size"] == 2
    assert paged["pages"] == 3
    assert len(paged["items"]) == 2


def test_requests_can_be_filtered_by_type_and_status(
    admin_client: TestClient, client: TestClient
) -> None:
    wholesale = _create_inquiry(client, inquiry_type="WHOLESALE", email="w@example.com")
    logistics = _create_inquiry(client, inquiry_type="LOGISTICS", email="l@example.com")
    general = _create_inquiry(
        client,
        inquiry_type="GENERAL",
        email="g@example.com",
        product_type=None,
        quantity=None,
        message="Общий вопрос",
    )

    by_type = admin_client.get("/api/v1/admin/requests?type=LOGISTICS").json()
    assert by_type["total"] == 1
    assert by_type["items"][0]["id"] == logistics["id"]

    by_status = admin_client.get("/api/v1/admin/requests?status=NEW").json()
    assert by_status["total"] == 3

    by_search = admin_client.get("/api/v1/admin/requests?search=g@example.com").json()
    assert by_search["total"] == 1
    assert by_search["items"][0]["id"] == general["id"]

    admin_client.patch(
        f"/api/v1/admin/requests/{wholesale['id']}/status", json={"status": "COMPLETED"}
    )
    completed = admin_client.get("/api/v1/admin/requests?status=COMPLETED").json()
    assert completed["total"] == 1
    assert completed["items"][0]["id"] == wholesale["id"]


def test_requests_can_be_filtered_by_date(
    admin_client: TestClient, client: TestClient, db: Session
) -> None:
    created = _create_inquiry(client)
    inquiry = db.get(Inquiry, created["id"])
    inquiry.created_at = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=10)
    db.commit()

    recent = admin_client.get(
        "/api/v1/admin/requests",
        params={"date_from": (datetime.now(timezone.utc) - timedelta(days=1)).isoformat()},
    ).json()
    assert recent["total"] == 0

    older = admin_client.get(
        "/api/v1/admin/requests",
        params={"date_from": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()},
    ).json()
    assert older["total"] == 1

    future = admin_client.get(
        "/api/v1/admin/requests",
        params={"date_to": (datetime.now(timezone.utc) - timedelta(days=30)).isoformat()},
    ).json()
    assert future["total"] == 0


def test_editor_can_manage_requests(editor_client: TestClient, client: TestClient) -> None:
    created = _create_inquiry(client)
    response = editor_client.patch(
        f"/api/v1/admin/requests/{created['id']}/status", json={"status": "IN_PROGRESS"}
    )
    assert response.status_code == 200, response.text
    assert response.json()["status"] == "IN_PROGRESS"


def test_inquiry_type_is_stored_as_an_enum(client: TestClient, db: Session) -> None:
    _create_inquiry(client, inquiry_type="GENERAL", product_type=None, quantity=None)
    inquiry = db.execute(select(Inquiry)).scalars().one()
    assert inquiry.type == InquiryType.GENERAL
