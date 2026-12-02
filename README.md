# KazOilTrans Digital Platform

Corporate website and business management system for **ТОО «КАЗОЙЛТРАНС»** — a fuel
retail, wholesale fuel trading, road freight and real-estate company (Aktobe region,
Kazakhstan). Two integrated applications share one FastAPI backend and one PostgreSQL
database:

- **A. Public corporate website** — company, services, fuel products, fuel stations,
  wholesale/logistics/contact inquiry forms, news.
- **B. Admin dashboard** (`/admin`) — content management, inquiry pipeline, contact
  messages, news, users and roles, with a role-aware, database-backed dashboard.

> **Prototype notice.** This is a professional internship prototype. The company has not
> granted access to its internal systems, so the platform ships with **empty, admin-editable
> contact fields** and clearly labelled demonstration content instead of invented facts,
> prices, statistics or certificates. Nothing here is an official company source of truth.

---

## 1. Features

**Public website**
- Home page with hero, business directions, services/products/stations previews,
  inquiry CTAs and footer.
- About, Services (4 business directions), Products (catalog + categories + search,
  no prices), Stations (cards + Leaflet/OpenStreetMap map + verification badges),
  News (list + detail), Contact.
- Functional inquiry forms (wholesale, logistics, general) and a contact form, all
  validated server-side and persisted to PostgreSQL.
- Interface in **Kazakh (kk), Russian (ru) and English (en)** with a language switcher.

**Admin dashboard**
- Dashboard with metrics computed from real rows (total/new/in-progress/completed
  inquiries, type breakdown, monthly trend, recent inquiries and messages).
- CRUD for stations, products, product categories, services and news with image upload,
  publication state and verification state.
- Inquiry management: type/status/date/search filters, pagination, full detail view,
  status transitions, internal notes and a status-history timeline.
- Contact messages with read/unread state, search, filtering and deletion.
- User management with `ADMIN` / `EDITOR` roles (ADMIN only), enforced on the backend.

---

## 2. Technology stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, React Hook Form, Zod, Lucide React, Leaflet |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2.0, Alembic, Pydantic v2, JWT, Argon2 |
| Database | PostgreSQL 16 (SQLite supported for local development and tests) |
| Infrastructure | Docker, Docker Compose, Nginx reverse proxy, environment variables |
| Quality | Pytest + HTTPX (backend), ESLint + `tsc` (frontend) |
| Docs | FastAPI Swagger UI at `/docs`, OpenAPI at `/openapi.json` |

---

## 3. Architecture

```
frontend (React SPA)
   │  HTTP/JSON  /api/v1
   ▼
Nginx reverse proxy ──► FastAPI backend ──► PostgreSQL
                            │
                            └── media volume (uploads)
```

Backend layers: `api/v1/endpoints` (routers) → `services` (business logic) →
`repositories` (data access) → `models` (SQLAlchemy 2.0 typed mappings), with
`schemas` (Pydantic v2) for validation, `core` for config/security/dependencies.

Repository layout:

```
.
├── backend/            FastAPI application, Alembic migrations, pytest suite, Dockerfile
├── frontend/           React + TypeScript SPA (Vite), Tailwind, i18n, Dockerfile
├── nginx/nginx.conf    Reverse proxy configuration
├── docs/               API contract, shared demonstration dataset
├── docker-compose.yml  db + backend + frontend + proxy
├── .env.example        Every required environment variable with safe example values
├── DEPLOYMENT.md       Full VPS deployment, HTTPS, backup/restore, updates
└── README.md
```

Useful helper scripts:

| Script | Purpose |
|---|---|
| `backend/scripts/check_schema.py` | Compares the Alembic-created schema with the SQLAlchemy models and reports drift |
| `frontend/scripts/check-i18n-keys.mjs` | Verifies every `t('…')` key exists in kk/ru/en and that the three dictionaries stay in parity |


---

## 4. Prerequisites

- Python 3.12+ · Node.js 20+ (built and verified on Node 24) · npm 10+
- Docker Engine 24+ with the Compose v2 plugin (for the containerised stack)
- PostgreSQL 14+ (or Docker, which provides it)

---

## 5. Quick start (Docker, recommended)

```bash
cp .env.example .env          # then edit SECRET_KEY and POSTGRES_PASSWORD
docker compose up -d --build
docker compose exec backend python -m app.cli.create_admin \
  --email admin@kazoiltrans.kz --password "Choose-A-Strong-Password!1" --full-name "Admin"
```

Open `http://localhost:8080` — public site; `http://localhost:8080/admin` — dashboard.
API docs: `http://localhost:8080/docs`.

---

## 6. Local development without Docker

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Windows
# source .venv/bin/activate       # Linux / macOS
pip install -r requirements.txt

set DATABASE_URL=sqlite:///./kazoiltrans.db     # Windows PowerShell
# export DATABASE_URL=sqlite:///./kazoiltrans.db  # Linux / macOS
set SECRET_KEY=dev-only-secret-change-me

alembic upgrade head
python -m app.cli.create_admin --email admin@kazoiltrans.kz --password "DevPass!2026" --full-name "Admin" --role ADMIN
python -m app.cli.seed --demo                   # optional demonstration content
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Point the SPA at the API by creating `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_DEMO_MODE=false
```

### PostgreSQL instead of SQLite

```dotenv
DATABASE_URL=postgresql+psycopg2://kazoiltrans:password@localhost:5432/kazoiltrans
```

---

## 7. Environment variables

