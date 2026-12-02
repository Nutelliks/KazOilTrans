"""Repositories for the public content entities."""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy import func, select

from app.models.content import NewsArticle, Product, ProductCategory, Service, Station
from app.repositories.base import BaseRepository


class ServiceRepository(BaseRepository[Service]):
    model = Service

    def list_services(
        self,
        *,
        is_published: Optional[bool] = None,
        search: Optional[str] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[Service]:
        statement = select(Service)
        if is_published is not None:
            statement = statement.where(Service.is_published.is_(is_published))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Service.title).like(pattern)
                | func.lower(Service.summary).like(pattern)
                | func.lower(Service.description).like(pattern)
            )
        statement = statement.order_by(Service.sort_order, Service.id).offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def count_services(self, *, is_published: Optional[bool] = None, search: Optional[str] = None) -> int:
        statement = select(func.count()).select_from(Service)
        if is_published is not None:
            statement = statement.where(Service.is_published.is_(is_published))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Service.title).like(pattern)
                | func.lower(Service.summary).like(pattern)
                | func.lower(Service.description).like(pattern)
            )
        return int(self.db.execute(statement).scalar_one())

    def slug_exists(self, slug: str, exclude_id: Optional[int] = None) -> bool:
        statement = select(func.count()).select_from(Service).where(Service.slug == slug)
        if exclude_id is not None:
            statement = statement.where(Service.id != exclude_id)
        return int(self.db.execute(statement).scalar_one()) > 0


class ProductCategoryRepository(BaseRepository[ProductCategory]):
    model = ProductCategory

    def list_categories(self, *, search: Optional[str] = None) -> List[ProductCategory]:
        statement = select(ProductCategory)
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(ProductCategory.name).like(pattern)
                | func.lower(ProductCategory.code).like(pattern)
            )
        statement = statement.order_by(ProductCategory.sort_order, ProductCategory.id)
        return list(self.db.execute(statement).scalars().all())

    def get_by_code(self, code: str) -> Optional[ProductCategory]:
        statement = select(ProductCategory).where(ProductCategory.code == code)
        return self.db.execute(statement).scalar_one_or_none()

    def slug_exists(self, slug: str, exclude_id: Optional[int] = None) -> bool:
        statement = select(func.count()).select_from(ProductCategory).where(
            ProductCategory.slug == slug
        )
        if exclude_id is not None:
            statement = statement.where(ProductCategory.id != exclude_id)
        return int(self.db.execute(statement).scalar_one()) > 0

    def code_exists(self, code: str, exclude_id: Optional[int] = None) -> bool:
        statement = select(func.count()).select_from(ProductCategory).where(
            ProductCategory.code == code
        )
        if exclude_id is not None:
            statement = statement.where(ProductCategory.id != exclude_id)
        return int(self.db.execute(statement).scalar_one()) > 0


class ProductRepository(BaseRepository[Product]):
    model = Product

    def list_products(
        self,
        *,
        category_id: Optional[int] = None,
        category_code: Optional[str] = None,
        is_published: Optional[bool] = None,
        search: Optional[str] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[Product]:
        statement = select(Product)
        if category_id is not None:
            statement = statement.where(Product.category_id == category_id)
        if category_code:
            statement = statement.join(ProductCategory).where(ProductCategory.code == category_code)
        if is_published is not None:
            statement = statement.where(Product.is_published.is_(is_published))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Product.name).like(pattern)
                | func.lower(Product.description).like(pattern)
            )
        statement = statement.order_by(Product.id).offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().unique().all())

    def count_products(
        self,
        *,
        category_id: Optional[int] = None,
        category_code: Optional[str] = None,
        is_published: Optional[bool] = None,
        search: Optional[str] = None,
    ) -> int:
        statement = select(func.count()).select_from(Product)
        if category_id is not None:
            statement = statement.where(Product.category_id == category_id)
        if category_code:
            statement = statement.join(ProductCategory).where(ProductCategory.code == category_code)
        if is_published is not None:
            statement = statement.where(Product.is_published.is_(is_published))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Product.name).like(pattern)
                | func.lower(Product.description).like(pattern)
            )
        return int(self.db.execute(statement).scalar_one())

    def slug_exists(self, slug: str, exclude_id: Optional[int] = None) -> bool:
        statement = select(func.count()).select_from(Product).where(Product.slug == slug)
        if exclude_id is not None:
            statement = statement.where(Product.id != exclude_id)
        return int(self.db.execute(statement).scalar_one()) > 0


