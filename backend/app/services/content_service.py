"""CRUD services for the public content entities."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.content import NewsArticle, Product, ProductCategory, Service, Station
from app.repositories.content import (
    NewsRepository,
    ProductCategoryRepository,
    ProductRepository,
    ServiceRepository,
    StationRepository,
)
from app.utils.slugify import unique_slug


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _not_found(entity: str) -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"{entity} not found")


# --------------------------------------------------------------------------- #
# Services
# --------------------------------------------------------------------------- #
def list_services(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: Optional[str] = None,
    is_published: Optional[bool] = None,
    public: bool = False,
) -> Tuple[List[Service], int]:
    repository = ServiceRepository(db)
    effective = True if public else is_published
    items = repository.list_services(
        is_published=effective, search=search, offset=(page - 1) * page_size, limit=page_size
    )
    total = repository.count_services(is_published=effective, search=search)
    return items, total


def get_service(db: Session, service_id: int, *, public: bool = False) -> Service:
    service = ServiceRepository(db).get(service_id)
    if service is None or (public and not service.is_published):
        raise _not_found("Service")
    return service


def create_service(db: Session, values: Dict[str, Any]) -> Service:
    repository = ServiceRepository(db)
    slug = values.get("slug") or values["title"]
    slug = unique_slug(slug, lambda candidate: repository.slug_exists(candidate))
    payload = dict(values)
    payload["slug"] = slug
    return repository.create(payload)


def update_service(db: Session, service: Service, values: Dict[str, Any]) -> Service:
    repository = ServiceRepository(db)
    payload = dict(values)
    if payload.get("slug"):
        slug = unique_slug(
            payload["slug"],
            lambda candidate: repository.slug_exists(candidate, exclude_id=service.id),
        )
        payload["slug"] = slug
    elif payload.get("title") and not service.slug:
        payload["slug"] = unique_slug(
            payload["title"], lambda candidate: repository.slug_exists(candidate, exclude_id=service.id)
        )
    return repository.update(service, payload)


# --------------------------------------------------------------------------- #
# Product categories
# --------------------------------------------------------------------------- #
def list_categories(db: Session, *, search: Optional[str] = None) -> List[ProductCategory]:
    return ProductCategoryRepository(db).list_categories(search=search)


def get_category(db: Session, category_id: int) -> ProductCategory:
    category = ProductCategoryRepository(db).get(category_id)
    if category is None:
        raise _not_found("Product category")
    return category


def create_category(db: Session, values: Dict[str, Any]) -> ProductCategory:
    repository = ProductCategoryRepository(db)
    code = values["code"].strip().upper()
    if repository.code_exists(code):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail=f"Category code '{code}' already exists"
        )
    slug = values.get("slug") or values["name"]
    slug = unique_slug(slug, lambda candidate: repository.slug_exists(candidate))
    payload = dict(values)
    payload["code"] = code
    payload["slug"] = slug
    return repository.create(payload)


def update_category(
    db: Session, category: ProductCategory, values: Dict[str, Any]
) -> ProductCategory:
    repository = ProductCategoryRepository(db)
    payload = dict(values)
    if payload.get("code"):
        code = payload["code"].strip().upper()
        if repository.code_exists(code, exclude_id=category.id):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Category code '{code}' already exists",
            )
        payload["code"] = code
    if payload.get("slug"):
        payload["slug"] = unique_slug(
            payload["slug"],
            lambda candidate: repository.slug_exists(candidate, exclude_id=category.id),
        )
    return repository.update(category, payload)


# --------------------------------------------------------------------------- #
# Products
# --------------------------------------------------------------------------- #
def list_products(
    db: Session,
    *,
    page: int,
    page_size: int,
    category_id: Optional[int] = None,
    category_code: Optional[str] = None,
    search: Optional[str] = None,
    is_published: Optional[bool] = None,
    public: bool = False,
) -> Tuple[List[Product], int]:
    repository = ProductRepository(db)
    effective = True if public else is_published
    items = repository.list_products(
        category_id=category_id,
        category_code=category_code,
        is_published=effective,
        search=search,
        offset=(page - 1) * page_size,
        limit=page_size,
    )
    total = repository.count_products(
        category_id=category_id,
        category_code=category_code,
        is_published=effective,
        search=search,
    )
    return items, total


def get_product(db: Session, product_id: int, *, public: bool = False) -> Product:
    product = ProductRepository(db).get(product_id)
    if product is None or (public and not product.is_published):
        raise _not_found("Product")
    return product


def create_product(db: Session, values: Dict[str, Any]) -> Product:
    repository = ProductRepository(db)
    category = ProductCategoryRepository(db).get(values["category_id"])
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Category not found"
        )
    slug = values.get("slug") or values["name"]
    slug = unique_slug(slug, lambda candidate: repository.slug_exists(candidate))
    payload = dict(values)
    payload["slug"] = slug
    return repository.create(payload)


def update_product(db: Session, product: Product, values: Dict[str, Any]) -> Product:
    repository = ProductRepository(db)
    payload = dict(values)
    if payload.get("category_id") is not None:
        category = ProductCategoryRepository(db).get(payload["category_id"])
        if category is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Category not found"
            )
    if payload.get("slug"):
        payload["slug"] = unique_slug(
            payload["slug"],
            lambda candidate: repository.slug_exists(candidate, exclude_id=product.id),
        )
    return repository.update(product, payload)


# --------------------------------------------------------------------------- #
# Stations
# --------------------------------------------------------------------------- #
def list_stations(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: Optional[str] = None,
    city: Optional[str] = None,
    region: Optional[str] = None,
    is_published: Optional[bool] = None,
    verification_status: Optional[str] = None,
    public: bool = False,
) -> Tuple[List[Station], int]:
    repository = StationRepository(db)
    effective = True if public else is_published
    items = repository.list_stations(
        search=search,
        city=city,
        region=region,
        is_published=effective,
        verification_status=verification_status,
        offset=(page - 1) * page_size,
        limit=page_size,
    )
    total = repository.count_stations(
        search=search,
        city=city,
        region=region,
        is_published=effective,
        verification_status=verification_status,
    )
    return items, total


def get_station(db: Session, station_id: int, *, public: bool = False) -> Station:
    station = StationRepository(db).get(station_id)
    if station is None or (public and not station.is_published):
        raise _not_found("Station")
    return station


def create_station(db: Session, values: Dict[str, Any]) -> Station:
    return StationRepository(db).create(dict(values))


def update_station(db: Session, station: Station, values: Dict[str, Any]) -> Station:
    return StationRepository(db).update(station, dict(values))


# --------------------------------------------------------------------------- #
# News
# --------------------------------------------------------------------------- #
def list_news(
    db: Session,
    *,
    page: int,
    page_size: int,
    search: Optional[str] = None,
    is_published: Optional[bool] = None,
    public: bool = False,
) -> Tuple[List[NewsArticle], int]:
    repository = NewsRepository(db)
    effective = True if public else is_published
    items = repository.list_news(
        is_published=effective, search=search, offset=(page - 1) * page_size, limit=page_size
    )
    total = repository.count_news(is_published=effective, search=search)
    return items, total


def get_news_by_slug(db: Session, slug: str, *, public: bool = False) -> NewsArticle:
    article = NewsRepository(db).get_by_slug(slug)
    if article is None or (public and not article.is_published):
        raise _not_found("News article")
    return article


def get_news(db: Session, news_id: int) -> NewsArticle:
    article = NewsRepository(db).get(news_id)
    if article is None:
        raise _not_found("News article")
    return article


def create_news(db: Session, values: Dict[str, Any]) -> NewsArticle:
    repository = NewsRepository(db)
    slug = values.get("slug") or values["title"]
    slug = unique_slug(slug, lambda candidate: repository.slug_exists(candidate))
    payload = dict(values)
    payload["slug"] = slug
    if payload.get("is_published") and payload.get("published_at") is None:
        payload["published_at"] = _now()
    return repository.create(payload)


def update_news(db: Session, article: NewsArticle, values: Dict[str, Any]) -> NewsArticle:
    repository = NewsRepository(db)
    payload = dict(values)
    if payload.get("slug"):
        payload["slug"] = unique_slug(
            payload["slug"],
            lambda candidate: repository.slug_exists(candidate, exclude_id=article.id),
        )
    if payload.get("is_published") and payload.get("published_at") is None:
        payload["published_at"] = article.published_at or _now()
    return repository.update(article, payload)


__all__ = [
    "list_services",
    "get_service",
    "create_service",
    "update_service",
    "list_categories",
    "get_category",
    "create_category",
    "update_category",
    "list_products",
    "get_product",
    "create_product",
    "update_product",
    "list_stations",
    "get_station",
    "create_station",
    "update_station",
    "list_news",
    "get_news",
    "get_news_by_slug",
    "create_news",
    "update_news",
]
