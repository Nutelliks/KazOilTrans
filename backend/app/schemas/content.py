"""Content schemas (contract section 4)."""

from __future__ import annotations

from typing import Any, Dict, Optional

from pydantic import BaseModel, Field

from app.models.enums import VerificationStatus
from app.schemas.common import ORMModel, UtcDateTime


# --------------------------------------------------------------------------- #
# Services
# --------------------------------------------------------------------------- #
class ServiceBase(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=200)
    summary: Optional[str] = Field(default=None, max_length=1000)
    description: Optional[str] = Field(default=None, max_length=20000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    cta_text: Optional[str] = Field(default=None, max_length=200)
    cta_url: Optional[str] = Field(default=None, max_length=500)
    sort_order: int = 0
    is_published: bool = True
    title_kk: Optional[str] = Field(default=None, max_length=200)
    title_en: Optional[str] = Field(default=None, max_length=200)
    is_demo: bool = False


class ServiceCreate(ServiceBase):
    pass


class ServiceUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=200)
    summary: Optional[str] = Field(default=None, max_length=1000)
    description: Optional[str] = Field(default=None, max_length=20000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    cta_text: Optional[str] = Field(default=None, max_length=200)
    cta_url: Optional[str] = Field(default=None, max_length=500)
    sort_order: Optional[int] = None
    is_published: Optional[bool] = None
    title_kk: Optional[str] = Field(default=None, max_length=200)
    title_en: Optional[str] = Field(default=None, max_length=200)
    is_demo: Optional[bool] = None


class ServiceOut(ORMModel):
    id: int
    title: str
    slug: str
    summary: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    cta_text: Optional[str] = None
    cta_url: Optional[str] = None
    sort_order: int
    is_published: bool
    created_at: UtcDateTime
    updated_at: UtcDateTime


class AdminServiceOut(ServiceOut):
    title_kk: Optional[str] = None
    title_en: Optional[str] = None
    is_demo: bool = False


# --------------------------------------------------------------------------- #
# Product categories
# --------------------------------------------------------------------------- #
class ProductCategoryBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=200)
    code: str = Field(min_length=1, max_length=50)
    description: Optional[str] = Field(default=None, max_length=2000)
    sort_order: int = 0
    name_kk: Optional[str] = Field(default=None, max_length=200)
    name_en: Optional[str] = Field(default=None, max_length=200)
    is_demo: bool = False


class ProductCategoryCreate(ProductCategoryBase):
    pass


class ProductCategoryUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=200)
    code: Optional[str] = Field(default=None, max_length=50)
    description: Optional[str] = Field(default=None, max_length=2000)
    sort_order: Optional[int] = None
    name_kk: Optional[str] = Field(default=None, max_length=200)
    name_en: Optional[str] = Field(default=None, max_length=200)
    is_demo: Optional[bool] = None


class ProductCategoryOut(ORMModel):
    id: int
    name: str
    slug: str
    code: str
    description: Optional[str] = None
    sort_order: int


class AdminProductCategoryOut(ProductCategoryOut):
    name_kk: Optional[str] = None
    name_en: Optional[str] = None
    is_demo: bool = False


# --------------------------------------------------------------------------- #
# Products
# --------------------------------------------------------------------------- #
class ProductBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=200)
    category_id: int
    description: Optional[str] = Field(default=None, max_length=20000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    specs: Dict[str, Any] = Field(default_factory=dict)
    is_published: bool = True
    name_kk: Optional[str] = Field(default=None, max_length=200)
    name_en: Optional[str] = Field(default=None, max_length=200)
    is_demo: bool = False


class ProductCreate(ProductBase):
    pass


class ProductUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    slug: Optional[str] = Field(default=None, max_length=200)
    category_id: Optional[int] = None
    description: Optional[str] = Field(default=None, max_length=20000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    specs: Optional[Dict[str, Any]] = None
    is_published: Optional[bool] = None
    name_kk: Optional[str] = Field(default=None, max_length=200)
    name_en: Optional[str] = Field(default=None, max_length=200)
    is_demo: Optional[bool] = None


class ProductOut(ORMModel):
    id: int
    name: str
    slug: str
    category_id: int
    category_code: Optional[str] = None
    category_name: Optional[str] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    specs: Dict[str, Any] = Field(default_factory=dict)
    is_published: bool
    created_at: UtcDateTime
    updated_at: UtcDateTime


class AdminProductOut(ProductOut):
    name_kk: Optional[str] = None
    name_en: Optional[str] = None
    is_demo: bool = False


# --------------------------------------------------------------------------- #
# Stations
# --------------------------------------------------------------------------- #
class StationBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    address: Optional[str] = Field(default=None, max_length=300)
    city: Optional[str] = Field(default=None, max_length=120)
    region: Optional[str] = Field(default=None, max_length=120)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = Field(default=None, max_length=5000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    verification_status: VerificationStatus = VerificationStatus.PENDING
    is_published: bool = True
    is_demo: bool = False


class StationCreate(StationBase):
    pass


class StationUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=200)
    address: Optional[str] = Field(default=None, max_length=300)
    city: Optional[str] = Field(default=None, max_length=120)
    region: Optional[str] = Field(default=None, max_length=120)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = Field(default=None, max_length=5000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    verification_status: Optional[VerificationStatus] = None
    is_published: Optional[bool] = None
    is_demo: Optional[bool] = None


class StationOut(ORMModel):
    id: int
    name: str
    address: Optional[str] = None
    city: Optional[str] = None
    region: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    description: Optional[str] = None
    image_url: Optional[str] = None
    verification_status: VerificationStatus
    is_published: bool
    created_at: UtcDateTime
    updated_at: UtcDateTime


class AdminStationOut(StationOut):
    is_demo: bool = False


# --------------------------------------------------------------------------- #
# News
# --------------------------------------------------------------------------- #
class NewsArticleBase(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    slug: Optional[str] = Field(default=None, max_length=300)
    summary: Optional[str] = Field(default=None, max_length=2000)
    content: Optional[str] = Field(default=None, max_length=50000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    is_published: bool = True
    published_at: Optional[UtcDateTime] = None
    is_demo: bool = False


class NewsArticleCreate(NewsArticleBase):
    pass


class NewsArticleUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1, max_length=300)
    slug: Optional[str] = Field(default=None, max_length=300)
    summary: Optional[str] = Field(default=None, max_length=2000)
    content: Optional[str] = Field(default=None, max_length=50000)
    image_url: Optional[str] = Field(default=None, max_length=500)
    is_published: Optional[bool] = None
    published_at: Optional[UtcDateTime] = None
    is_demo: Optional[bool] = None


class NewsArticleOut(ORMModel):
    id: int
    title: str
    slug: str
    summary: Optional[str] = None
    content: Optional[str] = None
    image_url: Optional[str] = None
    is_published: bool
    published_at: Optional[UtcDateTime] = None
    created_at: UtcDateTime
    updated_at: UtcDateTime


class AdminNewsArticleOut(NewsArticleOut):
    is_demo: bool = False


__all__ = [
    "ServiceCreate",
    "ServiceUpdate",
    "ServiceOut",
    "AdminServiceOut",
    "ProductCategoryCreate",
    "ProductCategoryUpdate",
    "ProductCategoryOut",
    "AdminProductCategoryOut",
    "ProductCreate",
    "ProductUpdate",
    "ProductOut",
    "AdminProductOut",
    "StationCreate",
    "StationUpdate",
    "StationOut",
    "AdminStationOut",
    "NewsArticleCreate",
    "NewsArticleUpdate",
    "NewsArticleOut",
    "AdminNewsArticleOut",
]
