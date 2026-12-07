# Scheduler

The schedule row is the job.

## Fields

- `next_run_at` — when the row becomes due.
- `running` — atomic lock.
- `last_success_at` — period checkpoint.
- `last_error` — last failure message.
- `gateway` / `model` — optional per-schedule AI override.

## Loop

`startReportScheduler()` runs in the backend after `listen()`.

- Every `REPORT_POLL_INTERVAL_MS` (default 60s), `tick()` runs.
- A `ticking` guard prevents overlap.
- Due rows are processed serially.

## Claim

```sql
update report_schedules
set running = true,
    next_run_at = <next occurrence>,
    last_error = null
where id = $1
  and running = false
  and next_run_at <= now()
returning *;
```

The conditional update is the lock. Run-now uses the same condition by id.

## Outcomes

- Success: `running = false`, `last_success_at = run time`, clear `last_error`.
- Failure: `running = false`, set `last_error`, retry after
  `REPORT_RETRY_DELAY_MS` (default 5 minutes).
- Budget failure: move `next_run_at` to the next cadence instead of retrying.

## Recovery

On startup, rows left `running` by a crash are cleared and made due immediately.
The next run covers the gap from `last_success_at`.

## Next run

`computeNextRun` uses a cron expression in the schedule timezone:

- daily: `0 <hour> * * *`
- weekly: `0 <hour> * * <dayOfWeek>`

Day of week is `0 = Sunday` … `6 = Saturday`.
