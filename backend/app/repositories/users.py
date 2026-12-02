"""User repository."""

from __future__ import annotations

from typing import List, Optional

from sqlalchemy import func, select

from app.models.user import RefreshToken, User
from app.repositories.base import BaseRepository


class UserRepository(BaseRepository[User]):
    model = User

    def get_by_email(self, email: str) -> Optional[User]:
        statement = select(User).where(func.lower(User.email) == email.strip().lower())
        return self.db.execute(statement).scalar_one_or_none()

    def list_users(
        self, *, search: Optional[str] = None, role: Optional[str] = None, offset: int = 0, limit: Optional[int] = None
    ) -> List[User]:
        statement = select(User)
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(User.email).like(pattern) | func.lower(User.full_name).like(pattern)
            )
        if role:
            statement = statement.where(User.role == role)
        statement = statement.order_by(User.id)
        statement = statement.offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def count_users(self, *, search: Optional[str] = None, role: Optional[str] = None) -> int:
        statement = select(func.count()).select_from(User)
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(User.email).like(pattern) | func.lower(User.full_name).like(pattern)
            )
        if role:
            statement = statement.where(User.role == role)
        return int(self.db.execute(statement).scalar_one())


class RefreshTokenRepository(BaseRepository[RefreshToken]):
    model = RefreshToken

    def get_by_hash(self, token_hash: str) -> Optional[RefreshToken]:
        statement = select(RefreshToken).where(RefreshToken.token_hash == token_hash)
        return self.db.execute(statement).scalar_one_or_none()

    def active_for_user(self, user_id: int) -> List[RefreshToken]:
        statement = select(RefreshToken).where(
            RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None)
        )
        return list(self.db.execute(statement).scalars().all())


__all__ = ["UserRepository", "RefreshTokenRepository"]
