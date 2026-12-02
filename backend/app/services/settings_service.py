"""Site settings (company information block) service."""

from __future__ import annotations

from typing import Any, Dict

from sqlalchemy.orm import Session

from app.models.site import SiteSettings
from app.repositories.misc import SiteSettingsRepository


def get_site_settings(db: Session) -> SiteSettings:
    """Return the singleton settings row, creating an empty one when missing."""
    return SiteSettingsRepository(db).get_or_create()


def update_site_settings(db: Session, values: Dict[str, Any]) -> SiteSettings:
    """Apply a partial update to the settings row."""
    repository = SiteSettingsRepository(db)
    entity = repository.get_or_create()
    for key, value in values.items():
        if value is None and key in {"activities", "values"}:
            continue
        if hasattr(entity, key):
            setattr(entity, key, value)
    db.commit()
    db.refresh(entity)
    return entity


__all__ = ["get_site_settings", "update_site_settings"]
