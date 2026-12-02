"""``python -m app.cli.seed --demo`` - insert the shared demonstration dataset.

The content mirrors ``docs/DEMO_DATA.md`` exactly. Every seeded row is tagged
with ``is_demo = True`` so the UI can label demonstration content. The command
is idempotent: running it twice updates the existing rows instead of creating
duplicates.

The demo admin account and the demo inquiries / messages from
``docs/DEMO_DATA.md`` are explicitly marked as "frontend demo mode only" and
are therefore *not* created by default. The optional ``--with-demo-submissions``
flag inserts the demo inquiries and contact messages for local demonstrations.
"""

from __future__ import annotations

import argparse
from datetime import date, datetime
from typing import Dict, List, Optional

from app.db.session import SessionLocal
from app.models.content import NewsArticle, Product, ProductCategory, Service, Station
from app.models.enums import InquiryStatus, InquiryType, VerificationStatus
from app.models.inquiry import Inquiry
from app.models.message import ContactMessage
from app.models.site import SINGLETON_ID, SiteSettings
from app.repositories.content import (
    NewsRepository,
    ProductCategoryRepository,
    ProductRepository,
    ServiceRepository,
    StationRepository,
)
from app.repositories.inquiries import InquiryRepository
from app.repositories.misc import MessageRepository, SiteSettingsRepository
from app.utils.slugify import slugify

# --------------------------------------------------------------------------- #
# Demo data (docs/DEMO_DATA.md)
# --------------------------------------------------------------------------- #
COMPANY = {
    "company_name": "ТОО «КАЗОЙЛТРАНС»",
    "legal_name": "ТОО «КАЗОЙЛТРАНС»",
    "director": "МАХАТОВ АСЛАН АСЫЛБЕКҰЛЫ",
    "registration_date": date(2023, 9, 25),
    "main_activity": "Розничная торговля моторным топливом в специализированных магазинах",
    "activities": [
        "Розничная продажа моторного топлива",
        "Оптовая торговля топливом",
        "Автомобильные грузоперевозки",
        "Сдача в аренду и управление недвижимостью",
    ],
    "mission": "Надёжные поставки топлива и сопровождение грузоперевозок для бизнеса партнёров в Казахстане.",
    "values": ["Надёжность", "Прозрачность", "Безопасность", "Партнёрство"],
    "phone": "",
    "email": "",
    "address": "",
    "working_hours": "",
    "map_latitude": None,
    "map_longitude": None,
    "disclaimer": "Демонстрационный прототип. Данные, не подтверждённые компанией, помечены как демонстрационные.",
}

SERVICES = [
    {
        "sort_order": 1,
        "title": "Розничная продажа топлива",
        "title_kk": "Топливо сатыу",
        "title_en": "Retail fuel sales",
        "slug": "retail-fuel-sales",
        "summary": "Продажа моторного топлива на заправках компании.",
        "description": (
            "Моторное топливо отпускается в розницу на заправках компании. "
            "Реализация доступна частным и корпоративным клиентам. "
            "Перечень топлива, представленный в каталоге продукции, можно уточнить у оператора заправки."
        ),
    },
    {
        "sort_order": 2,
        "title": "Оптовая торговля топливом",
        "title_kk": "Топливо көтерме саудау",
        "title_en": "Wholesale fuel trading",
        "slug": "wholesale-fuel-trading",
        "summary": "Оптовые поставки топлива для предприятий и транспортных компаний.",
        "description": (
            "Оптовые поставки топлива выполняются для предприятий и транспортных компаний. "
            "Объём, периодичность и условия поставки определяются по каждой заявке. "
            "Заявка направляется через форму раздела «Заявки» с типом «Оптовая торговля»."
        ),
    },
    {
        "sort_order": 3,
        "title": "Автомобильные грузоперевозки",
        "title_kk": "Жүк тасымалау",
        "title_en": "Road freight transportation",
        "slug": "road-freight-transportation",
        "summary": "Перевозка грузов по Казахстану и приграничным направлениям.",
        "description": (
            "Грузы перевозятся автомобильным транспортом по Казахстану и приграничным направлениям. "
            "Описание груза, место забора и пункт назначения указываются в заявке на перевозку. "
            "Стоимость и сроки перевозки рассчитываются по каждой заявке отдельно."
        ),
    },
    {
        "sort_order": 4,
        "title": "Недвижимость",
        "title_kk": "Жылдық менеджмент",
        "title_en": "Real estate activities",
        "slug": "real-estate-activities",
        "summary": "Сдача в аренду и сопровождение коммерческих объектов.",
        "description": (
            "Компания сдаёт в аренду коммерческие объекты и сопровождает их эксплуатацию. "
            "Условия аренды обсуждаются индивидуально с каждым арендатором. "
            "Запросы по недвижимости направляются через форму обратной связи."
        ),
    },
]

