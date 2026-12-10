# 0025 — Rule-first chat router + "rules vs AI" tracking

Date: 2026-12-10 · Status: accepted (infrastructure; rules will grow)

## Context

Every customer chat message went to the LLM agent, even "what are your hours?". The founder wants fewer tokens and a
clear picture of who closes conversations: deterministic rules, the AI agent, or a person (proposal
`ops/dev/proposals/store-agents.md`).

## Decision

- **Tags on outbound replies.** `chat_messages` gains nullable `resolved_by` (rule|ai|human), `department`
  (orders|info|catalog|human|ai|other), `input_tokens`/`output_tokens` (AI turns only) and `trigger_snippet` (scrubbed
  customer text that reached the AI). Same table, so the existing RLS policy (0019) covers them. No backfill: older rows
  and system notices (order paid/status) stay untagged and are excluded from stats.
- **Router before the agent** (`lib/chat/router.ts`), in the `chat_reply` job, bot-mode conversations only:
  - `human_request` — "נציג/בן אדם/representative…" → hand off (mode=human + notify), tagged rule/human.
  - `info` — hours (`ai.hours`), address (pickup address), shipping (shipping settings, prices via `formatAgorot`),
    returns (`ai.policies`). Answers **only** when every topic asked has store data; short messages only (≤80 chars);
    anything with order intent falls through. Never mentions products or invents prices.
  - No match → LLM agent, tagged ai with token usage (input includes cache read/creation); an agent hand-off is tagged
    human. Merchant replies from the inbox are tagged human.
  - Replies still go through `sendToConversation`, so the WhatsApp 24h window and idempotency rules are unchanged.
- **Stats** (`lib/chat/automation-stats.ts`): `summarize()` is a pure aggregation (unit-tested); `storeAutomation()` via
  `withStore`; `platformAutomation()` on the owner connection, aggregates only, behind `requirePlatformAdmin()`.
  30 days in Israel time, daily series, per department, top unrecognised snippets, median first-reply time, % of
  conversations with an order (`conversations.state.lastOrderId`).
- **Cost is an estimate**: `aiCostRates()` (agorot per million tokens, env `AI_COST_INPUT_AGOROT_PER_MTOK` /
  `AI_COST_OUTPUT_AGOROT_PER_MTOK`). Shown to the platform admin only, labelled as an estimate. Merchants never see
  tokens or ₪.
- **UI**: inline-SVG donut + stacked bars (`components/charts/automation.tsx`, no chart library), teal = rules,
  violet = AI, amber = people, legend with numbers, role="img" + aria-label. Store home card → `/stores/[id]/automation`;
  admin overview card → `/admin/automation` (per-store tokens and estimated cost).

## Consequences

- New rules are one entry in `RULES` + a test. Candidates: order status by number, catalog availability from the DB.
- Snippets are scrubbed (digits → #, e-mails/links removed) but are still customer text: store-scoped, admin page
  shows no snippets.
- Migration `0030` is additive (nullable columns + index); deploy runs it automatically.
