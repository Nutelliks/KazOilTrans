"""Generic repository helpers."""

from __future__ import annotations

from typing import Any, Dict, Generic, List, Optional, Sequence, Tuple, Type, TypeVar

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.db.base import Base

Model = TypeVar("Model", bound=Base)


class BaseRepository(Generic[Model]):
    """Small data-access helper shared by the concrete repositories."""

    model: Type[Model]

    def __init__(self, db: Session, model: Optional[Type[Model]] = None) -> None:
        self.db = db
        if model is not None:
            self.model = model

    # -- reads ------------------------------------------------------------
    def get(self, entity_id: int) -> Optional[Model]:
        return self.db.get(self.model, entity_id)

    def get_one(self, **filters: Any) -> Optional[Model]:
        statement = select(self.model)
        for key, value in filters.items():
            statement = statement.where(getattr(self.model, key) == value)
        return self.db.execute(statement).scalar_one_or_none()

    def list(
        self,
        *,
        filters: Optional[Sequence[Tuple[Any, Any]]] = None,
        search: Optional[str] = None,
        search_fields: Optional[Sequence[Any]] = None,
        order_by: Optional[Any] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[Model]:
        statement = self._base_statement(filters, search, search_fields, order_by)
        statement = statement.offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().unique().all())

    def count(
        self,
        *,
        filters: Optional[Sequence[Tuple[Any, Any]]] = None,
        search: Optional[str] = None,
        search_fields: Optional[Sequence[Any]] = None,
    ) -> int:
        statement = select(func.count()).select_from(self.model)
        statement = self._apply_filters(statement, filters, search, search_fields)
        return int(self.db.execute(statement).scalar_one())

    def exists(self, **filters: Any) -> bool:
        return self.get_one(**filters) is not None

    # -- writes -----------------------------------------------------------
    def create(self, values: Dict[str, Any]) -> Model:
        entity = self.model(**values)
        self.db.add(entity)
        self.db.commit()
        self.db.refresh(entity)
        return entity

    def update(self, entity: Model, values: Dict[str, Any]) -> Model:
        for key, value in values.items():
            setattr(entity, key, value)
        self.db.commit()
        self.db.refresh(entity)
        return entity

    def delete(self, entity: Model) -> None:
        self.db.delete(entity)
        self.db.commit()

    # -- internals --------------------------------------------------------
    def _apply_filters(
        self,
        statement: Select,
        filters: Optional[Sequence[Tuple[Any, Any]]],
        search: Optional[str],
        search_fields: Optional[Sequence[Any]],
    ) -> Select:
        for column, value in filters or []:
            if value is None:
                continue
            statement = statement.where(column == value)
        if search and search_fields:
            pattern = f"%{search.strip().lower()}%"
            conditions = [func.lower(column).like(pattern) for column in search_fields]
            statement = statement.where(or_(*conditions))
        return statement

    def _base_statement(
        self,
        filters: Optional[Sequence[Tuple[Any, Any]]],
        search: Optional[str],
        search_fields: Optional[Sequence[Any]],
        order_by: Optional[Any],
    ) -> Select:
        statement = select(self.model)
        statement = self._apply_filters(statement, filters, search, search_fields)
        if order_by is not None:
            statement = statement.order_by(order_by)
        return statement
