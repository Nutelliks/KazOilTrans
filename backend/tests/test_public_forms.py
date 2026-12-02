"""Public submission endpoints - contract section 5."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.enums import InquiryStatus, InquiryType
from app.models.inquiry import Inquiry
from app.models.message import ContactMessage

WHOLESALE_PAYLOAD = {
    "type": "WHOLESALE",
    "contact_name": "Иван Иванов",
    "company_name": "ТОО «Партнёр»",
    "phone": "+77000000001",
    "email": "partner@example.com",
    "product_type": "Дизельное топливо ДТ-2",
    "quantity": 10.5,
    "message": "Нужна поставка.",
}

LOGISTICS_PAYLOAD = {
    "type": "LOGISTICS",
    "contact_name": "Пётр Петров",
    "phone": "+77000000002",
    "email": "carrier@example.com",
    "cargo_description": "Стройматериалы",
    "pickup_location": "Актобе",
    "destination": "Астана",
}

GENERAL_PAYLOAD = {
    "type": "GENERAL",
    "contact_name": "Анна Аннова",
    "phone": "+77000000003",
    "email": "anna@example.com",
    "message": "Общий вопрос.",
}


def test_wholesale_request_is_accepted_and_persisted(
    client: TestClient, db: Session
) -> None:
    response = client.post("/api/v1/requests", json=WHOLESALE_PAYLOAD)
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["type"] == "WHOLESALE"
    assert body["status"] == "NEW"
    assert body["message"] == "Заявка принята"
    assert isinstance(body["id"], int)
    assert "created_at" in body

    stored = db.execute(select(Inquiry)).scalars().all()
    assert len(stored) == 1
    inquiry = stored[0]
    assert inquiry.type == InquiryType.WHOLESALE
    assert inquiry.status == InquiryStatus.NEW
    assert inquiry.contact_name == "Иван Иванов"
    assert inquiry.company_name == "ТОО «Партнёр»"
    assert inquiry.phone == "+77000000001"
    assert inquiry.email == "partner@example.com"
    assert inquiry.product_type == "Дизельное топливо ДТ-2"
    assert inquiry.quantity == 10.5
    assert inquiry.notes is None


def test_logistics_request_is_accepted_and_persisted(
    client: TestClient, db: Session
) -> None:
    response = client.post("/api/v1/requests", json=LOGISTICS_PAYLOAD)
    assert response.status_code == 201, response.text
    assert response.json()["type"] == "LOGISTICS"

    inquiry = db.execute(select(Inquiry)).scalars().one()
    assert inquiry.cargo_description == "Стройматериалы"
    assert inquiry.pickup_location == "Актобе"
    assert inquiry.destination == "Астана"


def test_general_request_is_accepted_and_persisted(
    client: TestClient, db: Session
) -> None:
    response = client.post("/api/v1/requests", json=GENERAL_PAYLOAD)
    assert response.status_code == 201, response.text
    assert response.json()["type"] == "GENERAL"

    inquiry = db.execute(select(Inquiry)).scalars().one()
    assert inquiry.type == InquiryType.GENERAL
    assert inquiry.message == "Общий вопрос."


def test_wholesale_without_quantity_is_rejected(client: TestClient, db: Session) -> None:
    payload = dict(WHOLESALE_PAYLOAD)
    payload.pop("quantity")
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422, response.text
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert any("quantity" in item["msg"] for item in detail)
    assert db.execute(select(Inquiry)).scalars().all() == []


def test_wholesale_without_product_type_is_rejected(client: TestClient) -> None:
    payload = dict(WHOLESALE_PAYLOAD)
    payload.pop("product_type")
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert any("product_type" in item["msg"] for item in detail)


def test_logistics_without_cargo_fields_is_rejected(client: TestClient) -> None:
    payload = dict(LOGISTICS_PAYLOAD)
    payload.pop("cargo_description")
    payload.pop("destination")
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert any("cargo_description" in item["msg"] for item in detail)
    assert any("destination" in item["msg"] for item in detail)


def test_request_without_type_is_rejected(client: TestClient) -> None:
    payload = dict(GENERAL_PAYLOAD)
    payload.pop("type")
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422


def test_request_with_invalid_email_is_rejected(client: TestClient) -> None:
    payload = dict(GENERAL_PAYLOAD)
    payload["email"] = "not-an-email"
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422


def test_request_with_too_short_phone_is_rejected(client: TestClient) -> None:
    payload = dict(GENERAL_PAYLOAD)
    payload["phone"] = "123"
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422


def test_request_with_too_short_contact_name_is_rejected(client: TestClient) -> None:
    payload = dict(GENERAL_PAYLOAD)
    payload["contact_name"] = "A"
    response = client.post("/api/v1/requests", json=payload)
    assert response.status_code == 422


def test_contact_message_is_accepted_and_persisted(
    client: TestClient, db: Session
) -> None:
    response = client.post(
        "/api/v1/contact",
        json={
            "name": "Мария Мариева",
            "email": "maria@example.com",
            "phone": "+77000000004",
            "subject": "Вопрос об услугах",
            "message": "Хочу узнать условия сотрудничества.",
        },
    )
    assert response.status_code == 201, response.text
    body = response.json()
    assert body["message"] == "Сообщение отправлено"
    assert isinstance(body["id"], int)
    assert "created_at" in body

    message = db.execute(select(ContactMessage)).scalars().one()
    assert message.name == "Мария Мариева"
    assert message.email == "maria@example.com"
    assert message.phone == "+77000000004"
    assert message.subject == "Вопрос об услугах"
    assert message.is_read is False


def test_contact_message_requires_a_body(client: TestClient) -> None:
    response = client.post("/api/v1/contact", json={"name": "Мария", "email": "m@example.com"})
    assert response.status_code == 422


def test_contact_message_rejects_a_short_message(client: TestClient) -> None:
    response = client.post(
        "/api/v1/contact",
        json={"name": "Мария", "email": "m@example.com", "message": "hi"},
    )
    assert response.status_code == 422


def test_contact_message_rejects_an_invalid_email(client: TestClient) -> None:
    response = client.post(
        "/api/v1/contact",
        json={"name": "Мария", "email": "broken", "message": "A valid message body."},
    )
    assert response.status_code == 422
