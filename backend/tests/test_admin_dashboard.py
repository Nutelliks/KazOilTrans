"""Admin dashboard metrics - contract section 6."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.content import NewsArticle, Product, ProductCategory, Service, Station


def test_dashboard_is_all_zero_on_an_empty_database(admin_client: TestClient) -> None:
    response = admin_client.get("/api/v1/admin/dashboard")
    assert response.status_code == 200, response.text
    body = response.json()

    assert body["total_inquiries"] == 0
    assert body["new_inquiries"] == 0
    assert body["in_progress_inquiries"] == 0
    assert body["completed_inquiries"] == 0
    assert body["rejected_inquiries"] == 0
    assert body["total_messages"] == 0
    assert body["unread_messages"] == 0
    assert body["total_stations"] == 0
    assert body["total_products"] == 0
    assert body["total_services"] == 0
    assert body["total_news"] == 0
    assert body["inquiries_by_type"] == {"WHOLESALE": 0, "LOGISTICS": 0, "GENERAL": 0}
    assert body["inquiries_by_status"] == {
        "NEW": 0,
        "IN_PROGRESS": 0,
        "COMPLETED": 0,
        "REJECTED": 0,
    }
    assert body["recent_inquiries"] == []
    assert body["recent_messages"] == []
    assert len(body["monthly_trend"]) == 6
    assert all(entry["total"] == 0 for entry in body["monthly_trend"])


def test_dashboard_counts_match_the_real_rows(
    admin_client: TestClient, client: TestClient, db: Session, seeded_content
) -> None:
    # Content counters.
    db.add_all(
        [
            ProductCategory(name="Масла", slug="oil", code="OIL"),
            Station(name="АЗС Астана — Южный", city="Астана", region="Астана"),
        ]
    )
    db.commit()

    # Three inquiries with different types and statuses.
    wholesale = client.post(
        "/api/v1/requests",
        json={
            "type": "WHOLESALE",
            "contact_name": "Иван",
            "phone": "+77000000001",
            "email": "w@example.com",
            "product_type": "ДТ-2",
            "quantity": 3,
        },
    ).json()
    logistics = client.post(
        "/api/v1/requests",
        json={
            "type": "LOGISTICS",
            "contact_name": "Пётр",
            "phone": "+77000000002",
            "email": "l@example.com",
            "cargo_description": "Груз",
            "pickup_location": "Актобе",
            "destination": "Астана",
        },
    ).json()
    general = client.post(
        "/api/v1/requests",
        json={
            "type": "GENERAL",
            "contact_name": "Анна",
            "phone": "+77000000003",
            "email": "g@example.com",
            "message": "Вопрос",
        },
    ).json()

    admin_client.patch(
        f"/api/v1/admin/requests/{wholesale['id']}/status", json={"status": "IN_PROGRESS"}
    )
    admin_client.patch(
        f"/api/v1/admin/requests/{logistics['id']}/status", json={"status": "COMPLETED"}
    )
    admin_client.patch(
        f"/api/v1/admin/requests/{general['id']}/status", json={"status": "REJECTED"}
    )

    # Two messages, one of them read.
    first = client.post(
        "/api/v1/contact",
        json={"name": "Мария", "email": "m1@example.com", "message": "Сообщение"},
    ).json()
    client.post(
        "/api/v1/contact",
        json={"name": "Иван", "email": "m2@example.com", "message": "Сообщение"},
    )
    admin_client.patch(f"/api/v1/admin/messages/{first['id']}", json={"is_read": True})

    body = admin_client.get("/api/v1/admin/dashboard").json()

    assert body["total_inquiries"] == 3
    assert body["new_inquiries"] == 0
    assert body["in_progress_inquiries"] == 1
    assert body["completed_inquiries"] == 1
    assert body["rejected_inquiries"] == 1
    assert body["inquiries_by_type"] == {"WHOLESALE": 1, "LOGISTICS": 1, "GENERAL": 1}
    assert body["inquiries_by_status"] == {
        "NEW": 0,
        "IN_PROGRESS": 1,
        "COMPLETED": 1,
        "REJECTED": 1,
    }
    assert body["total_messages"] == 2
    assert body["unread_messages"] == 1

    assert body["total_services"] == db.query(Service).count()
    assert body["total_products"] == db.query(Product).count()
    assert body["total_stations"] == db.query(Station).count()
    assert body["total_news"] == db.query(NewsArticle).count()

    assert len(body["recent_inquiries"]) == 3
    assert len(body["recent_messages"]) == 2
    for entry in body["recent_inquiries"]:
        for field in ("id", "type", "contact_name", "company_name", "status", "created_at"):
            assert field in entry, f"missing field {field}"
    for entry in body["recent_messages"]:
        for field in ("id", "name", "subject", "is_read", "created_at"):
            assert field in entry, f"missing field {field}"


def test_dashboard_monthly_trend_counts_current_inquiries(
    admin_client: TestClient, client: TestClient
) -> None:
    client.post(
        "/api/v1/requests",
        json={
            "type": "GENERAL",
            "contact_name": "Анна",
            "phone": "+77000000003",
            "email": "g@example.com",
            "message": "Вопрос",
        },
    )

    body = admin_client.get("/api/v1/admin/dashboard").json()
    trend = body["monthly_trend"]
    assert len(trend) == 6
    assert sum(entry["total"] for entry in trend) == 1
    assert sum(entry["general"] for entry in trend) == 1
    for entry in trend:
        for field in ("month", "total", "wholesale", "logistics", "general"):
            assert field in entry, f"missing field {field}"


def test_dashboard_requires_authentication(client: TestClient) -> None:
    assert client.get("/api/v1/admin/dashboard").status_code == 401


def test_editor_can_read_the_dashboard(editor_client: TestClient) -> None:
    assert editor_client.get("/api/v1/admin/dashboard").status_code == 200
