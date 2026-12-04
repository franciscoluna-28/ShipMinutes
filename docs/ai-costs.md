# AI and costs

## Gateway

One interface, three adapters:

| Gateway | Transport | Default model |
|---|---|---|
| `openrouter` | OpenAI-compatible | `openai/gpt-oss-20b:free` |
| `anthropic` | Anthropic Messages | `claude-3-5-haiku-latest` |
| `ollama` | OpenAI-compatible | `llama3.2:1b` |

Model resolution: schedule `gateway`/`model` → `AI_GATEWAY` / `AI_MODEL` → the
adapter default. Reports store the resolved pair.

The UI should hide this behind "AI: default". It is a schedule-level Advanced
field, not a global setting.

## One call

The gateway sends one `generateText` request per report:

- `system` — report writer and evidence discipline
- `prompt` — repo, branch, period, and bounded evidence
- `temperature: 0.2`
- `maxOutputTokens` — `AI_MAX_OUTPUT_TOKENS` (default 1500)
- `timeout.totalMs` — `AI_TIMEOUT_MS` (default 120000)

The response must be a JSON object with `summary` and `sections`. Parsing strips
code fences, extracts the JSON object, validates it with Zod, and normalizes
8-character citations to full SHAs from the snapshot.

## Cost guardrails

Input is bounded before the call. There is no commit-count cap for MVP; the
evidence character budget is the bound:

- diff ≤ `REPORT_MAX_DIFF_CHARS_PER_COMMIT` (12000)
- evidence ≤ `REPORT_MAX_EVIDENCE_CHARS` (60000)
- output ≤ `AI_MAX_OUTPUT_TOKENS` (1500)

Per-project daily budget: `REPORT_DAILY_TOKEN_BUDGET` (0 = unlimited). Checked
before the call using `usage_events` for the current UTC day.

## Metering

Every successful call writes a `usage_events` row **before** the report row:

- project, schedule, report id (nullable at write time)
- gateway, model, stage
- input tokens, output tokens
- `estimated_cost_usd` from the price table (null for unknown models)

This keeps spend visible even if the process dies before the report is stored.
Per-usage billing reads the ledger.

## Privacy

Commit messages and capped diffs are sent to the chosen gateway. Nothing else
leaves the process. Reports and commit metadata are stored; source code is not.

Start with Claude/OpenRouter APIs and state this plainly in the privacy section.
Do not build E2E or regional data controls pre-seed.
