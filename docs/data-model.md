# Data model

Four tables. Reports and metadata only.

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
- `running` — atomic lock.
- `last_success_at` — period checkpoint.
- `gateway` / `model` — optional per-schedule override.
- Unique on `(project_id, branch)`.

## `reports`

The durable artifact, stored on success.

`id`, `project_id`, `schedule_id`, `branch`, `period_start`, `period_end`,
`content` (summary + sections), `source_commits` (snapshot), `gateway`, `model`,
`input_tokens`, `output_tokens`, `estimated_cost_usd`, `prompt_version`,
`evidence_chars`, `commits_scanned`, `files_touched`, `commits_included`,
`created_at`.

`period_start` / `period_end` are the calendar label. `commits_scanned` and
`files_touched` describe the git window. `commits_included` is the reviewable
count after filtering.

`source_commits` is a self-contained snapshot: sha, author, committed time,
message, URL, file paths, additions, deletions.

## `usage_events`

Append-only token/cost ledger.

`id`, `project_id`, `schedule_id`, `report_id` (nullable), `stage`, `gateway`,
`model`, `input_tokens`, `output_tokens`, `estimated_cost_usd`, `created_at`.

Written immediately after the model call and before the report row.

## Retention

Reports and usage events are kept indefinitely. `/r/:id` depends on the report
row remaining.
