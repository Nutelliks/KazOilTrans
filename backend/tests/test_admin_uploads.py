"""Admin media uploads - contract section 6."""

from __future__ import annotations

import struct
import zlib
from pathlib import Path

from fastapi.testclient import TestClient

from app.core.config import settings


def _png_bytes() -> bytes:
    """Build a valid 1x1 PNG image."""

    def chunk(tag: bytes, payload: bytes) -> bytes:
        return (
            struct.pack(">I", len(payload))
            + tag
            + payload
            + struct.pack(">I", zlib.crc32(tag + payload) & 0xFFFFFFFF)
        )

    header = struct.pack(">IIBBBBB", 1, 1, 8, 2, 0, 0, 0)
    raw = zlib.compress(b"\x00\xff\x00\x00")
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", raw)
        + chunk(b"IEND", b"")
    )


def _jpeg_bytes() -> bytes:
    """Build a byte sequence with a JPEG signature."""
    return b"\xff\xd8\xff\xe0" + b"\x00" * 32


def test_valid_png_is_accepted(admin_client: TestClient, media_root: Path) -> None:
    payload = _png_bytes()
    response = admin_client.post(
        "/api/v1/admin/uploads",
        files={"file": ("logo.png", payload, "image/png")},
    )
    assert response.status_code == 201, response.text
    body = response.json()
    for field in ("id", "filename", "url", "content_type", "size_bytes"):
        assert field in body, f"missing field {field}"
    assert body["content_type"] == "image/png"
    assert body["size_bytes"] == len(payload)
    assert body["filename"].endswith(".png")
    assert body["url"].startswith(settings.MEDIA_URL_PREFIX)

    # The file is stored under a random name - the client name is never reused.
    assert "logo" not in body["filename"]
    stored = media_root / body["filename"]
    assert stored.exists()
    assert stored.read_bytes() == payload


def test_valid_jpeg_is_accepted(admin_client: TestClient, media_root: Path) -> None:
    payload = _jpeg_bytes()
    response = admin_client.post(
        "/api/v1/admin/uploads",
        files={"file": ("photo.jpg", payload, "image/jpeg")},
    )
    assert response.status_code == 201, response.text
    assert response.json()["content_type"] == "image/jpeg"
    assert response.json()["filename"].endswith(".jpg")
    assert (media_root / response.json()["filename"]).exists()


def test_wrong_content_type_is_rejected(admin_client: TestClient, media_root: Path) -> None:
    response = admin_client.post(
        "/api/v1/admin/uploads",
        files={"file": ("notes.txt", b"just text", "text/plain")},
    )
    assert response.status_code == 415, response.text
    assert "Unsupported file type" in response.json()["detail"]
    assert list(media_root.iterdir()) == []


def test_declared_type_not_matching_the_content_is_rejected(
    admin_client: TestClient, media_root: Path
) -> None:
    response = admin_client.post(
        "/api/v1/admin/uploads",
        files={"file": ("fake.png", _jpeg_bytes(), "image/png")},
    )
    assert response.status_code == 415, response.text
    assert list(media_root.iterdir()) == []


def test_empty_file_is_rejected(admin_client: TestClient) -> None:
    response = admin_client.post(
        "/api/v1/admin/uploads", files={"file": ("empty.png", b"", "image/png")}
    )
    assert response.status_code == 422, response.text


def test_oversized_file_is_rejected(admin_client: TestClient, media_root: Path) -> None:
    oversized = b"\x89PNG\r\n\x1a\n" + b"\x00" * (5 * 1024 * 1024 + 1024)
    response = admin_client.post(
        "/api/v1/admin/uploads",
        files={"file": ("huge.png", oversized, "image/png")},
    )
    assert response.status_code == 413, response.text
    assert "larger than the allowed size" in response.json()["detail"]
    assert list(media_root.iterdir()) == []


def test_upload_requires_authentication(client: TestClient) -> None:
    response = client.post(
        "/api/v1/admin/uploads", files={"file": ("logo.png", _png_bytes(), "image/png")}
    )
    assert response.status_code == 401


def test_editor_can_upload(editor_client: TestClient) -> None:
    response = editor_client.post(
        "/api/v1/admin/uploads", files={"file": ("logo.png", _png_bytes(), "image/png")}
    )
    assert response.status_code == 201, response.text