CATEGORIES = [
    {
        "code": "DIESEL",
        "name": "Дизельное топливо",
        "name_kk": "Дизель",
        "name_en": "Diesel",
        "slug": "diesel",
        "description": "Дизельное топливо для автомобильного транспорта и техники.",
        "sort_order": 1,
    },
    {
        "code": "GASOLINE",
        "name": "Бензин",
        "name_kk": "Бензин",
        "name_en": "Gasoline",
        "slug": "gasoline",
        "description": "Бензин для легкового и лёгкого коммерческого транспорта.",
        "sort_order": 2,
    },
    {
        "code": "PETROL_95",
        "name": "Бензин АИ-95",
        "name_kk": "АИ-95",
        "name_en": "AI-95 Petrol",
        "slug": "petrol-95",
        "description": "Бензин с октановым числом 95.",
        "sort_order": 3,
    },
    {
        "code": "PETROL_92",
        "name": "Бензин АИ-92",
        "name_kk": "АИ-92",
        "name_en": "AI-92 Petrol",
        "slug": "petrol-92",
        "description": "Бензин с октановым числом 92.",
        "sort_order": 4,
    },
    {
        "code": "LPG",
        "name": "Сжиженный газ",
        "name_kk": "Сұйық газ",
        "name_en": "LPG",
        "slug": "lpg",
        "description": "Сжиженный автомобильный газ для автотранспорта.",
        "sort_order": 5,
    },
    {
        "code": "OIL",
        "name": "Масла и смазки",
        "name_kk": "Май мен майлауыш",
        "name_en": "Lubricants",
        "slug": "oil",
        "description": "Моторные масла и технические смазки.",
        "sort_order": 6,
    },
]

PRODUCTS = [
    {
        "category_code": "DIESEL",
        "name": "Дизельное топливо ДТ-2",
        "name_kk": "Дизель ДТ-2",
        "name_en": "Diesel fuel DT-2",
        "slug": "diesel-fuel-dt-2",
        "description": "Дизельное топливо для автомобильного транспорта и сельскохозяйственной техники.",
        "specs": {"ГОСТ": "ГОСТ 325-2012", "Плотность": "820-840 кг/м³"},
    },
    {
        "category_code": "DIESEL",
        "name": "Дизельное топливо ДТ-3",
        "name_kk": "Дизель ДТ-3",
        "name_en": "Diesel fuel DT-3",
        "slug": "diesel-fuel-dt-3",
        "description": "Дизельное топливо для тяжёлой техники и промышленного оборудования.",
        "specs": {"ГОСТ": "ГОСТ 325-2012", "Назначение": "Тяжёлая техника"},
    },
    {
        "category_code": "GASOLINE",
        "name": "Бензин АИ-92/95",
        "name_kk": "Бензин АИ-92/95",
        "name_en": "Petrol AI-92/95",
        "slug": "petrol-ai-92-95",
        "description": "Бензин для транспорта, выпущенного в расчёт на октановое число 92 или 95.",
        "specs": {"ГОСТ": "ГОСТ 23553-2015"},
    },
    {
        "category_code": "PETROL_95",
        "name": "Бензин АИ-95",
        "name_kk": "Бензин АИ-95",
        "name_en": "Petrol AI-95",
        "slug": "petrol-ai-95",
        "description": "Бензин с октановым числом 95 для автомобильного транспорта.",
        "specs": {"Октановое число": "95", "ГОСТ": "ГОСТ 23553-2015"},
    },
    {
        "category_code": "PETROL_92",
        "name": "Бензин АИ-92",
        "name_kk": "Бензин АИ-92",
        "name_en": "Petrol AI-92",
        "slug": "petrol-ai-92",
        "description": "Бензин с октановым числом 92 для автомобильного транспорта.",
        "specs": {"Октановое число": "92", "ГОСТ": "ГОСТ 23553-2015"},
    },
    {
        "category_code": "LPG",
        "name": "Сжиженный автомобильный газ (САГ)",
        "name_kk": "Автомобиль сұйық газ (САГ)",
        "name_en": "Liquefied petroleum gas",
        "slug": "liquefied-petroleum-gas",
        "description": "Сжиженный автомобильный газ для транспорта, оснащённого газовым оборудованием.",
        "specs": {"Назначение": "Автотранспорт"},
    },
    {
        "category_code": "OIL",
        "name": "Моторные масла",
        "name_kk": "Қозғалтқыш майлары",
        "name_en": "Engine oils",
        "slug": "engine-oils",
        "description": "Моторные масла для автомобильного транспорта.",
        "specs": {"Вязкость": "5W-30, 10W-40"},
    },
    {
        "category_code": "OIL",
        "name": "Технические смазки",
        "name_kk": "Техникалық майлауыш",
        "name_en": "Technical lubricants",
        "slug": "technical-lubricants",
        "description": "Смазки для промышленного оборудования и узлов трения.",
        "specs": {"Применение": "Промышленное оборудование"},
    },
]

