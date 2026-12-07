# Backend Rules

ShipMinutes is a reports-only backend. No chat, no retrieval, no stored code.

## Commands

- `npm run dev` — tsx watch on `src/main.ts`
- `npm run typecheck` — `tsc --noEmit`
- `npm test` — vitest run
- `npm run build` / `npm run build:docker` — esbuild bundle to `dist`
- `npm run db:generate` — drizzle-kit generate
- `npm run db:migrate` — apply migrations
- `npm run db:reset` — destructive local reset

## Structure

```
src/
  api/system/      health + readiness
  api/projects/    GitHub-backed project CRUD
  auth/            env-configured single-user session auth
  github/          discovery client + commit URLs
  git/             ephemeral workspace, log reader, diff caps
  evidence/        bounded evidence builder
  ai/              gateway, providers, parser, pricing
  reports/         generation, store, prompt, period,
                   schedules, scheduler, permanent page
  usage/           token and cost ledger
  db/              client, schema, migrations
  shared/          config/env, errors, logger, fastify types, typebox
  startup/         create-server, register-routes
```

Add domains as `api/<domain>/{routes,schemas,services,store}.ts` with colocated
tests. Routes stay thin; business logic lives in services; stores own DB access.
Use `createXStore(client?)` factories plus a default singleton. Use the `@/`
import alias.

## Constraints

- No chat, RAG, embeddings, vectors, pgvector, or stored source code.
- The `report_schedules` row is the job. Do not add a jobs table or Redis.
- Claim work with an atomic `running: false -> true` update. Clear stale
  `running` rows on boot.
- Do not add a global AI settings table. Gateway/model live on the schedule with
  env fallback.
- No credentials table. Secrets come from env.
- Auth is required by default. Do not add a users/session table; the single
  credential lives in `AUTH_USER` + `AUTH_PASSWORD_HASH` (Argon2id). Protect new
  `/api/v1` routes by registering them inside the guarded plugin in
  `startup/register-routes.ts`.
- Reports are permanent. Each report embeds its source commit snapshot.
- Write `usage_events` before the `reports` row.
- Bound all model input with the report caps. Never send unbounded diffs.
- Empty periods store an honest "no meaningful changes" report without a model
  call.
- Never edit an applied migration; generate a new one.

## Route conventions

Declare schemas in the domain `schemas.ts` with `satisfies FastifySchema`, type
handlers with `TypeBoxRequest`/`TypeBoxReply`, return payloads, and throw
`httpErrors.*`. Do not catch-and-send 500s in handlers.

## Testing

Vitest, colocated `*.test.ts`. Use `buildApp()` + `app.inject()` for HTTP tests.
Inject fake stores/gateways instead of mocking the whole call path.
