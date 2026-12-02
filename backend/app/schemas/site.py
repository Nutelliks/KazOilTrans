"""Site information / settings schemas - contract sections 4 and 6."""

from __future__ import annotations

from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import IsoDate, ORMModel


class SiteInfoOut(ORMModel):
    company_name: str
    legal_name: str
    director: Optional[str] = None
    registration_date: Optional[IsoDate] = None
    main_activity: Optional[str] = None
    activities: List[str] = Field(default_factory=list)
    mission: Optional[str] = None
    values: List[str] = Field(default_factory=list)
    phone: str = ""
    email: str = ""
    address: str = ""
    working_hours: str = ""
    map_latitude: Optional[float] = None
    map_longitude: Optional[float] = None
    disclaimer: Optional[str] = None


class SiteInfoUpdate(BaseModel):
    """Partial update - ``PATCH /admin/settings`` merges into the stored row."""

    company_name: Optional[str] = Field(default=None, max_length=200)
    legal_name: Optional[str] = Field(default=None, max_length=200)
    director: Optional[str] = Field(default=None, max_length=200)
    registration_date: Optional[IsoDate] = None
    main_activity: Optional[str] = Field(default=None, max_length=5000)
    activities: Optional[List[str]] = None
    mission: Optional[str] = Field(default=None, max_length=5000)
    values: Optional[List[str]] = None
    phone: Optional[str] = Field(default=None, max_length=50)
    email: Optional[str] = Field(default=None, max_length=200)
    address: Optional[str] = Field(default=None, max_length=300)
    working_hours: Optional[str] = Field(default=None, max_length=200)
    map_latitude: Optional[float] = None
    map_longitude: Optional[float] = None
    disclaimer: Optional[str] = Field(default=None, max_length=5000)


__all__ = ["SiteInfoOut", "SiteInfoUpdate"]