STATIONS = [
    {
        "name": "АЗС Актобе — Западный",
        "city": "Актобе",
        "region": "Актобе",
        "address": "ул. Абыла хана Жанабаты, 32",
        "latitude": 50.2839,
        "longitude": 57.1670,
        "verification_status": VerificationStatus.PENDING,
    },
    {
        "name": "АЗС Актобе — Центральный",
        "city": "Актобе",
        "region": "Актобе",
        "address": "пр. Республики, 118",
        "latitude": 50.2723,
        "longitude": 57.1700,
        "verification_status": VerificationStatus.PENDING,
    },
    {
        "name": "АЗС Актобе — Промзона",
        "city": "Актобе",
        "region": "Актобе",
        "address": "промзона, корпус 14",
        "latitude": 50.3100,
        "longitude": 57.1300,
        "verification_status": VerificationStatus.PENDING,
    },
    {
        "name": "АЗС Актобе — Северный",
        "city": "Актобе",
        "region": "Актобе",
        "address": "ул. Санамараз, 45",
        "latitude": 50.2950,
        "longitude": 57.1560,
        "verification_status": VerificationStatus.PENDING,
    },
]

NEWS = [
    {
        "title": "Запущены разделы оптовых поставок и грузоперевозок",
        "summary": (
            "В демонстрационном прототипе платформы появились разделы оптовых поставок топлива "
            "и автомобильных грузоперевозок. Разделы показывают, как компания планирует оказывать "
            "услуги корпоративным клиентам."
        ),
        "content": (
            "Демонстрационный прототип платформы пополнился разделом оптовых поставок топлива. "
            "В разделе описаны условия работы с предприятиями и транспортными компаниями, а заявки "
            "принимаются через единую форму.\n\n"
            "Отдельный раздел посвящён автомобильным грузоперевозкам по Казахстану и приграничным "
            "направлениям. Заявка на перевозку содержит описание груза, место забора и пункт "
            "назначения.\n\n"
            "Все материалы раздела являются демонстрационными и показывают структуру будущего "
            "раздела сайта."
        ),
        "published_at": datetime(2026, 9, 1, 9, 0, 0),
    },
    {
        "title": "Обновлён каталог топливной продукции",
        "summary": (
            "Каталог топливной продукции в демонстрационном прототипе дополнен позициями дизельного "
            "топлива, бензина, сжиженного автомобильного газа и смазочных материалов."
        ),
        "content": (
            "Каталог топливной продукции разделён по категориям: дизельное топливо, бензин, бензин "
            "АИ-95, бензин АИ-92, сжиженный газ, масла и смазки.\n\n"
            "Для каждой позиции указаны основные характеристики продукта, которые заполняются "
            "администратором сайта. Стоимость в демонстрационном каталоге не публикуется.\n\n"
            "Материал является демонстрационным и не содержит подтверждённых коммерческих условий."
        ),
        "published_at": datetime(2026, 10, 12, 9, 0, 0),
    },
    {
        "title": "Открыта форма заявок на перевозку грузов",
        "summary": (
            "В демонстрационном прототипе работает форма заявки на грузоперевозку с обязательными "
            "полями описания груза, места забора и пункта назначения."
        ),
        "content": (
            "Форма заявки на грузоперевозку принимает описание груза, место забора и пункт "
            "назначения. Заявка сразу попадает в раздел администрирования.\n\n"
            "Оператор рассматривает заявку и фиксирует результат в истории заявки, где видно, кто и "
            "когда изменил статус.\n\n"
            "Функциональность представлена в демонстрационном виде и будет уточняться вместе с "
            "компанией."
        ),
        "published_at": datetime(2026, 11, 4, 9, 0, 0),
    },
]

