"""Admin dashboard endpoint - contract section 6."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import require_staff
from app.db.session import get_db
from app.schemas.admin import DashboardOut
from app.services import dashboard_service

router = APIRouter(prefix="/admin", tags=["admin-dashboard"], dependencies=[Depends(require_staff)])


@router.get("/dashboard", response_model=DashboardOut, summary="Dashboard metrics")
def dashboard(db: Session = Depends(get_db)) -> DashboardOut:
    return dashboard_service.build_dashboard(db)


__all__ = ["router"]
