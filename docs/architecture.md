# Architecture

ShipMinutes turns a GitHub repository's history into a scheduled, plain-English
shipping report.

## Flow

```mermaid
flowchart LR
    S[Schedule] --> C[Clone]
    C --> E[Evidence]
    E --> A[AI call]
    A --> R[Report]
    R --> P[/r/:id]
```

- The schedule row is the job: `next_run_at` triggers, `running` locks, and
  `last_success_at` checkpoints.
- The clone is temporary and deleted in `finally`; only reports and commit
  metadata are stored.
- Evidence is capped before one AI call.

## Backend layout

```
backend/src/
  api/        health, projects, models
  auth/       single-user session auth
  db/         client, schema, migrations
  github/     repository discovery
  git/        clone, log, diff
  evidence/   capped evidence builder
  ai/         gateways, parser, pricing
  reports/    generation, schedules, scheduler, page
  usage/      token and cost ledger
  shared/     config, errors, logger, types
  startup/    server composition
```

## Runtime

A 60-second in-process loop claims the oldest due schedule atomically and runs it
serially. Failures set `last_error` and retry after `REPORT_RETRY_DELAY_MS`.
Stale `running` rows are cleared on boot.

## Delivery

Reports are published at `/r/:id` without login. `/api/v1` requires the
single-user session.

## Docs

- `data-model.md` — tables
- `ingestion-evidence.md` — clone and evidence caps
- `ai-costs.md` — gateways and metering
- `scheduler.md` — cadence and claim
- `api.md` — endpoints
- `auth.md` — auth settings
- `operations.md` — env and Docker
- `testing.md` — tests
