"""Pagination and error handling behaviour across the API."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models.content import Service


def test_pagination_envelope_math(admin_client: TestClient, db: Session) -> None:
    for index in range(7):
        db.add(Service(title=f"Услуга {index}", slug=f"service-{index}", sort_order=index))
    db.commit()

    body = admin_client.get("/api/v1/admin/services?page=1&page_size=3").json()
    assert body["total"] == 7
    assert body["page"] == 1
    assert body["page_size"] == 3
    assert body["pages"] == 3
    assert len(body["items"]) == 3

    body = admin_client.get("/api/v1/admin/services?page=3&page_size=3").json()
    assert body["page"] == 3
    assert len(body["items"]) == 1

    body = admin_client.get("/api/v1/admin/services?page=9&page_size=3").json()
    assert body["total"] == 7
    assert body["items"] == []


def test_page_size_is_capped_at_100(client: TestClient) -> None:
    response = client.get("/api/v1/services?page_size=101")
    assert response.status_code == 422


def test_page_must_be_positive(client: TestClient) -> None:
    response = client.get("/api/v1/services?page=0")
    assert response.status_code == 422


def test_unknown_route_returns_404(client: TestClient) -> None:
    response = client.get("/api/v1/definitely-not-a-route")
    assert response.status_code == 404


def test_unknown_admin_route_returns_404(admin_client: TestClient) -> None:
    response = admin_client.get("/api/v1/admin/not-a-collection")
    assert response.status_code == 404


def test_missing_resources_return_404(client: TestClient, admin_client: TestClient) -> None:
    assert client.get("/api/v1/services/424242").status_code == 404
    assert client.get("/api/v1/products/424242").status_code == 404
    assert client.get("/api/v1/stations/424242").status_code == 404
    assert client.get("/api/v1/news/no-such-slug").status_code == 404
    assert admin_client.get("/api/v1/admin/services/424242").status_code == 404
    assert admin_client.get("/api/v1/admin/requests/424242").status_code == 404


def test_unknown_route_under_api_prefix_returns_404(client: TestClient) -> None:
    response = client.get("/api/v2/services")
    assert response.status_code == 404


def test_validation_errors_use_the_documented_shape(client: TestClient) -> None:
    response = client.post("/api/v1/contact", json={"name": "x", "email": "nope"})
    assert response.status_code == 422
    detail = response.json()["detail"]
    assert isinstance(detail, list)
    assert detail
    for item in detail:
        assert set(item) == {"loc", "msg", "type"}
        assert isinstance(item["loc"], list)


def test_unhandled_errors_do_not_leak_a_stack_trace(raw_client: TestClient) -> None:
    """A crash returns a generic 500 without any traceback in the body."""
    from app.api.v1.endpoints import public as public_endpoints

    original = public_endpoints.settings_service.get_site_settings

    def _boom(*args, **kwargs):
        raise RuntimeError("secret internal detail")

    public_endpoints.settings_service.get_site_settings = _boom
    try:
        response = raw_client.get("/api/v1/site-info")
    finally:
        public_endpoints.settings_service.get_site_settings = original

    assert response.status_code == 500
    body = response.text
    assert "secret internal detail" not in body
    assert "Traceback" not in body
    assert response.json() == {"detail": "Internal server error"}


def test_health_endpoint_is_public(client: TestClient) -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_openapi_and_docs_are_reachable(client: TestClient) -> None:
    openapi = client.get("/openapi.json")
    assert openapi.status_code == 200
    assert openapi.json()["info"]["title"] == "KazOilTrans Digital Platform API"
    assert "/api/v1/auth/login" in openapi.json()["paths"]

    docs = client.get("/docs")
    assert docs.status_code == 200
    assert "text/html" in docs.headers["content-type"]
