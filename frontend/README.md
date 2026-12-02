# KazOilTrans — Frontend

Corporate website + admin management dashboard for ТОО «КАЗОЙЛТРАНС».
React 18 · TypeScript · Vite 5 · Tailwind CSS 3.4 · React Router 6 · TanStack Query 5 · React Hook Form + Zod · Leaflet (OpenStreetMap).

## Requirements

- Node.js 20+ (developed on Node 24)
- npm 10+

## Commands

```bash
npm install        # install dependencies
npm run dev        # dev server on http://localhost:5173
npm run build      # type-check (tsc -b) + production build into ./dist
npm run preview    # serve the production build on http://localhost:4173
npm run lint       # ESLint (flat config)
npm run typecheck  # TypeScript only, no emit
```

## Environment variables

Copy `.env.example` to `.env` (or `.env.production`) and fill it in:

| Variable             | Description                                                                        | Default                        |
| -------------------- | ---------------------------------------------------------------------------------- | ------------------------------ |
| `VITE_API_BASE_URL`  | Base URL of the FastAPI backend, e.g. `https://api.example.com/api/v1`.             | empty → **demo mode**          |
| `VITE_DEMO_MODE`     | `true` forces demo mode even when an API URL is set; `false`/unset uses the API URL. | `false`                       |

Rules:

- **Demo mode** is active when `VITE_API_BASE_URL` is empty **or** `VITE_DEMO_MODE=true`.
  All data comes from a local adapter seeded with `docs/DEMO_DATA.md`; **no network requests are made**.
  A "demonstration data" notice is shown on every public page and in the admin panel.
  Admin demo login: `admin@kazoiltrans.kz` / `DemoAdmin!2026` (also `editor@kazoiltrans.kz` / `DemoEditor!2026`).
  Demo edits are stored in `localStorage` under `kazoiltrans.demo.store.v1` and survive reloads.
- **Live mode** is active when `VITE_API_BASE_URL` is set and `VITE_DEMO_MODE` is not `true`.
  The API layer then talks to the backend described in `docs/API_CONTRACT.md`; a `401` clears the
  session and redirects to `/admin/login`.

### Pointing at the real backend

```bash
# .env.production
VITE_API_BASE_URL=https://api.example.com/api/v1
VITE_DEMO_MODE=false
npm run build
```

During `npm run dev`, requests to `/api` and `/media` are proxied to `http://localhost:8000`
(configurable in `vite.config.ts`), so the app works against a local backend without CORS setup.

## Structure

```
src/
  assets/        static assets
  components/
    common/      shared between public site and admin (demo notice, badges, boundaries)
    layout/      public header/footer and the admin shell (sidebar, topbar)
    forms/       form-specific controls (image upload, form status banners)
    ui/          design-system primitives (Button, Input, Modal, Table, Toast, …)
  features/      feature components (stations map, request timeline, cards)
  hooks/         TanStack Query hooks
  i18n/          kk / ru / en dictionaries + provider (default: ru)
  lib/           fetch wrapper, auth storage, formatters, Zod schemas, demo adapter
  pages/public/  public pages
  pages/admin/   admin pages
  routes/        route table
  services/      typed HTTP clients per resource
  store/         auth context
  types/         TypeScript mirrors of the API contract
```

## Docker

`Dockerfile` builds the app and serves `dist/` with Nginx. Build the image from this directory:

```bash
docker build -t kazoiltrans-frontend .
docker run -p 8080:80 kazoiltrans-frontend
```

For a live backend, build with `--build-arg VITE_API_BASE_URL=...` (see `Dockerfile`).
