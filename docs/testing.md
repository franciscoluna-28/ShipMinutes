# Testing

## Commands

```bash
npm run typecheck
npm test
npm run build
npm run sample
npm --prefix backend run sample:seed
```

`npm run check` runs typecheck + tests. Frontend: `npm --prefix frontend run
typecheck` and `npm --prefix frontend run build`.

## Coverage

- Health, 404, validation, and the auth guard
- GitHub discovery and project services
- Git clone, log, diff caps, disposal, and sweep
- Evidence budgeting, truncation, and snapshots
- Report periods, prompt, parsing, pricing, and usage order
- Schedules: next-run, claim, retry, budget, run-now, recovery
- Argon2 passwords and session tokens

## Local git fixtures

Git tests create temporary repositories with `git init`, commit files, and clone
through `file://` URLs. They need no network and no GitHub token.

## Smoke test

```bash
docker compose up -d --build

# log in and keep the cookie
curl -s -c /tmp/sm.txt -X POST localhost:4000/api/v1/auth/login \
  -H 'content-type: application/json' \
  -d '{"user":"admin","password":"change-me"}'

# connect a public repo
curl -s -b /tmp/sm.txt -X POST localhost:4000/api/v1/projects \
  -H 'content-type: application/json' \
  -d '{"owner":"octocat","repo":"Hello-World"}'

# create a schedule and run it now
curl -s -b /tmp/sm.txt -X POST localhost:4000/api/v1/reports/schedules \
  -H 'content-type: application/json' \
  -d '{"projectId":"<id>","branch":"master","cadence":"daily"}'
curl -s -b /tmp/sm.txt -X POST localhost:4000/api/v1/reports/schedules/<schedule-id>/run \
  -H 'content-type: application/json' -d '{}'
```

Open `/api/v1/reports`, `/api/v1/reports/schedules`, and `/r/<report-id>`. A quiet
repository produces a "No meaningful changes shipped in this period." report
without a model call.
