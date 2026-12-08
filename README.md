<h1 align="center">🐈 ShipMinutes</h1>

<p align="center">Scheduled shipping digests for nontechnical founders.</p>

<p align="center">
  <img src="./shipminutes.png" alt="ShipMinutes reports dashboard" width="1080" style="border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.15);">
</p>

Connect a GitHub repository, choose a cadence, and get a plain-English report of
what shipped, with a grounded "Watch" section for open threads. Reports are
served on a permanent page. No chat, no stored source code, no PM features.

## Why it is simple

- **No queue.** The schedule row is the job.
- **No retrieval stack.** One capped evidence budget goes into one model call.
- **No stored input.** The clone is ephemeral.

## Stack

- Fastify 5 + TypeScript
- PostgreSQL
- Drizzle ORM
- Vercel AI SDK with OpenRouter (default), Anthropic, and Ollama adapters
- Next.js 16 + React 19 + TanStack Query + Tailwind v4 + shadcn/ui
- Native `git`

## Quick start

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

`npm run dev` rebuilds the backend image, starts Postgres + backend in Docker
(Compose brings up the DB dependency), and runs the frontend locally.

## Sample demo

```bash
npm run sample
```

Starts Postgres, seeds the fixtures in `fixtures/`, and runs the UI with a sample
banner. Cloning and model calls are skipped, so no GitHub token or AI key is
needed. Requires Node 22+ and native `git`.

Auth is required by default. The example env uses `admin` / `change-me`; change
`AUTH_USER` and `AUTH_PASSWORD_HASH` before exposing the app. See `docs/auth.md`.

- Web: http://localhost:3000
- API: http://localhost:4000
- Swagger: http://localhost:4000/docs

The backend container applies migrations on boot. Run `npm run db:generate`
after schema changes, then restart the backend.

Or run the full production-shaped stack:

```bash
docker compose up -d --build
```

## Layout

```
backend/    Fastify API, schedules-as-jobs, report pipeline
frontend/   Next.js app: reports, schedules, repositories, settings
docs/       architecture, data model, API, operations, auth
```

## Docs

- `docs/architecture.md`
- `docs/auth.md`
- `docs/data-model.md`
- `docs/ingestion-evidence.md`
- `docs/ai-costs.md`
- `docs/scheduler.md`
- `docs/api.md`
- `docs/operations.md`
- `docs/testing.md`
