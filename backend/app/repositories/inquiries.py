"""Inquiry repository."""

from __future__ import annotations

from datetime import datetime
from typing import List, Optional, Tuple

from sqlalchemy import func, select

from app.models.enums import InquiryStatus, InquiryType
from app.models.inquiry import Inquiry, InquiryHistory
from app.repositories.base import BaseRepository


class InquiryRepository(BaseRepository[Inquiry]):
    model = Inquiry

    def list_inquiries(
        self,
        *,
        inquiry_type: Optional[InquiryType] = None,
        status: Optional[InquiryStatus] = None,
        search: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        offset: int = 0,
        limit: Optional[int] = None,
    ) -> List[Inquiry]:
        statement = self._filtered_statement(
            inquiry_type=inquiry_type,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        ).order_by(Inquiry.created_at.desc(), Inquiry.id.desc())
        statement = statement.offset(offset)
        if limit is not None:
            statement = statement.limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def count_inquiries(
        self,
        *,
        inquiry_type: Optional[InquiryType] = None,
        status: Optional[InquiryStatus] = None,
        search: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
    ) -> int:
        statement = select(func.count()).select_from(Inquiry)
        statement = self._apply_filters(
            statement,
            inquiry_type=inquiry_type,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        return int(self.db.execute(statement).scalar_one())

    def count_by_status(self, status: InquiryStatus) -> int:
        statement = select(func.count()).select_from(Inquiry).where(Inquiry.status == status)
        return int(self.db.execute(statement).scalar_one())

    def count_by_type(self, inquiry_type: InquiryType) -> int:
        statement = select(func.count()).select_from(Inquiry).where(Inquiry.type == inquiry_type)
        return int(self.db.execute(statement).scalar_one())

    def recent(self, limit: int = 10) -> List[Inquiry]:
        statement = select(Inquiry).order_by(Inquiry.created_at.desc(), Inquiry.id.desc()).limit(limit)
        return list(self.db.execute(statement).scalars().all())

    def all_types_and_dates(self) -> List[Tuple[InquiryType, datetime]]:
        statement = select(Inquiry.type, Inquiry.created_at)
        return list(self.db.execute(statement).all())

    # -- internals --------------------------------------------------------
    def _filtered_statement(
        self,
        *,
        inquiry_type: Optional[InquiryType],
        status: Optional[InquiryStatus],
        search: Optional[str],
        date_from: Optional[datetime],
        date_to: Optional[datetime],
    ):
        statement = select(Inquiry)
        return self._apply_filters(
            statement,
            inquiry_type=inquiry_type,
            status=status,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )

    def _apply_filters(
        self,
        statement,
        *,
        inquiry_type: Optional[InquiryType],
        status: Optional[InquiryStatus],
        search: Optional[str],
        date_from: Optional[datetime],
        date_to: Optional[datetime],
    ):
        if inquiry_type is not None:
            statement = statement.where(Inquiry.type == inquiry_type)
        if status is not None:
            statement = statement.where(Inquiry.status == status)
        if date_from is not None:
            statement = statement.where(Inquiry.created_at >= date_from)
        if date_to is not None:
            statement = statement.where(Inquiry.created_at <= date_to)
        if search:
            pattern = f"%{search.strip().lower()}%"
            statement = statement.where(
                func.lower(Inquiry.contact_name).like(pattern)
                | func.lower(Inquiry.company_name).like(pattern)
                | func.lower(Inquiry.email).like(pattern)
                | func.lower(Inquiry.phone).like(pattern)
                | func.lower(Inquiry.product_type).like(pattern)
            )
        return statement


class InquiryHistoryRepository(BaseRepository[InquiryHistory]):
    model = InquiryHistory

    def for_inquiry(self, inquiry_id: int) -> List[InquiryHistory]:
        statement = (
            select(InquiryHistory)
            .where(InquiryHistory.inquiry_id == inquiry_id)
            .order_by(InquiryHistory.id)
        )
        return list(self.db.execute(statement).scalars().all())


__all__ = ["InquiryRepository", "InquiryHistoryRepository"]
