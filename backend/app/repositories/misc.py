"""Repositories for contact messages, media assets and site settings."""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy import func, select

from app.models.media import MediaAsset
from app.models.message import ContactMessage
from app.models.site import SINGLETON_ID, SiteSettings
from app.repositories.base import BaseRepository


class MessageRepository(BaseRepository[ContactMessage]):
    model = ContactMessage

    def list_messages(
        self,
        *,
        search: Optional[str] = None,
        is_read: Optional[bool] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[ContactMessage]:
        statement = select(ContactMessage)
        if is_read is not None:
            statement = statement.where(ContactMessage.is_read.is_(is_read))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(ContactMessage.name).like(pattern)
                | func.lower(ContactMessage.email).like(pattern)
                | func.lower(ContactMessage.subject).like(pattern)
                | func.lower(ContactMessage.message).like(pattern)
            )
        statement = statement.order_by(ContactMessage.created_at.desc(), ContactMessage.id.desc())
        statement = statement.offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def count_messages(self, *, search: Optional[str] = None, is_read: Optional[bool] = None) -> int:
        statement = select(func.count()).select_from(ContactMessage)
        if is_read is not None:
            statement = statement.where(ContactMessage.is_read.is_(is_read))
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(ContactMessage.name).like(pattern)
                | func.lower(ContactMessage.email).like(pattern)
                | func.lower(ContactMessage.subject).like(pattern)
                | func.lower(ContactMessage.message).like(pattern)
            )
        return int(self.db.execute(statement).scalar_one())

    def recent(self, limit: int = 10) -> List[ContactMessage]:
        statement = (
            select(ContactMessage)
            .order_by(ContactMessage.created_at.desc(), ContactMessage.id.desc())
            .limit(limit)
        )
        return list(self.db.execute(statement).scalars().all())

    def count_unread(self) -> int:
        statement = (
            select(func.count()).select_from(ContactMessage).where(ContactMessage.is_read.is_(False))
        )
        return int(self.db.execute(statement).scalar_one())


class MediaRepository(BaseRepository[MediaAsset]):
    model = MediaAsset


class SiteSettingsRepository(BaseRepository[SiteSettings]):
    model = SiteSettings

    def get_settings(self) -> Optional[SiteSettings]:
        statement = select(SiteSettings).where(SiteSettings.id == SINGLETON_ID)
        return self.db.execute(statement).scalar_one_or_none()

    def get_or_create(self) -> SiteSettings:
        existing = self.get_settings()
        if existing is not None:
            return existing
        entity = SiteSettings(id=SINGLETON_ID)
        self.db.add(entity)
        self.db.commit()
        self.db.refresh(entity)
        return entity


__all__ = ["MessageRepository", "MediaRepository", "SiteSettingsRepository"]
