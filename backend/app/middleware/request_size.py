"""Reject request bodies larger than the configured limit."""

from __future__ import annotations

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    """Return ``413`` when ``Content-Length`` exceeds the configured maximum.

    The limit is applied globally (uploads included) so that oversized files
    are rejected before the request body is read into memory. The upload
    endpoint additionally enforces the per-file limit (5 MB) on the decoded
    payload itself.
    """

    def __init__(self, app, max_size_bytes: int) -> None:
        super().__init__(app)
        self.max_size_bytes = max_size_bytes

    async def dispatch(self, request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length:
            try:
                size = int(content_length)
            except ValueError:
                size = 0
            if size > self.max_size_bytes:
                return JSONResponse(
                    status_code=413,
                    content={
                        "detail": "Request payload too large",
                        "max_size_bytes": self.max_size_bytes,
                    },
                )
        return await call_next(request)
