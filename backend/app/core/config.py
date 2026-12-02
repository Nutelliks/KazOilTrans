"""Application configuration.

All settings are driven by environment variables (or a local ``.env`` file).
Production deployments MUST provide ``SECRET_KEY`` and a real ``DATABASE_URL``;
the application refuses to start otherwise.

No secret is hardcoded in this module: when ``SECRET_KEY`` is missing the
application generates a random *ephemeral* key for development so that no
reusable secret ever ships in the source tree.
"""

from __future__ import annotations

import secrets
from functools import lru_cache
from pathlib import Path
from typing import List, Optional

from pydantic import AliasChoices, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]

#: Minimum length accepted for the production secrets.
MIN_SECRET_LENGTH = 32


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- application -----------------------------------------------------
    APP_NAME: str = "KazOilTrans Digital Platform API"
    APP_VERSION: str = "1.0.0"
    ENVIRONMENT: str = Field(
        default="development",
        validation_alias=AliasChoices("ENVIRONMENT", "APP_ENV"),
    )
    DEBUG: bool = False
    API_V1_PREFIX: str = "/api/v1"

    # --- security --------------------------------------------------------
    SECRET_KEY: str = ""
    JWT_SECRET_KEY: str = ""
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 14

    # --- database --------------------------------------------------------
    DATABASE_URL: str = f"sqlite:///{(BACKEND_DIR / 'kazoiltrans.db').as_posix()}"

    # --- cors ------------------------------------------------------------
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]

    # --- uploads / media -------------------------------------------------
    MEDIA_ROOT: Path = BACKEND_DIR / "media" / "uploads"
    MEDIA_URL_PREFIX: str = "/media/uploads"
    ALLOWED_UPLOAD_CONTENT_TYPES: List[str] = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/webp",
    ]
    MAX_UPLOAD_SIZE_BYTES: int = 5 * 1024 * 1024  # 5 MB
    #: Convenience switch used by the deployment stack (``MAX_UPLOAD_MB``).
    MAX_UPLOAD_MB: Optional[int] = None
    #: Maximum accepted request body. Uploads need a little overhead for the
    #: multipart envelope, so the global limit is file limit + 1 MB.
    MAX_REQUEST_SIZE_BYTES: int = 6 * 1024 * 1024  # 6 MB

    # --- rate limiting ---------------------------------------------------
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_WINDOW_SECONDS: int = 60
    RATE_LIMIT_REQUESTS: int = 20
    RATE_LIMIT_LOGIN_REQUESTS: int = 30

    # --- logging ---------------------------------------------------------
    LOG_LEVEL: str = "INFO"

    @field_validator("CORS_ORIGINS", "ALLOWED_UPLOAD_CONTENT_TYPES", mode="before")
    @classmethod
    def _split_csv(cls, value):  # noqa: D401 - pydantic validator
        if isinstance(value, str):
            value = value.strip()
            if not value:
                return []
            if value.startswith("["):
                return value
            return [item.strip() for item in value.split(",") if item.strip()]
        return value

    @model_validator(mode="after")
    def _apply_upload_limits(self) -> "Settings":
        """Honour ``MAX_UPLOAD_MB`` and keep the request limit consistent."""
        if self.MAX_UPLOAD_MB:
            self.MAX_UPLOAD_SIZE_BYTES = self.MAX_UPLOAD_MB * 1024 * 1024
        # The global request limit always leaves room for the multipart envelope.
        if self.MAX_REQUEST_SIZE_BYTES <= self.MAX_UPLOAD_SIZE_BYTES:
            self.MAX_REQUEST_SIZE_BYTES = self.MAX_UPLOAD_SIZE_BYTES + 1024 * 1024
        return self

    @property
    def is_production(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"production", "prod"}

    @property
    def is_testing(self) -> bool:
        return self.ENVIRONMENT.strip().lower() in {"test", "testing"}

    def validate_runtime(self) -> None:
        """Raise ``RuntimeError`` when the configuration is unsafe to use."""
        if not self.is_production:
            return

        problems = []
        if not self.SECRET_KEY:
            problems.append("SECRET_KEY must be set to a unique value in production")
        elif len(self.SECRET_KEY) < MIN_SECRET_LENGTH:
            problems.append(
                f"SECRET_KEY must be at least {MIN_SECRET_LENGTH} characters long"
            )
        if not self.JWT_SECRET_KEY:
            problems.append("JWT_SECRET_KEY must be set to a unique value in production")
        elif len(self.JWT_SECRET_KEY) < MIN_SECRET_LENGTH:
            problems.append(
                f"JWT_SECRET_KEY must be at least {MIN_SECRET_LENGTH} characters long"
            )
        if self.DATABASE_URL.startswith("sqlite"):
            problems.append("DATABASE_URL must point to PostgreSQL in production")
        if not self.CORS_ORIGINS:
            problems.append("CORS_ORIGINS must be configured in production")
        if problems:
            raise RuntimeError(
                "Refusing to start in production mode with an unsafe configuration:\n- "
                + "\n- ".join(problems)
            )


@lru_cache
def get_settings() -> Settings:
    settings = Settings()

    # ``JWT_SECRET_KEY`` falls back to ``SECRET_KEY`` so that a single secret
    # is enough to run the stack, while the dedicated variable stays supported.
    if not settings.JWT_SECRET_KEY and settings.SECRET_KEY:
        settings.JWT_SECRET_KEY = settings.SECRET_KEY

    if not settings.SECRET_KEY:
        if settings.is_production:
            settings.validate_runtime()  # raises with a clear message
        # Development / test only: an ephemeral random key. It is regenerated on
        # every start, so no reusable secret is ever committed to the repository.
        settings.SECRET_KEY = secrets.token_urlsafe(48)
        if not settings.JWT_SECRET_KEY:
            settings.JWT_SECRET_KEY = settings.SECRET_KEY

    settings.validate_runtime()
    return settings


settings = get_settings()


def reset_settings_cache() -> None:
    """Helper used by tests to reload settings after changing the environment."""
    get_settings.cache_clear()
