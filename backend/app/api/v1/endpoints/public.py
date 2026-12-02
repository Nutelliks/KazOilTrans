"""Public read endpoints - contract section 4."""

from __future__ import annotations

from typing import List, Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import PaginationParams, pagination_params
from app.db.session import get_db
from app.models.enums import VerificationStatus
from app.schemas.common import Page, build_page
from app.schemas.content import (
    NewsArticleOut,
    ProductCategoryOut,
    ProductOut,
    ServiceOut,
    StationOut,
)
from app.schemas.site import SiteInfoOut
from app.services import content_service, settings_service

router = APIRouter(tags=["public"])


@router.get("/site-info", response_model=SiteInfoOut, summary="Company information block")
def site_info(db: Session = Depends(get_db)) -> SiteInfoOut:
    settings_row = settings_service.get_site_settings(db)
    return SiteInfoOut.model_validate(settings_row)


@router.get("/services", response_model=Page[ServiceOut], summary="Published services")
def list_services(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    is_published: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[ServiceOut]:
    items, total = content_service.list_services(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        is_published=is_published,
        public=True,
    )
    return build_page([ServiceOut.model_validate(item) for item in items], total, params.page, params.page_size)


@router.get("/services/{service_id}", response_model=ServiceOut, summary="Service detail")
def get_service(service_id: int, db: Session = Depends(get_db)) -> ServiceOut:
    service = content_service.get_service(db, service_id, public=True)
    return ServiceOut.model_validate(service)


@router.get(
    "/product-categories",
    response_model=List[ProductCategoryOut],
    summary="Product categories (not paginated)",
)
def list_product_categories(
    search: Optional[str] = Query(default=None, max_length=200),
    db: Session = Depends(get_db),
) -> List[ProductCategoryOut]:
    categories = content_service.list_categories(db, search=search)
    return [ProductCategoryOut.model_validate(category) for category in categories]


@router.get("/products", response_model=Page[ProductOut], summary="Published products")
def list_products(
    params: PaginationParams = Depends(pagination_params),
    category_id: Optional[int] = Query(default=None),
    category_code: Optional[str] = Query(default=None, max_length=50),
    search: Optional[str] = Query(default=None, max_length=200),
    is_published: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[ProductOut]:
    items, total = content_service.list_products(
        db,
        page=params.page,
        page_size=params.page_size,
        category_id=category_id,
        category_code=category_code,
        search=search,
        is_published=is_published,
        public=True,
    )
    return build_page([ProductOut.model_validate(item) for item in items], total, params.page, params.page_size)


@router.get("/products/{product_id}", response_model=ProductOut, summary="Product detail")
def get_product(product_id: int, db: Session = Depends(get_db)) -> ProductOut:
    product = content_service.get_product(db, product_id, public=True)
    return ProductOut.model_validate(product)


@router.get("/stations", response_model=Page[StationOut], summary="Published stations")
def list_stations(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    city: Optional[str] = Query(default=None, max_length=120),
    region: Optional[str] = Query(default=None, max_length=120),
    is_published: Optional[bool] = Query(default=None),
    verification_status: Optional[VerificationStatus] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[StationOut]:
    items, total = content_service.list_stations(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        city=city,
        region=region,
        is_published=is_published,
        verification_status=verification_status.value if verification_status else None,
        public=True,
    )
    return build_page([StationOut.model_validate(item) for item in items], total, params.page, params.page_size)


@router.get("/stations/{station_id}", response_model=StationOut, summary="Station detail")
def get_station(station_id: int, db: Session = Depends(get_db)) -> StationOut:
    station = content_service.get_station(db, station_id, public=True)
    return StationOut.model_validate(station)


@router.get("/news", response_model=Page[NewsArticleOut], summary="Published news")
def list_news(
    params: PaginationParams = Depends(pagination_params),
    search: Optional[str] = Query(default=None, max_length=200),
    is_published: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> Page[NewsArticleOut]:
    items, total = content_service.list_news(
        db,
        page=params.page,
        page_size=params.page_size,
        search=search,
        is_published=is_published,
        public=True,
    )
    return build_page(
        [NewsArticleOut.model_validate(item) for item in items], total, params.page, params.page_size
    )


@router.get("/news/{slug}", response_model=NewsArticleOut, summary="News article by slug")
def get_news(slug: str, db: Session = Depends(get_db)) -> NewsArticleOut:
    article = content_service.get_news_by_slug(db, slug, public=True)
    return NewsArticleOut.model_validate(article)


__all__ = ["router"]
