<p align="center">
  <img src="./logo.png" alt="ShipMinutes cat" width="96" style="image-rendering: pixelated;">
</p>

<h1 align="center">🐈 ShipMinutes</h1>

<p align="center">Scheduled shipping digests for nontechnical founders.</p>

<p align="center">
  <img src="./shipminutes.png" alt="ShipMinutes reports dashboard" width="1080" style="border-radius: 16px; box-shadow: 0 8px 32px rgba(0,0,0,0.15);">
</p>

<br>

Connect a GitHub repository, choose a cadence, and get a plain-English report of
what shipped, with a grounded "Watch" section for open threads. Reports are
served on a permanent page. No chat, no stored source code, no PM features.

## Why it is simple

- **No queue.** The schedule row is the job.
- **No retrieval stack.** One capped evidence budget goes into one model call.
- **No stored input.** The clone is ephemeral.

## Stack

- Fastify 5 + TypeScript
- PostgreSQL (plain, no pgvector)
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

`npm run dev` rebuilds the backend image, starts Postgres + backend in Docker
(Compose brings up the DB dependency), and runs the frontend locally.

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
backend/    Fastify API, jobs-as-schedules, report pipeline
frontend/   Next.js app: reports, schedules, repositories, settings
docs/       architecture, data model, decisions, operations
```

## Docs

- `docs/architecture.md`
- `docs/data-model.md`
- `docs/ingestion-evidence.md`
- `docs/ai-costs.md`
- `docs/scheduler.md`
- `docs/api.md`
- `docs/operations.md`
- `docs/decisions.md`
- `docs/testing.md`

## Status

Backend complete through M6:

- M0 skeleton, schema, Docker, health
- M1 GitHub discovery + projects
- M2 ephemeral clone + capped diff evidence
- M3 AI gateway + token/cost ledger
- M4 report generation + permanent `/r/:id` page
- M5 schedules, atomic claim loop, run-now, budget guard
- M6 tests, docs, full-stack verification

Frontend complete for MVP:

- Reports dashboard with schedules and run-now
- Repository connect/list/remove
- Report detail sheet and permanent page link
- Settings with usage today
- Default shadcn theme, no chat/RAG UI
