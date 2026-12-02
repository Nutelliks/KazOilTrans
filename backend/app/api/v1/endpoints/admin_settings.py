"""Admin settings endpoints - contract section 6."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import require_staff
from app.db.session import get_db
from app.schemas.site import SiteInfoOut, SiteInfoUpdate
from app.services import settings_service

router = APIRouter(prefix="/admin/settings", tags=["admin-settings"], dependencies=[Depends(require_staff)])


@router.get("", response_model=SiteInfoOut, summary="Read the company information block")
def get_settings(db: Session = Depends(get_db)) -> SiteInfoOut:
    return SiteInfoOut.model_validate(settings_service.get_site_settings(db))


@router.patch("", response_model=SiteInfoOut, summary="Partially update the company information")
def update_settings(payload: SiteInfoUpdate, db: Session = Depends(get_db)) -> SiteInfoOut:
    updated = settings_service.update_site_settings(db, payload.model_dump(exclude_unset=True))
    return SiteInfoOut.model_validate(updated)


__all__ = ["router"]
