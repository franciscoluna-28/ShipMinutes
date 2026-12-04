# Testing

## Commands

```bash
npm run typecheck
npm test
npm run build
```

`npm run check` runs typecheck + tests. The frontend is covered by
`npm --prefix frontend run typecheck` and `npm --prefix frontend run build`.

## What is covered

- Health and 404 routes
- GitHub client mapping and error translation
- Project service normalization and 404s
- Route validation (UUIDs, pagination, gateway)
- Diff filtering, exclusions, caps, and hashing
- Git log windows and local-repo clone/diff/dispose/sweep
- Evidence budgeting, truncation, and snapshots
- Report period rules (daily/weekly first run, long-gap cap)
- Report prompt and evidence sanitization
- Report payload parsing and citation normalization
- AI gateway parsing, usage, and provider failures
- Pricing and cost estimates
- Report page rendering and HTML escaping
- Report generation order (usage written before report)
- First-run widening and zero-commit reports
- Daily budget refusal
- Schedule validation, next-run calculation, claim/success/failure,
  retry timing, budget timing, run-now conflict, and recovery

## Local git fixtures

Git tests create temporary repositories with `git init`, commit files, and clone
through `file://` URLs. They need no network and no GitHub token.

## Live smoke test

```bash
docker compose up -d --build
# connect a public repo
curl -s -X POST localhost:4000/api/v1/projects \
  -H 'content-type: application/json' \
  -d '{"owner":"octocat","repo":"Hello-World"}'
# create a schedule (use the project id from the response)
curl -s -X POST localhost:4000/api/v1/reports/schedules \
  -H 'content-type: application/json' \
  -d '{"projectId":"<id>","branch":"master","cadence":"daily"}'
# run it now
curl -s -X POST localhost:4000/api/v1/reports/schedules/<schedule-id>/run \
  -H 'content-type: application/json' -d '{}'
```

Then open `/api/v1/reports`, `/api/v1/reports/schedules`, and
`/r/<report-id>`.

A quiet repository produces a "No meaningful changes shipped in this period."
report without calling the model, so this smoke test works without an AI key.