class StationRepository(BaseRepository[Station]):
    model = Station

    def list_stations(
        self,
        *,
        search: Optional[str] = None,
        city: Optional[str] = None,
        region: Optional[str] = None,
        is_published: Optional[bool] = None,
        verification_status: Optional[str] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[Station]:
        statement = select(Station)
        if city:
            statement = statement.where(func.lower(Station.city) == city.strip().lower())
        if region:
            statement = statement.where(func.lower(Station.region) == region.strip().lower())
        if is_published is not None:
            statement = statement.where(Station.is_published.is_(is_published))
        if verification_status:
            statement = statement.where(Station.verification_status == verification_status)
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Station.name).like(pattern)
                | func.lower(Station.address).like(pattern)
                | func.lower(Station.city).like(pattern)
            )
        statement = statement.order_by(Station.id).offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def count_stations(
        self,
        *,
        search: Optional[str] = None,
        city: Optional[str] = None,
        region: Optional[str] = None,
        is_published: Optional[bool] = None,
        verification_status: Optional[str] = None,
    ) -> int:
        statement = select(func.count()).select_from(Station)
        if city:
            statement = statement.where(func.lower(Station.city) == city.strip().lower())
        if region:
            statement = statement.where(func.lower(Station.region) == region.strip().lower())
        if is_published is not None:
            statement = statement.where(Station.is_published.is_(is_published))
        if verification_status:
            statement = statement.where(Station.verification_status == verification_status)
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Station.name).like(pattern)
                | func.lower(Station.address).like(pattern)
                | func.lower(Station.city).like(pattern)
            )
        return int(self.db.execute(statement).scalar_one())


class NewsRepository(BaseRepository[NewsArticle]):
    model = NewsArticle

    def list_news(
        self,
        *,
        is_published: Optional[bool] = None,
        search: Optional[str] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[NewsArticle]:
        statement = select(NewsArticle)
        if is_published is not None:
            statement = statement.where(NewsArticle.is_published.is_(is_published))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(NewsArticle.title).like(pattern)
                | func.lower(NewsArticle.summary).like(pattern)
                | func.lower(NewsArticle.content).like(pattern)
            )
        statement = statement.order_by(
            NewsArticle.published_at.desc().nullslast(), NewsArticle.id.desc()
        ).offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def count_news(self, *, is_published: Optional[bool] = None, search: Optional[str] = None) -> int:
        statement = select(func.count()).select_from(NewsArticle)
        if is_published is not None:
            statement = statement.where(NewsArticle.is_published.is_(is_published))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(NewsArticle.title).like(pattern)
                | func.lower(NewsArticle.summary).like(pattern)
                | func.lower(NewsArticle.content).like(pattern)
            )
        return int(self.db.execute(statement).scalar_one())

    def get_by_slug(self, slug: str) -> Optional[NewsArticle]:
        statement = select(NewsArticle).where(NewsArticle.slug == slug)
        return self.db.execute(statement).scalar_one_or_none()

    def slug_exists(self, slug: str, exclude_id: Optional[int] = None) -> bool:
        statement = select(func.count()).select_from(NewsArticle).where(NewsArticle.slug == slug)
        if exclude_id is not None:
            statement = statement.where(NewsArticle.id != exclude_id)
        return int(self.db.execute(statement).scalar_one()) > 0


__all__ = [
    "ServiceRepository",
    "ProductCategoryRepository",
    "ProductRepository",
    "StationRepository",
    "NewsRepository",
]
