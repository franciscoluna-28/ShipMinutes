# Scheduler

The schedule row is the job. There is no jobs table, Redis, or worker container.

## Fields that matter

- `next_run_at` — when the row becomes due.
- `running` — atomic lock (`false → true` on claim).
- `last_success_at` — period checkpoint.
- `last_error` — last failure message.
- `gateway` / `model` — optional per-schedule AI override.

## Loop

`startReportScheduler()` runs in the backend process after `listen()`.

- Every `REPORT_POLL_INTERVAL_MS` (default 60s), `tick()` runs.
- A `ticking` guard prevents overlapping ticks.
- `runDueSchedules()` processes due rows serially.

## Claim

For each due row:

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

The conditional update is the lock. A second tick or replica cannot claim the
same row. Run-now uses the same idea with `running = false` as the only
condition.

## Success and failure

- Success: `running = false`, `last_success_at = run time` (the query's end, not
  the calendar label end), `last_error = null`. The claim already advanced
  `next_run_at`.
- Normal failure: `running = false`, `last_error`, `next_run_at = now +
  REPORT_RETRY_DELAY_MS` (default 5 minutes).
- Budget failure: `next_run_at` moves to the next cadence instead of retrying
  in 5 minutes, so a blocked project does not hot-loop.

## Recovery

On startup, any row left `running` by a crash is cleared, marked interrupted,
and made due immediately. The next run covers the gap because the period starts
at `last_success_at`.

## Next run

`computeNextRun` uses a cron expression in the schedule timezone:

- daily: `0 <hour> * * *`
- weekly: `0 <hour> * * <dayOfWeek>`

Day of week is `0 = Sunday` … `6 = Saturday`.
