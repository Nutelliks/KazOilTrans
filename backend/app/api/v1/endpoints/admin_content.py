"""Admin CRUD endpoints for content collections - contract section 6."""

from __future__ import annotations

from typing import Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.deps import PaginationParams, pagination_params, require_staff
from app.db.session import get_db
from app.models.enums import VerificationStatus
from app.schemas.common import Page, build_page
from app.schemas.content import (
    AdminNewsArticleOut,
    AdminProductCategoryOut,
    AdminProductOut,
    AdminServiceOut,
    AdminStationOut,
    NewsArticleCreate,
    NewsArticleUpdate,
    ProductCategoryCreate,
    ProductCategoryUpdate,
    ProductCreate,
    ProductUpdate,
    ServiceCreate,
    ServiceUpdate,
    StationCreate,
    StationUpdate,
)
from app.services import content_service

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_staff)])


# --------------------------------------------------------------------------- #
# Services
# --------------------------------------------------------------------------- #
@router.get("/services", response_model=Page[AdminServiceOut])
def admin_list_services(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    is_published: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[AdminServiceOut]:
    items, total = content_service.list_services(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        is_published=is_published,
    )
    return build_page(
        [AdminServiceOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.post("/services", response_model=AdminServiceOut, status_code=status.HTTP_201_CREATED)
def admin_create_service(
    payload: ServiceCreate, db: Session = Depends(get_db)
) -> AdminServiceOut:
    service = content_service.create_service(db, payload.model_dump(exclude_unset=False))
    return AdminServiceOut.model_validate(service)


@router.get("/services/{service_id}", response_model=AdminServiceOut)
def admin_get_service(service_id: int, db: Session = Depends(get_db)) -> AdminServiceOut:
    service = content_service.get_service(db, service_id)
    return AdminServiceOut.model_validate(service)


@router.patch("/services/{service_id}", response_model=AdminServiceOut)
def admin_update_service(
    service_id: int, payload: ServiceUpdate, db: Session = Depends(get_db)
) -> AdminServiceOut:
    service = content_service.get_service(db, service_id)
    updated = content_service.update_service(
        db, service, payload.model_dump(exclude_unset=True)
    )
    return AdminServiceOut.model_validate(updated)


@router.delete("/services/{service_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_service(service_id: int, db: Session = Depends(get_db)) -> Response:
    service = content_service.get_service(db, service_id)
    db.delete(service)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Product categories
# --------------------------------------------------------------------------- #
@router.get("/product-categories", response_model=Page[AdminProductCategoryOut])
def admin_list_product_categories(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
) -> Page[AdminProductCategoryOut]:
    categories = content_service.list_categories(db, search=search)
    total = len(categories)
    start = (params.page - 1) * params.page_size
    window = categories[start : start + params.page_size]
    return build_page(
        [AdminProductCategoryOut.model_validate(item) for item in window],
        total,
        params.page,
        params.page_size,
    )


@router.post(
    "/product-categories",
    response_model=AdminProductCategoryOut,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_product_category(
    payload: ProductCategoryCreate, db: Session = Depends(get_db)
) -> AdminProductCategoryOut:
    category = content_service.create_category(db, payload.model_dump())
    return AdminProductCategoryOut.model_validate(category)


@router.get("/product-categories/{category_id}", response_model=AdminProductCategoryOut)
def admin_get_product_category(category_id: int, db: Session = Depends(get_db)) -> AdminProductCategoryOut:
    category = content_service.get_category(db, category_id)
    return AdminProductCategoryOut.model_validate(category)


@router.patch("/product-categories/{category_id}", response_model=AdminProductCategoryOut)
def admin_update_product_category(
    category_id: int, payload: ProductCategoryUpdate, db: Session = Depends(get_db)
) -> AdminProductCategoryOut:
    category = content_service.get_category(db, category_id)
    updated = content_service.update_category(
        db, category, payload.model_dump(exclude_unset=True)
    )
    return AdminProductCategoryOut.model_validate(updated)


@router.delete("/product-categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product_category(category_id: int, db: Session = Depends(get_db)) -> Response:
    category = content_service.get_category(db, category_id)
    db.delete(category)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Products
# --------------------------------------------------------------------------- #
@router.get("/products", response_model=Page[AdminProductOut])
def admin_list_products(
    params: PaginationParams = Depends(pagination_params),
    category_id: Optional[int] = Query(default=None),
    category_code: Optional[str] = Query(default=None, max_length=50),
    search: Optional[str] = Query(default=None, max_length=200),
    is_published: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[AdminProductOut]:
    items, total = content_service.list_products(
        db,
        page=params.page,
        page_size=params.page_size,
        category_id=category_id,
        category_code=category_code,
        search=search,
        is_published=is_published,
    )
    return build_page(
        [AdminProductOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.post("/products", response_model=AdminProductOut, status_code=status.HTTP_201_CREATED)
def admin_create_product(payload: ProductCreate, db: Session = Depends(get_db)) -> AdminProductOut:
    product = content_service.create_product(db, payload.model_dump())
    return AdminProductOut.model_validate(product)


@router.get("/products/{product_id}", response_model=AdminProductOut)
def admin_get_product(product_id: int, db: Session = Depends(get_db)) -> AdminProductOut:
    product = content_service.get_product(db, product_id)
    return AdminProductOut.model_validate(product)


@router.patch("/products/{product_id}", response_model=AdminProductOut)
def admin_update_product(
    product_id: int, payload: ProductUpdate, db: Session = Depends(get_db)
) -> AdminProductOut:
    product = content_service.get_product(db, product_id)
    updated = content_service.update_product(db, product, payload.model_dump(exclude_unset=True))
    return AdminProductOut.model_validate(updated)


@router.delete("/products/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_product(product_id: int, db: Session = Depends(get_db)) -> Response:
    product = content_service.get_product(db, product_id)
    db.delete(product)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# Stations
# --------------------------------------------------------------------------- #
@router.get("/stations", response_model=Page[AdminStationOut])
def admin_list_stations(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    city: Optional[str] = Query(default=None, max_length=120),
    region: Optional[str] = Query(default=None, max_length=120),
    is_published: Optional[bool] = Query(default=None),
    verification_status: Optional[VerificationStatus] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[AdminStationOut]:
    items, total = content_service.list_stations(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        city=city,
        region=region,
        is_published=is_published,
        verification_status=verification_status.value if verification_status else None,
    )
    return build_page(
        [AdminStationOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.post("/stations", response_model=AdminStationOut, status_code=status.HTTP_201_CREATED)
def admin_create_station(payload: StationCreate, db: Session = Depends(get_db)) -> AdminStationOut:
    station = content_service.create_station(db, payload.model_dump())
    return AdminStationOut.model_validate(station)


@router.get("/stations/{station_id}", response_model=AdminStationOut)
def admin_get_station(station_id: int, db: Session = Depends(get_db)) -> AdminStationOut:
    station = content_service.get_station(db, station_id)
    return AdminStationOut.model_validate(station)


@router.patch("/stations/{station_id}", response_model=AdminStationOut)
def admin_update_station(
    station_id: int, payload: StationUpdate, db: Session = Depends(get_db)
) -> AdminStationOut:
    station = content_service.get_station(db, station_id)
    updated = content_service.update_station(db, station, payload.model_dump(exclude_unset=True))
    return AdminStationOut.model_validate(updated)


@router.delete("/stations/{station_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_station(station_id: int, db: Session = Depends(get_db)) -> Response:
    station = content_service.get_station(db, station_id)
    db.delete(station)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# --------------------------------------------------------------------------- #
# News
# --------------------------------------------------------------------------- #
@router.get("/news", response_model=Page[AdminNewsArticleOut])
def admin_list_news(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    is_published: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[AdminNewsArticleOut]:
    items, total = content_service.list_news(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        is_published=is_published,
    )
    return build_page(
        [AdminNewsArticleOut.model_validate(item) for item in items],
        total,
        params.page,
        params.page_size,
    )


@router.post("/news", response_model=AdminNewsArticleOut, status_code=status.HTTP_201_CREATED)
def admin_create_news(
    payload: NewsArticleCreate, db: Session = Depends(get_db)
) -> AdminNewsArticleOut:
    article = content_service.create_news(db, payload.model_dump())
    return AdminNewsArticleOut.model_validate(article)


@router.get("/news/{news_id}", response_model=AdminNewsArticleOut)
def admin_get_news(news_id: int, db: Session = Depends(get_db)) -> AdminNewsArticleOut:
    article = content_service.get_news(db, news_id)
    return AdminNewsArticleOut.model_validate(article)


@router.patch("/news/{news_id}", response_model=AdminNewsArticleOut)
def admin_update_news(
    news_id: int, payload: NewsArticleUpdate, db: Session = Depends(get_db)
) -> AdminNewsArticleOut:
    article = content_service.get_news(db, news_id)
    updated = content_service.update_news(db, article, payload.model_dump(exclude_unset=True))
    return AdminNewsArticleOut.model_validate(updated)


@router.delete("/news/{news_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_news(news_id: int, db: Session = Depends(get_db)) -> Response:
    article = content_service.get_news(db, news_id)
    db.delete(article)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


__all__ = ["router"]
