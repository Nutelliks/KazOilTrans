"""Admin CRUD for the content collections - contract section 6."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_service_crud(admin_client: TestClient) -> None:
    created = admin_client.post(
        "/api/v1/admin/services",
        json={
            "title": "Розничная продажа топлива",
            "summary": "Продажа моторного топлива.",
            "description": "Описание услуги.",
            "sort_order": 1,
            "is_published": True,
        },
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["title"] == "Розничная продажа топлива"
    assert body["slug"]
    assert body["is_published"] is True
    service_id = body["id"]

    fetched = admin_client.get(f"/api/v1/admin/services/{service_id}")
    assert fetched.status_code == 200
    assert fetched.json()["id"] == service_id

    patched = admin_client.patch(
        f"/api/v1/admin/services/{service_id}", json={"title": "Оптовая торговля топливом"}
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["title"] == "Оптовая торговля топливом"

    deleted = admin_client.delete(f"/api/v1/admin/services/{service_id}")
    assert deleted.status_code == 204, deleted.text
    assert admin_client.get(f"/api/v1/admin/services/{service_id}").status_code == 404


def test_service_publish_toggle(admin_client: TestClient, client: TestClient) -> None:
    created = admin_client.post(
        "/api/v1/admin/services", json={"title": "Услуга с публикацией"}
    ).json()
    assert created["is_published"] is True
    assert client.get(f"/api/v1/services/{created['id']}").status_code == 200

    unpublished = admin_client.patch(
        f"/api/v1/admin/services/{created['id']}", json={"is_published": False}
    )
    assert unpublished.status_code == 200, unpublished.text
    assert unpublished.json()["is_published"] is False
    assert client.get(f"/api/v1/services/{created['id']}").status_code == 404

    republished = admin_client.patch(
        f"/api/v1/admin/services/{created['id']}", json={"is_published": True}
    )
    assert republished.json()["is_published"] is True
    assert client.get(f"/api/v1/services/{created['id']}").status_code == 200


def test_product_category_crud(admin_client: TestClient, client: TestClient) -> None:
    created = admin_client.post(
        "/api/v1/admin/product-categories",
        json={"name": "Масла и смазки", "code": "oil", "sort_order": 6},
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["code"] == "OIL"
    assert body["slug"]
    category_id = body["id"]

    assert client.get("/api/v1/product-categories").json()[0]["code"] == "OIL"

    patched = admin_client.patch(
        f"/api/v1/admin/product-categories/{category_id}", json={"name": "Моторные масла"}
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["name"] == "Моторные масла"

    duplicate = admin_client.post(
        "/api/v1/admin/product-categories", json={"name": "Дубликат", "code": "OIL"}
    )
    assert duplicate.status_code == 409

    assert (
        admin_client.delete(f"/api/v1/admin/product-categories/{category_id}").status_code
        == 204
    )
    assert (
        admin_client.get(f"/api/v1/admin/product-categories/{category_id}").status_code == 404
    )


def test_product_crud(admin_client: TestClient, client: TestClient) -> None:
    category = admin_client.post(
        "/api/v1/admin/product-categories", json={"name": "Дизель", "code": "DIESEL"}
    ).json()

    created = admin_client.post(
        "/api/v1/admin/products",
        json={
            "name": "Дизельное топливо ДТ-2",
            "category_id": category["id"],
            "specs": {"ГОСТ": "ГОСТ 325-2012"},
            "is_published": True,
        },
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["name"] == "Дизельное топливо ДТ-2"
    assert body["category_id"] == category["id"]
    assert body["specs"] == {"ГОСТ": "ГОСТ 325-2012"}
    assert body["is_published"] is True
    product_id = body["id"]

    patched = admin_client.patch(
        f"/api/v1/admin/products/{product_id}", json={"name": "Дизельное топливо ДТ-3"}
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["name"] == "Дизельное топливо ДТ-3"

    unpublished = admin_client.patch(
        f"/api/v1/admin/products/{product_id}", json={"is_published": False}
    )
    assert unpublished.json()["is_published"] is False
    assert client.get(f"/api/v1/products/{product_id}").status_code == 404

    assert admin_client.delete(f"/api/v1/admin/products/{product_id}").status_code == 204
    assert admin_client.get(f"/api/v1/admin/products/{product_id}").status_code == 404


def test_product_with_unknown_category_is_rejected(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/api/v1/admin/products", json={"name": "Ошибка", "category_id": 999999}
    )
    assert response.status_code == 422


def test_station_crud(admin_client: TestClient, client: TestClient) -> None:
    created = admin_client.post(
        "/api/v1/admin/stations",
        json={
            "name": "АЗС Актобе — Западный",
            "address": "ул. Абыла хана Жанабаты, 32",
            "city": "Актобе",
            "region": "Актобе",
            "latitude": 50.2839,
            "longitude": 57.1670,
            "verification_status": "PENDING",
            "is_published": True,
        },
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["verification_status"] == "PENDING"
    assert body["is_published"] is True
    assert body["city"] == "Актобе"
    station_id = body["id"]

    patched = admin_client.patch(
        f"/api/v1/admin/stations/{station_id}",
        json={"verification_status": "VERIFIED", "is_published": False},
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["verification_status"] == "VERIFIED"
    assert patched.json()["is_published"] is False

    assert client.get(f"/api/v1/stations/{station_id}").status_code == 404
    assert admin_client.delete(f"/api/v1/admin/stations/{station_id}").status_code == 204
    assert admin_client.get(f"/api/v1/admin/stations/{station_id}").status_code == 404


def test_news_crud_and_slug_lookup(admin_client: TestClient, client: TestClient) -> None:
    created = admin_client.post(
        "/api/v1/admin/news",
        json={
            "title": "Открыта форма заявок на перевозку грузов",
            "summary": "Краткое описание новости.",
            "content": "Текст новости.",
            "is_published": True,
        },
    )
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["slug"] == "otkryta-forma-zayavok-na-perevozku-gruzov"
    assert body["is_published"] is True
    assert body["published_at"] is not None
    news_id = body["id"]

    assert client.get(f"/api/v1/news/{body['slug']}").status_code == 200

    patched = admin_client.patch(
        f"/api/v1/admin/news/{news_id}", json={"title": "Новое название новости"}
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["title"] == "Новое название новости"
    # The slug stays stable unless it is changed explicitly.
    assert patched.json()["slug"] == "otkryta-forma-zayavok-na-perevozku-gruzov"

    renamed = admin_client.patch(
        f"/api/v1/admin/news/{news_id}", json={"slug": "novoe-nazvanie-novosti"}
    )
    assert renamed.status_code == 200, renamed.text
    assert renamed.json()["slug"] == "novoe-nazvanie-novosti"

    unpublished = admin_client.patch(
        f"/api/v1/admin/news/{news_id}", json={"is_published": False}
    )
    assert unpublished.json()["is_published"] is False
    assert client.get(f"/api/v1/news/{renamed.json()['slug']}").status_code == 404

    assert admin_client.delete(f"/api/v1/admin/news/{news_id}").status_code == 204


def test_admin_lists_use_the_pagination_envelope(
    admin_client: TestClient, seeded_content
) -> None:
    for path in (
        "/api/v1/admin/services",
        "/api/v1/admin/products",
        "/api/v1/admin/stations",
        "/api/v1/admin/news",
        "/api/v1/admin/product-categories",
    ):
        response = admin_client.get(path)
        assert response.status_code == 200, f"{path} -> {response.text}"
        body = response.json()
        assert set(body) == {"items", "total", "page", "page_size", "pages"}


def test_admin_lists_include_unpublished_content(
    admin_client: TestClient, seeded_content
) -> None:
    services = admin_client.get("/api/v1/admin/services").json()
    assert services["total"] == 2
    assert {item["is_published"] for item in services["items"]} == {True, False}

    published_only = admin_client.get("/api/v1/admin/services?is_published=true").json()
    assert published_only["total"] == 1
    assert published_only["items"][0]["is_published"] is True


def test_admin_filters_by_publication_state(admin_client: TestClient, seeded_content) -> None:
    stations = admin_client.get("/api/v1/admin/stations?verification_status=PENDING").json()
    assert stations["total"] == 1
    assert stations["items"][0]["verification_status"] == "PENDING"


def test_editor_can_manage_content(editor_client: TestClient) -> None:
    created = editor_client.post(
        "/api/v1/admin/stations", json={"name": "АЗС Алматы"}
    )
    assert created.status_code == 201, created.text
    station_id = created.json()["id"]
    assert editor_client.delete(f"/api/v1/admin/stations/{station_id}").status_code == 204


def test_missing_content_returns_404(admin_client: TestClient) -> None:
    assert admin_client.get("/api/v1/admin/services/999999").status_code == 404
    assert admin_client.get("/api/v1/admin/products/999999").status_code == 404
    assert admin_client.get("/api/v1/admin/stations/999999").status_code == 404
    assert admin_client.get("/api/v1/admin/news/999999").status_code == 404
    assert admin_client.get("/api/v1/admin/product-categories/999999").status_code == 404


def test_duplicate_slug_is_made_unique(admin_client: TestClient) -> None:
    first = admin_client.post("/api/v1/admin/services", json={"title": "Одинаковая услуга"})
    second = admin_client.post("/api/v1/admin/services", json={"title": "Одинаковая услуга"})
    assert first.status_code == 201, first.text
    assert second.status_code == 201, second.text
    assert first.json()["slug"] != second.json()["slug"]
