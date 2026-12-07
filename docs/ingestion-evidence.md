# Ingestion and evidence

Each run clones one branch into a temporary directory. The clone is deleted in
`finally`; only the report and its commit snapshot persist.

## Clone

- `--single-branch --no-checkout --filter=blob:none --shallow-since=<days>`
- `REPORT_SHALLOW_DAYS` defaults to 100 and is capped at 100.
- If the shallow clone finds no commits, retry once without `--shallow-since`.
- Private repos use `GITHUB_TOKEN` via `http.extraheader`.
- Stale directories are swept on boot.

## Window

- Query from `last_success_at` to the run time.
- First run: 24h (daily) or 7d (weekly).
- If the first window is empty, widen once to the shallow window.
- If still empty, store a scope report without calling the model.
- The calendar label is the last completed local day/week; the checkpoint is the
  run time.

## Evidence

Diffs are the evidence; commit messages are hints.

Excluded: lockfiles, generated output, dependencies, snapshots, minified files,
source maps, images, fonts, archives, and media.

Caps:

- file: 4,000 chars
- commit: 12,000 chars (`REPORT_MAX_DIFF_CHARS_PER_COMMIT`)
- total: 60,000 chars (`REPORT_MAX_EVIDENCE_CHARS`)

The evidence budget bounds commit count.

Each included commit contributes:

```
### <sha8> <date> <author>
<message>
files: +<additions> -<deletions>
<stat>
<capped patch>
```

`source_commits` stores metadata and file paths, never patches.
