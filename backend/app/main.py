"""FastAPI application factory for the KazOilTrans Digital Platform backend."""

from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.logging import configure_logging, get_logger
from app.middleware.error_handlers import register_exception_handlers
from app.middleware.rate_limit import RateLimiter, RateLimitMiddleware
from app.middleware.request_size import RequestSizeLimitMiddleware

logger = get_logger("app.main")


def _rate_limit_resolver(path: str) -> int:
    """Resolve the limit for a protected path (read at request time)."""
    if path.endswith("/auth/login"):
        return settings.RATE_LIMIT_LOGIN_REQUESTS
    return settings.RATE_LIMIT_REQUESTS


def create_app() -> FastAPI:
    configure_logging()
    settings.validate_runtime()

    app = FastAPI(
        title=settings.APP_NAME,
        version=settings.APP_VERSION,
        description=(
            "Backend API for the corporate website and admin dashboard of "
            "ТОО «КАЗОЙЛТРАНС»."
        ),
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    protected_paths = [
        ("POST", f"{settings.API_V1_PREFIX}/requests"),
        ("POST", f"{settings.API_V1_PREFIX}/contact"),
        ("POST", f"{settings.API_V1_PREFIX}/auth/login"),
    ]
    limiter = RateLimiter(window_seconds=settings.RATE_LIMIT_WINDOW_SECONDS)
    app.add_middleware(RequestSizeLimitMiddleware, max_size_bytes=settings.MAX_REQUEST_SIZE_BYTES)
    app.add_middleware(
        RateLimitMiddleware,
        protected_paths=protected_paths,
        limit_resolver=_rate_limit_resolver,
        enabled=settings.RATE_LIMIT_ENABLED,
        limiter=limiter,
    )
    app.state.rate_limiter = limiter

    register_exception_handlers(app)

    app.include_router(api_router, prefix=settings.API_V1_PREFIX)

    media_root = Path(settings.MEDIA_ROOT)
    media_root.mkdir(parents=True, exist_ok=True)
    app.mount(
        settings.MEDIA_URL_PREFIX,
        StaticFiles(directory=str(media_root)),
        name="media",
    )

    @app.get("/health", tags=["service"], summary="Liveness probe")
    def health() -> dict:
        return {"status": "ok", "environment": settings.ENVIRONMENT}

    @app.get("/", tags=["service"], summary="API entry point")
    def root() -> dict:
        return {
            "name": settings.APP_NAME,
            "version": settings.APP_VERSION,
            "docs": "/docs",
            "api": settings.API_V1_PREFIX,
        }

    logger.info("Application started (environment=%s)", settings.ENVIRONMENT)
    return app


app = create_app()
