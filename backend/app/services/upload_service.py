"""Image upload service: content type validation, magic byte sniffing, safe storage."""

from __future__ import annotations

import uuid
from pathlib import Path
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.media import MediaAsset
from app.repositories.misc import MediaRepository

#: WebP files start with ``RIFF`` and carry ``WEBP`` at offset 8.
_WEBP_MARKER = b"WEBP"


def sniff_content_type(data: bytes) -> Optional[str]:
    """Detect the real image type from the magic bytes of ``data``."""
    if not data:
        return None
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == _WEBP_MARKER:
        return "image/webp"
    return None


def validate_upload(content_type: Optional[str], data: bytes) -> str:
    """Validate declared and actual content type plus the size limit.

    Returns the canonical content type. Raises ``HTTPException`` otherwise.
    """
    if not data:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Uploaded file is empty"
        )

    if len(data) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File is larger than the allowed size of 5 MB",
        )

    declared = (content_type or "").split(";")[0].strip().lower()
    if declared not in settings.ALLOWED_UPLOAD_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file type. Allowed types: jpg, jpeg, png, webp",
        )

    detected = sniff_content_type(data)
    if detected is None:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="File content does not look like a supported image",
        )
    if detected != declared and not (declared == "image/jpg" and detected == "image/jpeg"):
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Declared content type does not match the file content",
        )
    return detected


def _extension_for(content_type: str) -> str:
    return {
        "image/jpeg": ".jpg",
        "image/png": ".png",
        "image/webp": ".webp",
    }[content_type]


def store_upload(db: Session, data: bytes, content_type: Optional[str]) -> MediaAsset:
    """Validate, persist the file and record its metadata."""
    canonical_type = validate_upload(content_type, data)

    media_root = Path(settings.MEDIA_ROOT)
    media_root.mkdir(parents=True, exist_ok=True)

    # The client filename is never used - a random name prevents path traversal.
    filename = f"{uuid.uuid4().hex}{_extension_for(canonical_type)}"
    target = (media_root / filename).resolve()
    if media_root.resolve() not in target.parents:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid file name"
        )

    with open(target, "wb") as handle:
        handle.write(data)

    url = f"{settings.MEDIA_URL_PREFIX.rstrip('/')}/{filename}"
    asset = MediaAsset(
        filename=filename,
        url=url,
        content_type=canonical_type,
        size_bytes=len(data),
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return asset


__all__ = ["store_upload", "validate_upload", "sniff_content_type"]
