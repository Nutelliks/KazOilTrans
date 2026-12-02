"""Admin media upload endpoint - contract section 6."""

from __future__ import annotations

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.orm import Session

from app.core.deps import require_staff
from app.db.session import get_db
from app.schemas.admin import UploadOut
from app.services import upload_service

router = APIRouter(prefix="/admin", tags=["admin-uploads"], dependencies=[Depends(require_staff)])


@router.post(
    "/uploads",
    response_model=UploadOut,
    status_code=status.HTTP_201_CREATED,
    summary="Upload an image (jpg, jpeg, png, webp; max 5 MB)",
)
async def upload_file(
    file: UploadFile = File(..., description="Image file"),
    db: Session = Depends(get_db),
) -> UploadOut:
    data = await file.read()
    asset = upload_service.store_upload(db, data, file.content_type)
    return UploadOut.model_validate(asset)


__all__ = ["router"]
