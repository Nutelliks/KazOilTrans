# Shared Demonstration Dataset

Both the backend seed command and the frontend demo mode MUST use this dataset so that
the locally running application and the publicly deployed demo site show the same content.

**All values below are demonstration content, not verified company facts.** The backend
seed must tag such content so the UI can label it (e.g. `is_demo = true` / a visible
"demonstration content" badge). Station coordinates are approximate public placeholders
and MUST be flagged `verification_status = "PENDING"`.

## Company (site-info)

- company_name: `ТОО «КАЗОЙЛТРАНС»`
- legal_name: `ТОО «КАЗОЙЛТРАНС»`
- director: `МАХАТОВ АСЛАН АСЫЛБЕКҰЛЫ`
- registration_date: `2023-09-25`
- main_activity: `Розничная торговля моторным топливом в специализированных магазинах`
- activities:
  1. `Розничная продажа моторного топлива`
  2. `Оптовая торговля топливом`
  3. `Автомобильные грузоперевозки`
  4. `Сдача в аренду и управление недвижимостью`
- mission: `Надёжные поставки топлива и сопровождение грузоперевозок для бизнеса партнёров в Казахстане.`
- values: `Надёжность`, `Прозрачность`, `Безопасность`, `Партнёрство`
- phone / email / address / working_hours: empty strings (configurable via admin, no invented contacts)
- disclaimer: `Демонстрационный прототип. Данные, не подтверждённые компанией, помечены как демонстрационные.`

## Services (4, sort_order 1..4, all published)

| sort_order | title (ru) | title (kk) | title (en) | slug | summary |
|---|---|---|---|---|---|
| 1 | Розничная продажа топлива | Топливо сатыу | Retail fuel sales | retail-fuel-sales | Продажа моторного топлива на заправках компании. |
| 2 | Оптовая торговля топливом | Топливо көтерме саудау | Wholesale fuel trading | wholesale-fuel-trading | Оптовые поставки топлива для предприятий и транспортных компаний. |
| 3 | Автомобильные грузоперевозки | Жүк тасымалау | Road freight transportation | road-freight-transportation | Перевозка грузов по Казахстану и приграничным направлениям. |
| 4 | Недвижимость | Жылдық менеджмент | Real estate activities | real-estate-activities | Сдача в аренду и сопровождение коммерческих объектов. |

Descriptions: 2–3 sentences each, factual and non-promotional, no invented numbers.

## Product categories (6)

`DIESEL` — Дизельное топливо / Дизель / Diesel
`GASOLINE` — Бензин / Бензин / Gasoline
`PETROL_95` — Бензин АИ-95 / АИ-95 / AI-95 Petrol
`PETROL_92` — Бензин АИ-92 / АИ-92 / AI-92 Petrol
`LPG` — Сжиженный газ / Сұйық газ / LPG
`OIL` — Масла и смазки / Май мен майлауыш / Lubricants

## Products (8, all published, `specs` = object)

| category | name (ru) | name (kk) | name (en) | specs |
|---|---|---|---|---|
| DIESEL | Дизельное топливо ДТ-2 | Дизель ДТ-2 | Diesel fuel DT-2 | `{"ГОСТ": "ГОСТ 325-2012", "Плотность": "820-840 кг/м³"}` |
| DIESEL | Дизельное топливо ДТ-3 | Дизель ДТ-3 | Diesel fuel DT-3 | `{"ГОСТ": "ГОСТ 325-2012", "Назначение": "Тяжёлая техника"}` |
| GASOLINE | Бензин АИ-92/95 | Бензин АИ-92/95 | Petrol AI-92/95 | `{"ГОСТ": "ГОСТ 23553-2015"}` |
| PETROL_95 | Бензин АИ-95 | Бензин АИ-95 | Petrol AI-95 | `{"Октановое число": "95", "ГОСТ": "ГОСТ 23553-2015"}` |
| PETROL_92 | Бензин АИ-92 | Бензин АИ-92 | Petrol AI-92 | `{"Октановое число": "92", "ГОСТ": "ГОСТ 23553-2015"}` |
| LPG | Сжиженный автомобильный газ (САГ) | Автомобиль сұйық газ (САГ) | Liquefied petroleum gas | `{"Назначение": "Автотранспорт"}` |
| OIL | Моторные масла | Қозғалтқыш майлары | Engine oils | `{"Вязкость": "5W-30, 10W-40"}` |
| OIL | Технические смазки | Техникалық майлауыш | Technical lubricants | `{"Применение": "Промышленное оборудование"}` |

No price fields anywhere. Descriptions: 1–2 factual sentences.

## Stations (4, all published, `verification_status = "PENDING"` except where noted)

| name | city | region | address | lat | lon |
|---|---|---|---|---|---|
| АЗС Актобе — Западный | Актобе | Актобе | ул. Абыла хана Жанабаты, 32 | 50.2839 | 57.1670 |
| АЗС Актобе — Центральный | Актобе | Актобе | пр. Республики, 118 | 50.2723 | 57.1700 |
| АЗС Актобе — Промзона | Актобе | Актобе | промзона, корпус 14 | 50.3100 | 57.1300 |
| АЗС Актобе — Северный | Актобе | Актобе | ул. Санамараз, 45 | 50.2950 | 57.1560 |

## News (3, all published, `published_at` = 2026-09-01 / 2026-10-12 / 2026-11-04)

1. `Запущены разделы оптовых поставок и грузоперевозок` — summary describes the prototype
   platform sections; content 3 paragraphs. Marked as demonstration content.
2. `Обновлён каталог топливной продукции` — demonstration content.
3. `Открыта форма заявок на перевозку грузов` — demonstration content.

## Demo admin account (frontend demo mode only — never created by the backend without explicit CLI flags)

- email: `admin@kazoiltrans.kz`
- password: `DemoAdmin!2026`
- role: `ADMIN`

The backend MUST NOT ship this account. The backend provides an explicit
`python -m app.cli.create-admin --email ... --password ...` command instead.

## Demo inquiries / messages (frontend demo mode only)

- 4 inquiries: 2 WHOLESALE (NEW, IN_PROGRESS), 1 LOGISTICS (NEW), 1 GENERAL (COMPLETED).
- 3 contact messages: 2 unread, 1 read.
