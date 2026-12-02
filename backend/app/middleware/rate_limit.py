"""Simple in-memory sliding window rate limiter for the public write endpoints."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from typing import Deque, Dict, Iterable, Optional, Tuple

from fastapi import Request
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.responses import JSONResponse


class RateLimiter:
    """Thread-safe sliding window counter (per process, in memory)."""

    def __init__(self, window_seconds: int = 60) -> None:
        self.window_seconds = window_seconds
        self._hits: Dict[str, Deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def _prune(self, bucket: Deque[float], now: float) -> None:
        threshold = now - self.window_seconds
        while bucket and bucket[0] <= threshold:
            bucket.popleft()

    def check(self, key: str, limit: int, now: Optional[float] = None) -> Tuple[bool, int]:
        """Register a hit and return ``(allowed, remaining)``."""
        if limit <= 0:
            return True, 0
        moment = time.monotonic() if now is None else now
        with self._lock:
            bucket = self._hits[key]
            self._prune(bucket, moment)
            if len(bucket) >= limit:
                return False, 0
            bucket.append(moment)
            return True, max(0, limit - len(bucket))

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def reset_key(self, key: str) -> None:
        with self._lock:
            self._hits.pop(key, None)


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Applies per-client limits to the configured public write endpoints."""

    def __init__(
        self,
        app,
        protected_paths: Iterable[Tuple[str, str]],
        limit_resolver,
        enabled: bool = True,
        window_seconds: int = 60,
        limiter: Optional[RateLimiter] = None,
    ) -> None:
        super().__init__(app)
        self.protected_paths = {
            (method.upper(), path) for method, path in protected_paths
        }
        self.limit_resolver = limit_resolver
        self.enabled = enabled
        self.limiter = limiter or RateLimiter(window_seconds=window_seconds)

    def _client_ip(self, request: Request) -> str:
        client = request.client
        return client.host if client else "unknown"

    def _is_protected(self, request: Request) -> bool:
        return (request.method.upper(), request.url.path) in self.protected_paths

    async def dispatch(self, request: Request, call_next):
        if self.enabled and self._is_protected(request):
            limit = self.limit_resolver(request.url.path)
            key = f"{request.method}:{request.url.path}:{self._client_ip(request)}"
            allowed, _remaining = self.limiter.check(key, limit)
            if not allowed:
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Too many requests, please try again later"},
                )
        return await call_next(request)
