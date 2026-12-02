"""API v1 router aggregation."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    admin_content,
    admin_dashboard,
    admin_messages,
    admin_requests,
    admin_settings,
    admin_uploads,
    admin_users,
    auth,
    forms,
    public,
)

api_router = APIRouter()
api_router.include_router(auth.router)
api_router.include_router(public.router)
api_router.include_router(forms.router)
api_router.include_router(admin_dashboard.router)
api_router.include_router(admin_content.router)
api_router.include_router(admin_users.router)
api_router.include_router(admin_requests.router)
api_router.include_router(admin_messages.router)
api_router.include_router(admin_uploads.router)
api_router.include_router(admin_settings.router)

__all__ = ["api_router"]
