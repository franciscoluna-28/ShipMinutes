# Ingestion and evidence

The report is grounded in a temporary git workspace. Nothing from the clone is
persisted; only the report and its commit snapshot are stored.

## Workspace

- Clone one branch into `os.tmpdir()/shipminutes/<uuid>`.
- Flags: `--single-branch --no-checkout --filter=blob:none --shallow-since=...`.
- Shallow window: `REPORT_SHALLOW_DAYS` (default 100, hard max 100).
- If the shallow clone fails (e.g. the repository has no commits inside the
  window), retry once without `--shallow-since` using the same blobless clone.
  This keeps quiet repositories working without storing code.
- Private repos authenticate with `GITHUB_TOKEN` via `http.extraheader`.
- `dispose()` removes the directory in `finally`; `sweep()` clears stale dirs on
  boot.

## Commit window

`git log --since --until` reads commits newest-first. The query window starts at
`last_success_at` (the watermark) and ends at the claimed run time. The calendar
label stored on the report is the last completed local day or week and is
independent of this window.

First run (`last_success_at` is null):

- daily cadence → now − 24h
- weekly cadence → now − 7d

If the first window has zero commits, widen the query once to the shallow window
(100d). If still zero, store an honest scope report instead of inventing activity.

Manual runs use the same rule. The checkpoint advances to the run time, never to
the label end, so the next run resumes at the watermark.

`commits_scanned` is the raw count in the window. `files_touched` is the distinct
non-excluded path count from one `git log --name-only` pass. Commits whose diff is
entirely excluded are dropped, so `commits_included` can be zero even when
`commits_scanned` is not.

## Diffs are evidence

Commit messages are hints; diffs are evidence. The prompt says to trust the diff
when they disagree.

Filters run twice: git pathspecs skip files before diffing, and parsing skips
them again.

Excluded: lockfiles (`*.lock`, `package-lock.json`, `yarn.lock`, `bun.lockb`),
`dist/`, `build/`, `out/`, `vendor/`, `node_modules/`, `.next/`,
`coverage/`, `__snapshots__/`, `*.snap`, minified files, source maps, images,
fonts, archives, and media.

Caps:

- per file: 4,000 chars
- per commit: 12,000 chars (`REPORT_MAX_DIFF_CHARS_PER_COMMIT`)
- whole evidence budget: 60,000 chars (`REPORT_MAX_EVIDENCE_CHARS`)
- commit count: uncapped for MVP; the evidence budget is the bound

Within a commit, file sections are ordered by churn so the meaningful change
survives. When the global budget is exhausted, remaining commits are dropped and
the evidence is marked truncated.

## Evidence block

Each included commit produces:

```
### <sha8> <date> <author>
<message>
files: +<additions> -<deletions>
<stat>
<capped patch>
```

`source_commits` stores sha, author, committed time, message, URL, changed file
paths, and +/-, but never the patch.

## What is never stored

Source code, blobs, full patches, or the clone. Reports and their snapshots are
the durable artifacts.
