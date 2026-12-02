"""Public read endpoints - contract section 4."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_site_info_returns_the_company_block(client: TestClient) -> None:
    response = client.get("/api/v1/site-info")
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
    # A fresh installation must not invent contact details.
    assert body["phone"] == ""
    assert body["email"] == ""
    assert body["address"] == ""
    assert body["working_hours"] == ""
    assert body["activities"] == []
    assert body["values"] == []


def test_site_info_reflects_the_admin_settings(client: TestClient, admin_client: TestClient) -> None:
    response = admin_client.patch(
        "/api/v1/admin/settings",
        json={
            "company_name": "ТОО «КАЗОЙЛТРАНС»",
            "phone": "+7 700 000 00 00",
            "activities": ["Оптовая торговля топливом"],
            "values": ["Надёжность"],
        },
    )
    assert response.status_code == 200, response.text
    assert response.json()["phone"] == "+7 700 000 00 00"

    public = client.get("/api/v1/site-info").json()
    assert public["company_name"] == "ТОО «КАЗОЙЛТРАНС»"
    assert public["phone"] == "+7 700 000 00 00"
    assert public["activities"] == ["Оптовая торговля топливом"]
    assert public["values"] == ["Надёжность"]


def test_services_list_is_paginated_and_only_published(
    client: TestClient, seeded_content
) -> None:
    response = client.get("/api/v1/services")
    assert response.status_code == 200, response.text
    body = response.json()
    assert set(body) == {"items", "total", "page", "page_size", "pages"}
    assert body["total"] == 1
    assert body["page"] == 1
    assert body["page_size"] == 20
    assert body["pages"] == 1
    assert [item["slug"] for item in body["items"]] == ["wholesale-fuel-trading"]

    item = body["items"][0]
    for field in (
        "id",
        "title",
        "slug",
        "summary",
        "description",
        "image_url",
        "cta_text",
        "cta_url",
        "sort_order",
        "is_published",
        "created_at",
        "updated_at",
    ):
        assert field in item, f"missing field {field}"


def test_service_detail(client: TestClient, seeded_content) -> None:
    service = seeded_content["services"][0]
    response = client.get(f"/api/v1/services/{service.id}")
    assert response.status_code == 200, response.text
    assert response.json()["slug"] == "wholesale-fuel-trading"


def test_unpublished_service_is_not_public(client: TestClient, seeded_content) -> None:
    draft = seeded_content["services"][1]
    assert draft.is_published is False
    response = client.get(f"/api/v1/services/{draft.id}")
    assert response.status_code == 404


def test_missing_service_returns_404(client: TestClient) -> None:
    assert client.get("/api/v1/services/999999").status_code == 404


def test_product_categories_are_a_plain_list(client: TestClient, seeded_content) -> None:
    response = client.get("/api/v1/product-categories")
    assert response.status_code == 200, response.text
    body = response.json()
    assert isinstance(body, list)
    assert len(body) == 2
    for field in ("id", "name", "slug", "code", "description", "sort_order"):
        assert field in body[0], f"missing field {field}"
    assert [item["code"] for item in body] == ["DIESEL", "LPG"]


def test_products_are_filtered_by_category(client: TestClient, seeded_content) -> None:
    response = client.get("/api/v1/products")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 2
    item = body["items"][0]
    for field in (
        "id",
        "name",
        "slug",
        "category_id",
        "category_code",
        "category_name",
        "description",
        "image_url",
        "specs",
        "is_published",
        "created_at",
        "updated_at",
    ):
        assert field in item, f"missing field {field}"
    assert item["category_code"] == "DIESEL"
    assert item["category_name"] == "Дизельное топливо"

    by_code = client.get("/api/v1/products?category_code=LPG").json()
    assert by_code["total"] == 1
    assert by_code["items"][0]["category_code"] == "LPG"

    by_id = client.get(f"/api/v1/products?category_id={seeded_content['lpg'].id}").json()
    assert by_id["total"] == 1


def test_unpublished_product_is_not_public(client: TestClient, seeded_content) -> None:
    draft = seeded_content["products"][2]
    assert client.get(f"/api/v1/products/{draft.id}").status_code == 404


def test_missing_product_returns_404(client: TestClient) -> None:
    assert client.get("/api/v1/products/999999").status_code == 404


def test_stations_are_filtered(client: TestClient, seeded_content) -> None:
    response = client.get("/api/v1/stations")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 2
    item = body["items"][0]
    for field in (
        "id",
        "name",
        "address",
        "city",
        "region",
        "latitude",
        "longitude",
        "description",
        "image_url",
        "verification_status",
        "is_published",
        "created_at",
        "updated_at",
    ):
        assert field in item, f"missing field {field}"

    by_city = client.get("/api/v1/stations?city=Астана").json()
    assert by_city["total"] == 1
    assert by_city["items"][0]["city"] == "Астана"

    by_region = client.get("/api/v1/stations?region=Актобе").json()
    assert by_region["total"] == 1

    by_verification = client.get("/api/v1/stations?verification_status=VERIFIED").json()
    assert by_verification["total"] == 1
    assert by_verification["items"][0]["verification_status"] == "VERIFIED"

    by_search = client.get("/api/v1/stations?search=Северный").json()
    assert by_search["total"] == 1


def test_missing_station_returns_404(client: TestClient) -> None:
    assert client.get("/api/v1/stations/999999").status_code == 404


def test_news_list_and_detail_by_slug(client: TestClient, seeded_content) -> None:
    response = client.get("/api/v1/news")
    assert response.status_code == 200, response.text
    body = response.json()
    assert body["total"] == 1
    item = body["items"][0]
    for field in (
        "id",
        "title",
        "slug",
        "summary",
        "content",
        "image_url",
        "is_published",
        "published_at",
        "created_at",
        "updated_at",
    ):
        assert field in item, f"missing field {field}"

    detail = client.get("/api/v1/news/zapushcheny-razdely-optovyh-postavok")
    assert detail.status_code == 200, detail.text
    assert detail.json()["slug"] == "zapushcheny-razdely-optovyh-postavok"


def test_unpublished_news_is_not_public(client: TestClient) -> None:
    assert client.get("/api/v1/news/draft-news").status_code == 404


def test_missing_news_slug_returns_404(client: TestClient) -> None:
    assert client.get("/api/v1/news/no-such-article").status_code == 404


def test_search_filters_the_public_lists(client: TestClient, seeded_content) -> None:
    assert client.get("/api/v1/services?search=оптовая").json()["total"] == 1
    assert client.get("/api/v1/services?search=несуществующее").json()["total"] == 0
    assert client.get("/api/v1/products?search=ДТ-2").json()["total"] == 1
    assert client.get("/api/v1/news?search=разделы").json()["total"] == 1


def test_public_lists_hide_unpublished_content_even_when_asked(
    client: TestClient, seeded_content
) -> None:
    response = client.get("/api/v1/services?is_published=false")
    assert response.status_code == 200
    # Public access is restricted to published content.
    assert response.json()["total"] == 1
