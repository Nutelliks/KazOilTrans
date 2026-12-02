"""Singleton table holding the configurable company block (``site_settings``)."""

from __future__ import annotations

from datetime import date, datetime
from typing import List, Optional

from sqlalchemy import Date, Float, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, created_at_column, json_list_column, updated_at_column

#: The table always holds a single row with this primary key.
SINGLETON_ID = 1


class SiteSettings(Base):
    __tablename__ = "site_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, default=SINGLETON_ID)
    company_name: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    legal_name: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    director: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    registration_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    main_activity: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    activities: Mapped[List[str]] = json_list_column()
    mission: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    values: Mapped[List[str]] = json_list_column()
    phone: Mapped[str] = mapped_column(String(50), nullable=False, default="")
    email: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    address: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    working_hours: Mapped[str] = mapped_column(String(200), nullable=False, default="")
    map_latitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    map_longitude: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    disclaimer: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_demo: Mapped[bool] = mapped_column(nullable=False, default=False)
    created_at: Mapped[datetime] = created_at_column()
    updated_at: Mapped[datetime] = updated_at_column()
