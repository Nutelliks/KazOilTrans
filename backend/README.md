# KazOilTrans Digital Platform — Backend

FastAPI + SQLAlchemy 2.0 + Alembic backend for the corporate website and the
admin dashboard of ТОО «КАЗОЙЛТРАНС».

The API contract is defined in [`../docs/API_CONTRACT.md`](../docs/API_CONTRACT.md);
the demonstration dataset is defined in
[`../docs/DEMO_DATA.md`](../docs/DEMO_DATA.md).

## Requirements

- Python 3.12
- PostgreSQL 14+ (production) — SQLite works for local development and tests

## Install

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy `.env.example` to `.env` and set at least `SECRET_KEY` and `DATABASE_URL`:

```powershell
Copy-Item .env.example .env
```

In production the application refuses to start when `SECRET_KEY` is missing or
shorter than 32 characters, or when `DATABASE_URL` still points at SQLite.

## Run

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive API documentation: <http://localhost:8000/docs>
OpenAPI schema: <http://localhost:8000/openapi.json>

## Database migrations

Alembic reads the URL from `DATABASE_URL` (or the `DATABASE_URL` environment
variable), so the same commands work on PostgreSQL and SQLite.

```powershell
alembic upgrade head          # apply the migrations
alembic downgrade -1          # roll back one revision
alembic check                 # verify that the models match the schema
```

## Create an administrator

There is **no default password** — the account is created explicitly and the
password is hashed with Argon2id.

```powershell
python -m app.cli.create_admin --email admin@example.com --password "YourStrongPassword!2026" --full-name "Администратор"
python -m app.cli.create_admin --email editor@example.com --generate-password --full-name "Редактор" --role EDITOR
```

`--generate-password` prints a strong random password once — store it
immediately, it cannot be recovered from the database.

## Seed the demonstration dataset

```powershell
python -m app.cli.seed --demo
```

This inserts exactly the dataset from `docs/DEMO_DATA.md` (company block,
4 services, 6 product categories, 8 products, 4 stations, 3 news articles) and
tags every row with `is_demo = true` so the UI can label it. The command is
idempotent — running it twice updates the existing rows.

The demo admin account and the demo inquiries/messages are **not** created;
the backend never ships a known password.

## Tests

```powershell
python -m pytest -q
```

The suite runs against an isolated in-memory SQLite database and needs no
PostgreSQL instance. It covers authentication, the authorization matrix, the
public read endpoints, the public forms, the admin CRUD, the inquiry history,
the dashboard metrics, pagination and filters, the upload validation and the
error handling.

## Docker

```powershell
docker build -t kazoiltrans-backend .
docker run --rm -p 8000:8000 --env-file .env kazoiltrans-backend
```

The image installs the dependencies, copies `app/` and `alembic/`, runs as the
unprivileged user `appuser` and starts Uvicorn on port 8000. Run the
migrations before the first start:

```powershell
docker run --rm --env-file .env kazoiltrans-backend alembic upgrade head
```

## Layout

```
app/
  api/v1/endpoints/   HTTP endpoints (auth, public, forms, admin_*)
  cli/                create_admin and seed commands
  core/               settings, security, dependencies, logging
  db/                 declarative base and session factory
  middleware/         CORS, rate limiting, request size, error handlers
  models/             SQLAlchemy models
  repositories/       data access
  schemas/            Pydantic request/response models
  services/           business logic
alembic/versions/     database migrations
tests/                Pytest suite
```
