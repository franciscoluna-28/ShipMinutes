# AI and costs

## Gateways

| Gateway | Transport | Default model |
|---|---|---|
| `openrouter` | OpenAI-compatible | `openai/gpt-oss-20b:free` |
| `anthropic` | Anthropic Messages | `claude-3-5-haiku-latest` |
| `ollama` | OpenAI-compatible | `llama3.2:1b` |

Model resolution: schedule `gateway`/`model` → `AI_GATEWAY` / `AI_MODEL` → the
adapter default. Reports store the resolved pair.

## One call

One `generateText` request per report:

- `system` — report writer and evidence discipline
- `prompt` — repo, branch, period, bounded evidence
- `temperature: 0.2`
- `AI_MAX_OUTPUT_TOKENS` (default 1500)
- `AI_TIMEOUT_MS` (default 120000)

The response is JSON with `summary` and `sections`. Parsing strips code fences,
validates with Zod, and normalizes citations.

## Guardrails

- diff ≤ 12,000 chars per commit
- evidence ≤ 60,000 chars
- output ≤ 1,500 tokens
- `REPORT_DAILY_TOKEN_BUDGET` per project per UTC day (0 = unlimited)

## Metering

Every successful call writes a `usage_events` row before the report: project,
schedule, report id, gateway, model, tokens, and estimated cost. Spend is
recorded even if the process dies before the report.

## Privacy

Commit messages and capped diffs are sent to the selected gateway. Source code is
not stored.
