"""Authentication and user management services."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Optional, Tuple

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    validate_password_strength,
    verify_password,
)
from app.models.enums import UserRole
from app.models.user import User
from app.repositories.users import RefreshTokenRepository, UserRepository


def _naive_utc_now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def authenticate(db: Session, email: str, password: str) -> User:
    """Return the user for valid credentials, otherwise raise 401."""
    repository = UserRepository(db)
    user = repository.get_by_email(email)
    if user is None or not verify_password(password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


def issue_tokens(db: Session, user: User) -> Tuple[str, str]:
    """Create an access/refresh token pair and persist the hashed refresh token."""
    access_token = create_access_token(user.id, user.role.value)
    refresh_token = create_refresh_token(user.id)
    repository = RefreshTokenRepository(db)
    repository.create(
        {
            "user_id": user.id,
            "token_hash": hash_token(refresh_token),
            "expires_at": _naive_utc_now() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        }
    )
    return access_token, refresh_token


def token_response(db: Session, user: User) -> dict:
    access_token, refresh_token = issue_tokens(db, user)
    return {
        "access_token": access_token,
        "refresh_token": refresh_token,
        "token_type": "bearer",
        "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": user,
    }


def refresh_tokens(db: Session, refresh_token: str) -> Tuple[User, str, str]:
    """Rotate a refresh token and return the user with a fresh token pair."""
    payload = decode_token(refresh_token, expected_type="refresh")
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    repository = RefreshTokenRepository(db)
    stored = repository.get_by_hash(hash_token(refresh_token))
    if stored is None or stored.revoked_at is not None or stored.expires_at < _naive_utc_now():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.get(User, stored.user_id)
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    stored.revoked_at = _naive_utc_now()
    db.commit()

    access_token = create_access_token(user.id, user.role.value)
    new_refresh = create_refresh_token(user.id)
    repository.create(
        {
            "user_id": user.id,
            "token_hash": hash_token(new_refresh),
            "expires_at": _naive_utc_now() + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
        }
    )
    return user, access_token, new_refresh


def logout(db: Session, user: User, refresh_token: Optional[str] = None) -> None:
    """Revoke the given refresh token, or every active token of the user."""
    repository = RefreshTokenRepository(db)
    if refresh_token:
        stored = repository.get_by_hash(hash_token(refresh_token))
        if stored is not None and stored.user_id == user.id and stored.revoked_at is None:
            stored.revoked_at = _naive_utc_now()
    else:
        for token in repository.active_for_user(user.id):
            token.revoked_at = _naive_utc_now()
    db.commit()


def change_password(db: Session, user: User, current_password: str, new_password: str) -> None:
    if not verify_password(current_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect"
        )
    try:
        validate_password_strength(new_password, min_length=8)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    if verify_password(new_password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current one",
        )

    user.hashed_password = hash_password(new_password)
    db.commit()

    repository = RefreshTokenRepository(db)
    for token in repository.active_for_user(user.id):
        token.revoked_at = _naive_utc_now()
    db.commit()


# --------------------------------------------------------------------------- #
# User management (ADMIN only, enforced at the dependency level)
# --------------------------------------------------------------------------- #
def create_user(db: Session, values: dict) -> User:
    repository = UserRepository(db)
    email = values["email"].strip().lower()
    if repository.get_by_email(email) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT, detail="A user with this email already exists"
        )
    try:
        validate_password_strength(values["password"], min_length=8)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc

    user = User(
        email=email,
        full_name=values["full_name"].strip(),
        hashed_password=hash_password(values["password"]),
        role=values.get("role", UserRole.EDITOR),
        is_active=values.get("is_active", True),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def update_user(db: Session, user: User, values: dict) -> User:
    repository = UserRepository(db)
    if "email" in values and values["email"]:
        email = values["email"].strip().lower()
        existing = repository.get_by_email(email)
        if existing is not None and existing.id != user.id:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A user with this email already exists",
            )
        user.email = email
    if "full_name" in values and values["full_name"]:
        user.full_name = values["full_name"].strip()
    if "role" in values and values["role"] is not None:
        user.role = values["role"]
    if "is_active" in values and values["is_active"] is not None:
        user.is_active = values["is_active"]
    if values.get("password"):
        try:
            validate_password_strength(values["password"], min_length=8)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
            ) from exc
        user.hashed_password = hash_password(values["password"])
    db.commit()
    db.refresh(user)
    return user


def reset_password(db: Session, user: User, new_password: str) -> None:
    try:
        validate_password_strength(new_password, min_length=8)
    except ValueError as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
    user.hashed_password = hash_password(new_password)
    db.commit()
    repository = RefreshTokenRepository(db)
    for token in repository.active_for_user(user.id):
        token.revoked_at = _naive_utc_now()
    db.commit()


def delete_user(db: Session, user: User, acting_user: User) -> None:
    if acting_user.id == user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot delete your own account"
        )
    db.delete(user)
    db.commit()


__all__ = [
    "authenticate",
    "issue_tokens",
    "token_response",
    "refresh_tokens",
    "logout",
    "change_password",
    "create_user",
    "update_user",
    "reset_password",
    "delete_user",
]
