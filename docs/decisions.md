# Decisions

## ADR-1 — Reports only, no chat

A founder wants a push digest of what shipped. Chat is a pull experience and
dragged in retrieval, embeddings, vectors, and a second product identity.

Consequence: no chat tables, no RAG, no MCP/CLI path. A grounded "Watch" section
keeps the door open for planning without building PM features.

## ADR-2 — Ephemeral clone, no stored code

Source code is read from a temporary blobless clone and deleted in `finally`.
Postgres holds reports and metadata only.

Consequence: no retention policy, no code database, no vector store.

## ADR-3 — Schedule row is the job

`report_schedules` carries trigger, lock, checkpoint, and error state. A 60s
in-process loop claims with an atomic update and runs serially.

Consequence: no jobs table, no Redis, no worker container. Add a real queue only
for ad-hoc runs, multiple task types, multiple replicas, or resumable progress.

## ADR-4 — Snapshots only

Each report embeds the commit metadata it used. There is no `commits` table.

Consequence: small duplication across overlapping reports, but self-contained
audit and one less table. Add a commits table only when a cross-report feature
needs it.

## ADR-5 — Gateway with per-schedule model

One gateway interface; OpenRouter is the default adapter, with Anthropic and
Ollama available. Model is chosen per schedule, with env fallback.

Consequence: no global AI settings table, no provider catalog in the database,
no four-protocol router. Reports store the resolved gateway/model used.

## ADR-6 — Diff evidence, one synthesis

Commit messages are hints. A bounded, filtered diff is the evidence.
Deterministic extraction, one model call, hard caps.

Consequence: input size is bounded regardless of repository size. No per-commit
LLM digestion and no verification pass in v1.

## ADR-7 — Usage written before the report

Usage events are appended immediately after the model call, before the report
row. A crash cannot hide spend.

Consequence: `usage_events.report_id` is nullable and has no foreign key.

## ADR-8 — Copy v2 patterns, reset schema

The backend copies v2's proven module patterns and test style, then prunes. The
schema is rebuilt as a single migration instead of replaying 40 migrations.

## ADR-9 — Permanent page as v1 delivery

Nontechnical founders will not log in to read a digest. The backend renders a
stable, login-free page at `/r/:id`. Email and other transports are deferred.

## ADR-10 — Calendar label, watermark query

The report label is the last completed local day or week: what the buyer bought.
The git query is everything since `last_success_at`: the watermark. They only
disagree when a run is late, and the watermark makes that harmless. A commit at
23:58 Sunday is caught by the next run, and a failed run is caught up rather than
dropped. The checkpoint advances to the run time, never to the label end, so the
watermark cannot regress. We never anchor on the last commit time: that would tie
report length to repo activity and unhook delivery from the cadence.

## ADR-11 — Empty reports name their scope

An empty digest says what was looked at: commits scanned, files touched, and
nothing reviewable. Commits whose diff is entirely excluded (lockfiles,
generated files) are not reviewable evidence and do not trigger a model call.
