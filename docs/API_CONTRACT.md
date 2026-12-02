# KazOilTrans Digital Platform — Shared API Contract

Authoritative contract between `backend/` (FastAPI) and `frontend/` (React).
Both sides MUST match this file exactly (field names, types, enum values, paths).

## 1. Conventions

- Base path: `/api/v1`
- All responses are JSON, UTF-8.
- Authenticated admin endpoints use `Authorization: Bearer <access_token>`.
- Pagination envelope for list endpoints:

```json
{ "items": [...], "total": 120, "page": 1, "page_size": 20, "pages": 6 }
```

- Query params for lists: `page` (default 1), `page_size` (default 20, max 100),
  `search` (optional string), plus endpoint-specific filters.
- Errors: FastAPI default shape `{"detail": "..."}`; validation errors use
  `{"detail": [ {"loc": [...], "msg": "...", "type": "..."} ]}`. The frontend must
  render `detail` as string OR array of `{loc,msg}`.
- Public endpoints never require auth. Admin endpoints always require auth.
- Dates are ISO-8601 UTC strings (`2026-11-30T08:00:00Z`).

## 2. Enums (exact string values)

| Enum | Values |
|---|---|
| `UserRole` | `ADMIN`, `EDITOR` |
| `InquiryType` | `WHOLESALE`, `LOGISTICS`, `GENERAL` |
| `InquiryStatus` | `NEW`, `IN_PROGRESS`, `COMPLETED`, `REJECTED` |
| `VerificationStatus` | `VERIFIED`, `UNVERIFIED`, `PENDING` |
| `FuelCategory` (product categories) | `DIESEL`, `GASOLINE`, `PETROL_95`, `PETROL_92`, `JET_A1`, `LPG`, `OIL`, `OTHER` |

`is_published` is a boolean on all public-facing content entities.

## 3. Authentication

### POST /auth/login
Request: `{ "email": "string", "password": "string" }`
Response 200:
```json
{
  "access_token": "jwt",
  "refresh_token": "jwt",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": { "id": 1, "email": "...", "full_name": "...", "role": "ADMIN", "is_active": true, "created_at": "..." }
}
```
Invalid credentials → 401 `{"detail": "Invalid email or password"}`.

### POST /auth/refresh
Request: `{ "refresh_token": "jwt" }` → same response shape as login.

### GET /auth/me
→ `{ "id", "email", "full_name", "role", "is_active", "created_at" }`

### POST /auth/logout
→ 204 no content.

### POST /auth/change-password
Request: `{ "current_password": "...", "new_password": "..." }` → 204.
`new_password` minimum 8 characters.

## 4. Public content

### GET /site-info
Returns the configurable company block. Single object:
```json
{
  "company_name": "ТОО «КАЗОЙЛТРАНС»",
  "legal_name": "ТОО «КАЗОЙЛТРАНС»",
  "director": "МАХАТОВ АСЛАН АСЫЛБЕКҰЛЫ",
  "registration_date": "2023-09-25",
  "main_activity": "...",
  "activities": ["..."],
  "mission": "...",
  "values": ["..."],
  "phone": "",
  "email": "",
  "address": "",
  "working_hours": "",
  "map_latitude": null,
  "map_longitude": null,
  "disclaimer": "..."
}
```

### GET /services
Query: `is_published` (optional bool), `search`
→ Paginated `Service`:
`{ "id", "title", "slug", "summary", "description", "image_url", "cta_text", "cta_url", "sort_order", "is_published", "created_at", "updated_at" }`

### GET /services/{id} → `Service` (404 if missing)

### GET /product-categories
→ list (not paginated): `{ "id", "name", "slug", "code", "description", "sort_order" }`

### GET /products
Query: `category_id`, `category_code`, `search`, `is_published`
→ Paginated `Product`:
`{ "id", "name", "slug", "category_id", "category_code", "category_name", "description", "image_url", "specs": { "key": "value" }, "is_published", "created_at", "updated_at" }`

### GET /products/{id} → `Product`

### GET /stations
Query: `search`, `city`, `region`, `is_published`, `verification_status`
→ Paginated `Station`:
`{ "id", "name", "address", "city", "region", "latitude", "longitude", "description", "image_url", "verification_status", "is_published", "created_at", "updated_at" }`

### GET /stations/{id} → `Station`

### GET /news
Query: `search`, `is_published`, `page`, `page_size`
→ Paginated `NewsArticle`:
`{ "id", "title", "slug", "summary", "content", "image_url", "is_published", "published_at", "created_at", "updated_at" }`

### GET /news/{slug} → `NewsArticle` (404 if missing or unpublished)

## 5. Public forms

### POST /requests
Content-Type: application/json
```json
{
  "type": "WHOLESALE",
  "contact_name": "required, 2..150",
  "company_name": "optional, max 200",
  "phone": "required, 7..30",
  "email": "required valid email, max 200",
  "product_type": "optional max 150",
  "quantity": "optional number > 0 (WHOLESALE)",
  "message": "optional max 2000",
  "cargo_description": "optional max 2000 (LOGISTICS)",
  "pickup_location": "optional max 300 (LOGISTICS)",
  "destination": "optional max 300 (LOGISTICS)",
  "extra_info": "optional max 2000"
}
```
Server-side validation: `type` required; WHOLESALE requires `quantity` and `product_type`;
LOGISTICS requires `cargo_description`, `pickup_location`, `destination`.
Response 201:
```json
{ "id": 1, "type": "WHOLESALE", "status": "NEW", "created_at": "...", "message": "Заявка принята" }
```

