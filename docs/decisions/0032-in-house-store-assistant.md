# 0032 — In-house store assistant (no Claude subscription needed)

Date: 2026-12-16

## Context

Store management by AI was available only through Claude over MCP, which needs the owner's own
Claude plan. The founder wants the same capability from our own assistant, for owners who will
not pay for Claude: in the dashboard, on WhatsApp and on Telegram. Only on the pro and growth plans,
because we pay for the model.

## Decision

- **One tool set.** The MCP tools were split out of `createMcpServer` into `buildStoreTools(ctx)` +
  `runStoreTool` (scope check, rate limit, Zod validation, friendly errors).
  - MCP registers them as before.
  - The assistant converts the same Zod inputs to JSON schema for the Messages API.
  - The store id still never comes from tool input; for the assistant it comes from the member's session.
- **Our own tool loop** (`lib/assistant/agent.ts`), like the customer agent:
  - at most 8 iterations and a deadline;
  - Hebrew system prompt plus the MCP instructions;
  - formatting adapted per channel.
- **The model cannot approve.** `approve_draft` is not given to it.
  - Drafts it creates (`created_by = ai_agent`) are approved only by the person, with a dashboard
    button or an exact "אישור"/"ביטול" reply on WhatsApp/Telegram that the server handles.
  - Only the drafts of that member's last assistant message are affected.
- **Who:** owners and admins only (staff have limited access). Re-checked on every message.
- **Channels:** the owner writes to the store's own WhatsApp number / Telegram bot.
  - Linking uses a 6-digit one-time code from the dashboard (hashed, 15 minutes, single use,
    rate-limited), sent as "קישור 123456".
  - Linked chats go to the assistant; everyone else stays a customer.
  - Replies go through the outbox (`assistant_reply`).
- **Quota:** messages per month: basic 0, pro 500, growth 2,000. A platform admin can override it per
  store (`settings.assistant.monthlyLimit`). Failed turns don't count. Tokens are recorded per month.
- **Data:** `assistant_messages` (one thread per member across channels, text only), `assistant_links`,
  `assistant_usage`, all with RLS. Writes are audited as `ai_agent`.

## Consequences

- Same behavior and safety as Claude/MCP, without the owner needing Claude.
- Uses `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` (as the customer agent). Without a key the assistant says
  it is not enabled.
- Cost is bounded by the monthly quota; prices for upgrades are a founder decision.