See `.env.example` for the complete list with safe example values. The critical ones:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy connection string (PostgreSQL in production) |
| `SECRET_KEY` | JWT signing secret — generate a 64+ character random value |
| `JWT_ALGORITHM` | Token algorithm (default `HS256`) |
| `ACCESS_TOKEN_EXPIRE_MINUTES` / `REFRESH_TOKEN_EXPIRE_DAYS` | Token lifetimes |
| `CORS_ORIGINS` | Comma-separated allowed browser origins |
| `MEDIA_ROOT` | Upload directory (Docker: `/app/media`) |
| `MAX_UPLOAD_MB` | Maximum upload size (default 5) |
| `RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS` | Public form and login rate limits |
| `VITE_API_BASE_URL` | Browser-visible API base URL |
| `VITE_DEMO_MODE` | `true` → demonstration data adapter instead of a live API |

---

## 8. Database and migrations

Tables: `users`, `stations`, `product_categories`, `products`, `services`, `inquiries`,
`inquiry_history`, `contact_messages`, `news_articles`, `media_assets`, `site_settings`.

Alembic is the authoritative schema mechanism — `Base.metadata.create_all()` is not used
as a migration strategy.

```bash
cd backend
alembic upgrade head                     # apply
alembic revision --autogenerate -m "…"   # create (dev)
alembic downgrade -1                     # revert one revision
```

---

## 9. Testing

```bash
cd backend
.venv\Scripts\python.exe -m pytest -q      # backend suite (SQLite)
.venv\Scripts\python.exe scripts\check_schema.py   # migration/model drift check

cd ..\frontend
npm run build          # type-check + production build
npx tsc --noEmit      # type check only
npm run lint          # ESLint
node scripts/check-i18n-keys.mjs             # kk/ru/en dictionary parity
```

Verified results on this machine (Node 24, Python 3.12, Windows):

| Check | Result |
|---|---|
| `pytest -q` | **168 passed** in ~36 s |
| `alembic upgrade head` (fresh SQLite) | applied `0001_initial`; 12 model tables + `alembic_version`, no drift vs. `Base.metadata` |
| `python -m app.cli.create_admin …` | created the ADMIN user (Argon2 hash) |
| `python -m app.cli.seed --demo` | seeded company info, services, categories, products, stations, news — all tagged `is_demo = true` |
| `npm run build` | succeeded (1750 modules) |
| `npx tsc --noEmit` | 0 errors |
| `npm run lint` | 0 errors |
| `node scripts/check-i18n-keys.mjs` | 359 keys used, kk/ru/en in parity |
| Live site (public + admin demo) | home/services/products/stations/news render, inquiry form submits and persists, admin dashboard reflects the new inquiry |


---

## 10. Security notes

- Argon2 password hashing; no plaintext or hardcoded passwords anywhere.
- JWT access + refresh tokens; refresh tokens stored hashed and revocable.
- Role-based access control enforced in backend dependencies (not just hidden buttons):
  `EDITOR` cannot reach `/admin/users`; anonymous callers get 401.
- Rate limiting on login and public forms; request size limits; strict upload validation
  (type + magic bytes + size + safe random filenames + path-traversal prevention).
- CORS from environment; secrets only from environment; `.env` is git-ignored.
- Production error responses never expose stack traces or internal details.
- There is no built-in default administrator — bootstrap with an explicit CLI command.

---

## 11. API overview

Base path `/api/v1`. Full contract: [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

| Group | Endpoints |
|---|---|
| Auth | `POST /auth/login`, `POST /auth/refresh`, `GET /auth/me`, `POST /auth/logout`, `POST /auth/change-password` |
| Public | `GET /site-info`, `GET /services`, `GET /products`, `GET /product-categories`, `GET /stations`, `GET /news`, `GET /news/{slug}` |
| Public forms | `POST /requests`, `POST /contact` |
| Admin | `GET /admin/dashboard`, CRUD `stations|products|services|news|product-categories`, `GET/PATCH /admin/requests/{id}`, `PATCH /admin/requests/{id}/status`, `POST /admin/requests/{id}/notes`, `GET /admin/requests/{id}/history`, `GET/PATCH/DELETE /admin/messages`, `POST /admin/uploads`, `GET/PATCH /admin/settings`, CRUD `/admin/users` |

Interactive documentation: `/docs` (Swagger UI) and `/openapi.json`.

---

## 12. Deployment

See [`DEPLOYMENT.md`](DEPLOYMENT.md) — server requirements, Docker install, environment
setup, domain, HTTPS, build/start, migrations, admin bootstrap, health checks, backup
and restore, updates, and the list of items that still require external access
(domain, TLS, server, verified company contacts and station data).

---

## 13. Known limitations

- Company contact details, working hours, verified station coordinates and real prices
  are intentionally absent — they are editable in the admin panel.
- Station coordinates ship with `verification_status = PENDING` until a company
  representative confirms them.
- The publicly published demo build ships with a demonstration data adapter (clearly
  labelled in the UI) because the public hosting target cannot run the PostgreSQL
  backend; the full stack is deployed via Docker on a VPS.
- No transactional email notifications are wired up; inquiries are visible in the
  admin dashboard only.

---

## 14. Public demo build

A static demonstration build of the frontend is published at
**https://iz6svwb4vhnam.space.mcode.io**

- Runs entirely in demo mode: no network calls, all data from the demonstration
  dataset, and a visible notice on every public page and in the admin panel.
- Demo admin access (printed on the login page):
  `admin@kazoiltrans.kz` / `DemoAdmin!2026` — an EDITOR account
  (`editor@kazoiltrans.kz` / `DemoEditor!2026`) is available to check the role
  restrictions.
- Demo edits are stored in the browser's localStorage and never leave the visitor's
  device; nothing is written to a server.
- Rebuild it with:

```bash
cd frontend
set VITE_API_BASE_URL=
set VITE_DEMO_MODE=true
npm run build
```

To publish a build that talks to the real backend instead, set
`VITE_API_BASE_URL=https://api.example.com/api/v1` and leave `VITE_DEMO_MODE=false`.

