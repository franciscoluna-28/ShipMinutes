# Architecture

ShipMinutes is a scheduled shipping digest for nontechnical founders. Connect a
GitHub repository, choose a cadence, and receive a plain-English report of what
shipped, with a grounded "Watch" section for open threads.

There is no chat, no retrieval stack, and no stored source code.

## Pipeline

```mermaid
flowchart LR
    S["Schedule (daily/weekly)"] --> C["Atomic claim<br/>running: false → true"]
    C --> W["Ephemeral git workspace<br/>blobless, shallow ≤100d"]
    W --> L["git log since last success"]
    L --> D["Capped diff evidence<br/>filter + budget"]
    D --> A["One AI call<br/>(gateway + model)"]
    A --> U["Write usage event"]
    U --> R[("reports")]
    R --> P["Permanent page /r/:id"]
    W -. finally .-> X["Dispose workspace"]
```

## Three things that are absent by design

- **No queue.** The `report_schedules` row is the job: `next_run_at` is the
  trigger, `running` is the lock, `last_success_at` is the checkpoint,
  `last_error` is the failure record.
- **No retrieval stack.** No chunks, vectors, embeddings, or chat. One capped
  evidence budget goes into one model call.
- **No stored input.** The clone is temporary and deleted in `finally`. There
  is no retention policy because there is nothing to retain.

## Backend layout

```
backend/src/
  api/system/        health and readiness
  api/projects/      GitHub-backed project CRUD
  config/            env parsing
  db/                client, schema, migrations
  github/            discovery client + commit URLs
  git/               ephemeral workspace, log, diff caps
  evidence/          bounded evidence builder
  ai/                gateway, providers, parser, pricing
  reports/           generation, store, prompt, period,
                     schedules, scheduler, permanent page
  usage/             token and cost ledger
  shared/            errors, logger, fastify, typebox
  startup/           server composition
```

Patterns carried from v2: per-domain `routes/schemas/service/store` files,
`createXStore(client?)` factories plus a default singleton, injectable service
dependencies for tests, TypeBox-first validation, one centralized error handler,
and colocated `*.test.ts`.

## Background execution

A 60-second in-process loop claims the oldest due schedule atomically, runs it,
and moves on. Failures set `last_error` and retry in `REPORT_RETRY_DELAY_MS`.
On boot, stale `running` rows are cleared and marked interrupted. Manual runs
claim by id and return `202`.

This is correct for a single self-hosted process. A real queue is only justified
by ad-hoc runs, multiple task types, multiple replicas, or resumable progress.

## Delivery

The report is published as a stable backend-rendered page at `/r/:id`. It
requires no login. Email and chat integrations are intentionally not built yet.

## Related docs

- `data-model.md` — what is stored and why
- `ingestion-evidence.md` — clone, diff filtering, budgets
- `ai-costs.md` — gateway, models, token metering
- `scheduler.md` — cadence and claim semantics
- `api.md` — endpoints
- `operations.md` — env, Docker, reset
- `decisions.md` — ADRs
- `testing.md` — test suite and local git fixtures
