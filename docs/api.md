# API

Base path: `/api/v1`.

## Auth

Auth is required on every route below except health. Auth is enabled by
default; see `docs/auth.md`.

- `POST /auth/login` body `{ "user": "...", "password": "..." }` → `200`
  `{ "user": "..." }`, or `401` on bad credentials
  - Sets the `sm_session` httpOnly cookie
- `POST /auth/logout` → `204`; clears the cookie
- `GET /auth/session` → `{ enabled, authenticated, user }`

## Health

- `GET /health` → `{ status: "ok" }`
- `GET /health/ready` → `{ status: "ok" }`, or `503` when Postgres is unreachable

## GitHub discovery

- `GET /github/repos?page=1&perPage=50` → repositories available to `GITHUB_TOKEN`
  - `page` ≥ 1, `perPage` 1–100
  - Requires a token; returns `400` without one

## Projects

- `GET /projects` → connected projects
- `GET /projects/:id` → one project (`404` if missing)
- `POST /projects` body `{ "owner": "...", "repo": "..." }` → `201` project
  - Resolves the repository and its default branch from GitHub
  - Owner and repo are normalized to lowercase
- `DELETE /projects/:id` → `204`; cascades schedules and reports
- `GET /projects/:id/branches?page=1&perPage=50` → branches from GitHub

## Reports

- `GET /reports?projectId=<uuid>&limit=20` → newest-first report summaries
  - `limit` 1–100
- `GET /reports/:id` → full report with content and source commits
- `GET /r/:id` → permanent, login-free HTML page for the report
  - Invalid or missing ids return an HTML `404` page with `noindex`

Reports store the resolved gateway/model, token counts, estimated cost, and a
commit snapshot. Source code and diffs are never stored.

## Schedules

- `GET /reports/schedules` → all schedules with repo names
- `POST /reports/schedules` body:
  `{ "projectId": "<uuid>", "branch": "main", "cadence": "daily|weekly",
  "dayOfWeek": 1, "hourLocal": 9, "timezone": "UTC", "enabled": true,
  "gateway": "openrouter|null", "model": "vendor/model|null" }` → `201`
  - `dayOfWeek`: `0 = Sunday` … `6 = Saturday`
  - One schedule per `(project, branch)`; duplicates return `409`
- `PATCH /reports/schedules/:id` → partial update; recomputes `nextRunAt`
- `DELETE /reports/schedules/:id` → `204`
- `POST /reports/schedules/:id/run` → `202 { scheduleId, status: "running" }`
  - Returns `409` when the schedule is already running

## Usage

- `GET /usage?projectId=<uuid>&limit=50` → recent usage events
- `GET /usage/today?projectId=<uuid>` → `{ tokens, budget }` for the UTC day

Each successful model call writes a `usage_events` row before the report row.
The ledger is the source for per-usage billing.

## Errors

All errors use `{ "error": "message" }`. Validation failures return `400` with
`{ "error": "Invalid request parameters" }`. Unauthenticated requests to
protected routes return `401` with `{ "error": "Unauthorized" }`. GitHub auth,
permission, rate-limit, and missing-repository failures map to `401`, `403`, and
`404`.

## OpenAPI

Swagger UI is served at `/docs`.
