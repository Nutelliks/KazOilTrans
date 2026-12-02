"""Dashboard metrics computed from real database rows."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.content import NewsArticle, Product, Service, Station
from app.models.enums import InquiryStatus, InquiryType
from app.models.inquiry import Inquiry
from app.repositories.inquiries import InquiryRepository
from app.repositories.misc import MessageRepository
from app.schemas.admin import DashboardOut, MonthlyTrendEntry, RecentInquiry, RecentMessage

TREND_MONTHS = 6


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


def build_dashboard(db: Session) -> DashboardOut:
    inquiry_repository = InquiryRepository(db)
    message_repository = MessageRepository(db)

    total_inquiries = inquiry_repository.count_inquiries()
    new_inquiries = inquiry_repository.count_by_status(InquiryStatus.NEW)
    in_progress = inquiry_repository.count_by_status(InquiryStatus.IN_PROGRESS)
    completed = inquiry_repository.count_by_status(InquiryStatus.COMPLETED)
    rejected = inquiry_repository.count_by_status(InquiryStatus.REJECTED)

    inquiries_by_type = {
        InquiryType.WHOLESALE.value: inquiry_repository.count_by_type(InquiryType.WHOLESALE),
        InquiryType.LOGISTICS.value: inquiry_repository.count_by_type(InquiryType.LOGISTICS),
        InquiryType.GENERAL.value: inquiry_repository.count_by_type(InquiryType.GENERAL),
    }
    inquiries_by_status = {
        InquiryStatus.NEW.value: new_inquiries,
        InquiryStatus.IN_PROGRESS.value: in_progress,
        InquiryStatus.COMPLETED.value: completed,
        InquiryStatus.REJECTED.value: rejected,
    }

    return DashboardOut(
        total_inquiries=total_inquiries,
        new_inquiries=new_inquiries,
        in_progress_inquiries=in_progress,
        completed_inquiries=completed,
        rejected_inquiries=rejected,
        total_messages=message_repository.count_messages(),
        unread_messages=message_repository.count_unread(),
        total_stations=_count(db, Station),
        total_products=_count(db, Product),
        total_services=_count(db, Service),
        total_news=_count(db, NewsArticle),
        inquiries_by_type=inquiries_by_type,
        inquiries_by_status=inquiries_by_status,
        monthly_trend=_monthly_trend(inquiry_repository.all_types_and_dates()),
        recent_inquiries=[
            RecentInquiry.model_validate(inquiry)
            for inquiry in inquiry_repository.recent(limit=10)
        ],
        recent_messages=[
            RecentMessage.model_validate(message) for message in message_repository.recent(limit=10)
        ],
    )


def _count(db: Session, model) -> int:
    statement = select(func.count()).select_from(model)
    return int(db.execute(statement).scalar_one())


def _shift_months(moment: datetime, months: int) -> datetime:
    """Return the first day of the month ``months`` before ``moment``."""
    total = moment.month - 1 + months
    year = moment.year + total // 12
    month = total % 12 + 1
    return moment.replace(year=year, month=month, day=1)


def _monthly_trend(rows) -> List[MonthlyTrendEntry]:
    """Build a zero filled trend for the last ``TREND_MONTHS`` months."""
    now = _now()
    buckets: Dict[str, MonthlyTrendEntry] = {}
    for index in range(TREND_MONTHS - 1, -1, -1):
        month_date = _shift_months(now.replace(day=1), -index)
        key = month_date.strftime("%Y-%m")
        buckets[key] = MonthlyTrendEntry(month=key)

    for inquiry_type, created_at in rows:
        key = created_at.strftime("%Y-%m")
        bucket = buckets.get(key)
        if bucket is None:
            continue
        bucket.total += 1
        if inquiry_type == InquiryType.WHOLESALE:
            bucket.wholesale += 1
        elif inquiry_type == InquiryType.LOGISTICS:
            bucket.logistics += 1
        elif inquiry_type == InquiryType.GENERAL:
            bucket.general += 1

    return [buckets[key] for key in sorted(buckets.keys())]


__all__ = ["build_dashboard", "TREND_MONTHS"]
