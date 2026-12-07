# Operations

## Requirements

- Node.js 22+
- npm 10+
- Docker
- Native `git` (installed in the backend image)

## Local development

```bash
cp backend/.env.example backend/.env
npm --prefix backend install
npm --prefix frontend install
npm install
npm run dev
```

`backend/.env.example` includes working local auth defaults (`admin` /
`change-me`). Replace the password hash and `AUTH_SECRET` before exposing the
app.

`npm run dev` builds the backend image, starts Postgres + backend in Docker, and
runs the frontend locally.

- Web: http://localhost:3000
- API: http://localhost:4000
- Health: http://localhost:4000/api/v1/health
- Swagger: http://localhost:4000/docs

The backend applies migrations on boot. Run `npm run db:generate` after schema
changes, then restart the backend.

## Full stack

```bash
docker compose up -d --build
```

## Environment

See `backend/.env.example`. Required:

- `DATABASE_URL`
- `AUTH_USER` and an Argon2id `AUTH_PASSWORD_HASH`
- `AUTH_SECRET` (required in production)
- `GITHUB_TOKEN` (private repos; recommended for rate limits)
- `OPENROUTER_API_KEY` (or `ANTHROPIC_API_KEY` for Anthropic)

Auth is enabled by default. `AUTH_ENABLED=false` runs an open instance and is only
for local experiments. See `docs/auth.md`.

`AI_GATEWAY` selects `openrouter`, `anthropic`, or `ollama`. Models are chosen per
schedule; `AI_MODEL` is the fallback. The frontend uses `NEXT_PUBLIC_API_URL`.

## Scheduler

- `REPORT_POLL_INTERVAL_MS` (default 60000)
- `REPORT_RETRY_DELAY_MS` (default 300000)
- Run-now: `POST /api/v1/reports/schedules/:id/run` → `202`
- Interrupted runs are cleared on boot and become due immediately

## Cost guardrails

- `REPORT_MAX_EVIDENCE_CHARS` (default 60000)
- `REPORT_MAX_DIFF_CHARS_PER_COMMIT` (default 12000)
- `AI_MAX_OUTPUT_TOKENS` (default 1500)
- `REPORT_DAILY_TOKEN_BUDGET` (0 = unlimited)
- `REPORT_SHALLOW_DAYS` (default 100, hard max 100)

## Database

- Generate a migration: `npm run db:generate`
- Apply migrations: `npm run db:migrate`
- Destructive reset (refuses in production): `npm run db:reset`

Never edit an applied migration. Add a new one.

## Logs

Pino JSON logs with a request id on every line. Set `LOG_LEVEL` to adjust.
