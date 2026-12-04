# Data model

Four tables. No source code, no embeddings, no chat, no jobs.

## `projects`

GitHub repository identity.

`id`, `owner`, `repo`, `default_branch`, `created_at`, `updated_at`.
Unique on `(owner, repo)`.

## `report_schedules`

The schedule and the job record in one row.

`id`, `project_id`, `branch`, `cadence`, `day_of_week`, `hour_local`,
`timezone`, `enabled`, `gateway`, `model`, `next_run_at`, `running`,
`last_success_at`, `last_error`, timestamps.

- `next_run_at` — when the row becomes claimable.
- `running` — atomic lock; `false → true` on claim, cleared in success/failure.
- `last_success_at` — period checkpoint; a failed or missed run is covered by
  the next successful one.
- `gateway` / `model` — optional per-schedule override. `null` falls back to
  `AI_GATEWAY` / `AI_MODEL`, then the adapter default.
- Unique on `(project_id, branch)`.

## `reports`

The durable artifact. Stored only on success.

`id`, `project_id`, `schedule_id`, `branch`, `period_start`, `period_end`,
`content` (JSON: summary + sections), `source_commits` (JSON snapshot),
`gateway`, `model`, `input_tokens`, `output_tokens`, `estimated_cost_usd`,
`prompt_version`, `evidence_chars`, `commits_scanned`, `files_touched`,
`commits_included`, `created_at`.

`period_start` / `period_end` are the buyer-facing calendar label, not the git
window. `commits_scanned` and `files_touched` describe the watermark window, so
an empty report can say what it looked at. `commits_included` is the reviewable
count after diff filtering.

`source_commits` is a self-contained snapshot: sha, author, committed time,
message, URL, file paths, additions, deletions. It makes each report auditable
even after the clone is gone. There is no separate `commits` table.

## `usage_events`

Append-only token/cost ledger.

`id`, `project_id`, `schedule_id`, `report_id` (nullable), `stage`, `gateway`,
`model`, `input_tokens`, `output_tokens`, `estimated_cost_usd`, `created_at`.

Written immediately after the model call and before the report row, so spend is
recorded even if the process dies before persisting the report.

## Never stored

- Source code, clones, blobs, patches.
- Embeddings, vectors, retrieval indexes.
- Chat sessions or messages.
- A generic jobs table or ingestion telemetry.

## Retention

Reports and usage events are kept indefinitely. The permanent page at `/r/:id`
depends on the report row remaining.