DEMO_INQUIRIES = [
    {
        "type": InquiryType.WHOLESALE,
        "status": InquiryStatus.NEW,
        "contact_name": "Демонстрационный клиент",
        "company_name": "ТОО «Демо Партнёр»",
        "phone": "+70000000001",
        "email": "wholesale.demo@example.com",
        "product_type": "Дизельное топливо ДТ-2",
        "quantity": 10.0,
        "message": "Демонстрационная заявка на оптовую поставку дизельного топлива.",
    },
    {
        "type": InquiryType.WHOLESALE,
        "status": InquiryStatus.IN_PROGRESS,
        "contact_name": "Демонстрационный клиент",
        "company_name": "ТОО «Демо Партнёр»",
        "phone": "+70000000002",
        "email": "wholesale2.demo@example.com",
        "product_type": "Бензин АИ-95",
        "quantity": 5.0,
        "message": "Демонстрационная заявка на оптовую поставку бензина АИ-95.",
    },
    {
        "type": InquiryType.LOGISTICS,
        "status": InquiryStatus.NEW,
        "contact_name": "Демонстрационный перевозчик",
        "company_name": "ТОО «Демо Логистика»",
        "phone": "+70000000003",
        "email": "logistics.demo@example.com",
        "cargo_description": "Демонстрационный груз на перевозку.",
        "pickup_location": "Актобе",
        "destination": "Астана",
        "message": "Демонстрационная заявка на перевозку груза.",
    },
    {
        "type": InquiryType.GENERAL,
        "status": InquiryStatus.COMPLETED,
        "contact_name": "Демонстрационный посетитель",
        "company_name": "",
        "phone": "+70000000004",
        "email": "general.demo@example.com",
        "message": "Демонстрационный общий вопрос, обработанный администратором.",
    },
]

DEMO_MESSAGES = [
    {
        "name": "Демонстрационный посетитель",
        "email": "message1.demo@example.com",
        "phone": "+70000000011",
        "subject": "Вопрос об услугах",
        "message": "Демонстрационное сообщение, ожидающее ответа администратора.",
        "is_read": False,
    },
    {
        "name": "Демонстрационный посетитель",
        "email": "message2.demo@example.com",
        "phone": "+70000000012",
        "subject": "Вопрос о сотрудничестве",
        "message": "Демонстрационное сообщение, ожидающее ответа администратора.",
        "is_read": False,
    },
    {
        "name": "Демонстрационный посетитель",
        "email": "message3.demo@example.com",
        "phone": "+70000000013",
        "subject": "Благодарность",
        "message": "Демонстрационное сообщение, уже прочитанное администратором.",
        "is_read": True,
    },
]


# --------------------------------------------------------------------------- #
# Seeding helpers
# --------------------------------------------------------------------------- #
def seed_site_settings(db) -> None:
    repository = SiteSettingsRepository(db)
    entity = repository.get_settings()
    if entity is None:
        entity = SiteSettings(id=SINGLETON_ID, **COMPANY)
        db.add(entity)
    else:
        for key, value in COMPANY.items():
            setattr(entity, key, value)
    entity.is_demo = True
    db.commit()


def seed_services(db) -> None:
    repository = ServiceRepository(db)
    for payload in SERVICES:
        entity = repository.get_one(slug=payload["slug"])
        if entity is None:
            entity = Service(**payload)
            db.add(entity)
        else:
            for key, value in payload.items():
                setattr(entity, key, value)
        entity.is_published = True
        entity.is_demo = True
    db.commit()