### POST /contact
```json
{ "name": "required 2..150", "email": "required email", "phone": "optional max 30", "subject": "optional max 200", "message": "required 5..2000" }
```
Response 201: `{ "id": 1, "created_at": "...", "message": "Сообщение отправлено" }`

## 6. Admin (all require ADMIN or EDITOR; user management requires ADMIN)

### GET /admin/dashboard
```json
{
  "total_inquiries": 0,
  "new_inquiries": 0,
  "in_progress_inquiries": 0,
  "completed_inquiries": 0,
  "rejected_inquiries": 0,
  "total_messages": 0,
  "unread_messages": 0,
  "total_stations": 0,
  "total_products": 0,
  "total_services": 0,
  "total_news": 0,
  "inquiries_by_type": { "WHOLESALE": 0, "LOGISTICS": 0, "GENERAL": 0 },
  "inquiries_by_status": { "NEW": 0, "IN_PROGRESS": 0, "COMPLETED": 0, "REJECTED": 0 },
  "monthly_trend": [ { "month": "2026-11", "total": 0, "wholesale": 0, "logistics": 0, "general": 0 } ],
  "recent_inquiries": [ { "id", "type", "contact_name", "company_name", "status", "created_at" } ],
  "recent_messages": [ { "id", "name", "subject", "is_read", "created_at" } ]
}
```

### CRUD collections
`/admin/stations`, `/admin/products`, `/admin/services`, `/admin/news`,
`/admin/product-categories`, `/admin/users`

- `GET /admin/<collection>` → Paginated of the admin object (same fields as public
  object plus admin-only extras).
- `POST /admin/<collection>` → 201 created object.
- `GET /admin/<collection>/{id}` → object (404 if missing).
- `PATCH /admin/<collection>/{id}` → partial update, returns updated object.
- `DELETE /admin/<collection>/{id}` → 204.
- `POST /admin/product-categories` etc. accept the same fields as the public object.

Admin station object = public station object + `"verification_status"`, `"is_published"`.
Admin product object = public product object + `"is_published"`, `"category_id"`.
Admin service object = public service object + `"is_published"`.
Admin news object = public news object + `"is_published"`, `"published_at"` (ISO string or null).

### GET /admin/users → Paginated `User` (never return `hashed_password`)
`{ "id", "email", "full_name", "role", "is_active", "created_at" }`
`POST /admin/users` → `{ "email", "full_name", "password", "role", "is_active" }` → 201.
`PATCH /admin/users/{id}` → same partial fields (password optional).
`DELETE /admin/users/{id}` → 204 (cannot delete yourself → 400).
`POST /admin/users/{id}/reset-password` → `{ "new_password": "..." }` → 204.

### GET /admin/requests
Query: `type`, `status`, `search`, `date_from`, `date_to`, `page`, `page_size`
→ Paginated inquiry (full object, see below).

Inquiry full object:
```json
{
  "id": 1, "type": "WHOLESALE", "status": "NEW",
  "contact_name": "...", "company_name": "...", "phone": "...", "email": "...",
  "product_type": "...", "quantity": 10.0, "message": "...",
  "cargo_description": "...", "pickup_location": "...", "destination": "...",
  "extra_info": "...",
  "created_at": "...", "updated_at": "..."
}
```

### GET /admin/requests/{id} → inquiry object + `"notes": "..."` + `"history": [ ... ]`
History entry: `{ "id", "from_status", "to_status", "note", "changed_by_id", "changed_by_name", "created_at" }`

### PATCH /admin/requests/{id}/status
Request: `{ "status": "IN_PROGRESS", "note": "optional note" }` → 200 updated inquiry.
Writes a row to inquiry_history.

### POST /admin/requests/{id}/notes
Request: `{ "note": "text, 1..2000" }` → 200 updated inquiry (note appended to notes).

### GET /admin/requests/{id}/history → list of history entries.

### GET /admin/messages
Query: `search`, `is_read`, `page`, `page_size` → Paginated message:
`{ "id", "name", "email", "phone", "subject", "message", "is_read", "created_at" }`

### PATCH /admin/messages/{id} → `{ "is_read": true }` → 200 updated message.
### DELETE /admin/messages/{id} → 204.

### POST /admin/uploads (multipart, field name `file`)
Accepts jpg/jpeg/png/webp, max 5 MB. Returns 201:
```json
{ "id": 1, "filename": "a1b2c3.png", "url": "/media/uploads/a1b2c3.png", "content_type": "image/png", "size_bytes": 12345 }
```
Files are served statically at `/media/uploads/<filename>`.

### GET /admin/settings, PATCH /admin/settings
Body = the `site-info` object shape from §4. PATCH is a partial merge.

## 7. Authorization matrix (enforced on the backend)

| Capability | ADMIN | EDITOR | anonymous |
|---|---|---|---|
| Public read endpoints + POST /requests + POST /contact | yes | yes | yes |
| Admin dashboard, stations, products, services, news, categories, requests, messages, uploads, settings | yes | yes | 401 |
| `/admin/users` (all methods) | yes | 403 | 401 |
| Delete stations/products/services/news | yes | yes | 401 |

Unknown route → 404. Missing/invalid token → 401 `{"detail": "Not authenticated"}`.
Token for a user with insufficient role → 403 `{"detail": "Insufficient permissions"}`.