def seed_categories(db) -> Dict[str, ProductCategory]:
    repository = ProductCategoryRepository(db)
    result: Dict[str, ProductCategory] = {}
    for payload in CATEGORIES:
        entity = repository.get_by_code(payload["code"])
        if entity is None:
            entity = ProductCategory(**payload)
            db.add(entity)
            db.flush()
        else:
            for key, value in payload.items():
                setattr(entity, key, value)
        entity.is_demo = True
        result[payload["code"]] = entity
    db.commit()
    return result


def seed_products(db, categories: Dict[str, ProductCategory]) -> None:
    repository = ProductRepository(db)
    for payload in PRODUCTS:
        category = categories[payload["category_code"]]
        values = dict(payload)
        # ``category_code`` is a read-only property on the model, not a column.
        values.pop("category_code", None)
        values["category_id"] = category.id
        entity = repository.get_one(slug=values["slug"])
        if entity is None:
            entity = Product(**values)
            db.add(entity)
        else:
            for key, value in values.items():
                setattr(entity, key, value)
        entity.is_published = True
        entity.is_demo = True
    db.commit()


def seed_stations(db) -> None:
    repository = StationRepository(db)
    for payload in STATIONS:
        entity = repository.get_one(name=payload["name"])
        if entity is None:
            entity = Station(**payload)
            db.add(entity)
        else:
            for key, value in payload.items():
                setattr(entity, key, value)
        entity.is_published = True
        entity.is_demo = True
    db.commit()


def seed_news(db) -> None:
    repository = NewsRepository(db)
    for payload in NEWS:
        values = dict(payload)
        values["slug"] = slugify(values["title"])
        entity = repository.get_by_slug(values["slug"])
        if entity is None:
            entity = NewsArticle(**values)
            db.add(entity)
        else:
            for key, value in values.items():
                setattr(entity, key, value)
        entity.is_published = True
        entity.is_demo = True
    db.commit()


def seed_demo_submissions(db) -> None:
    """Insert the demo inquiries and contact messages (opt-in only)."""
    inquiry_repository = InquiryRepository(db)
    for payload in DEMO_INQUIRIES:
        values = dict(payload)
        email = values["email"]
        existing = next(
            (
                item
                for item in inquiry_repository.list_inquiries(search=email, offset=0, limit=50)
                if item.email == email
            ),
            None,
        )
        if existing is None:
            db.add(Inquiry(**values))
        else:
            for key, value in values.items():
                setattr(existing, key, value)
    db.commit()

    message_repository = MessageRepository(db)
    for payload in DEMO_MESSAGES:
        email = payload["email"]
        existing = next(
            (
                item
                for item in message_repository.list_messages(search=email, offset=0, limit=50)
                if item.email == email
            ),
            None,
        )
        if existing is None:
            db.add(ContactMessage(**payload))
        else:
            for key, value in payload.items():
                setattr(existing, key, value)
    db.commit()


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="python -m app.cli.seed",
        description="Seed the database with the shared demonstration dataset.",
    )
    parser.add_argument(
        "--demo", action="store_true", help="Insert the demonstration dataset (docs/DEMO_DATA.md)"
    )
    parser.add_argument(
        "--with-demo-submissions",
        action="store_true",
        help="Also insert the demo inquiries and contact messages (frontend demo mode content)",
    )
    return parser


def main(argv: Optional[List[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if not args.demo and not args.with_demo_submissions:
        parser.error("nothing to do - pass --demo")

    with SessionLocal() as db:
        seed_site_settings(db)
        seed_services(db)
        categories = seed_categories(db)
        seed_products(db, categories)
        seed_stations(db)
        seed_news(db)
        if args.with_demo_submissions:
            seed_demo_submissions(db)

    print("Seed complete: company info, services, product categories, products, stations and news.")
    if args.with_demo_submissions:
        print("Demo inquiries and contact messages were inserted as well.")
    print("All seeded rows are tagged as demonstration content (is_demo = true).")
    return 0


if __name__ == "__main__":  # pragma: no cover
    raise SystemExit(main())
