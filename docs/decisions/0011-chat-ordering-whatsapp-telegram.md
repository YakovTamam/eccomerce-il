# 0011 — Chat ordering on WhatsApp and Telegram (Phase 6)

## Context

The spec (§8) defines WhatsApp ordering with an AI agent. The founder also asked for Telegram, with
everything landing in one place. Hard rules: verify every webhook before processing, idempotency, the agent
never invents products or prices, AI writes are audited, tokens encrypted at rest.

## Decisions

- **One conversation model for all channels** instead of the spec's `whatsapp_conversations/messages`:
  `conversations` (channel + external thread id), `chat_messages` (namespaced provider ids, unique per store →
  idempotent webhooks), `message_usage` (per month/channel/category), `telegram_bots`. All under RLS
  (migrations 0018–0019). The dashboard has one inbox for both channels.
- **Webhooks**: WhatsApp checks `X-Hub-Signature-256` (HMAC of the raw body with the App Secret) before
  parsing; Telegram checks `X-Telegram-Bot-Api-Secret-Token` against a random per-bot secret set in
  `setWebhook` (constant-time). Store routing (`phone_number_id` / bot row id) is a platform lookup; all
  later work runs inside `withStore`. Messages are stored and the reply is queued in the same transaction;
  the outbox runs right after the 200 (`after()`), with the cron as a safety net. Several quick messages are
  answered once (only the latest message's job runs the agent).
- **Agent**: Messages API with a manual tool loop (`lib/chat/agent.ts`), model `claude-opus-5-5`
  (`ANTHROPIC_MODEL` overrides), effort `low` for chat latency, server-side refusal fallback. Only the spec's
  tools (search, product, cart edits, discount, fulfillment, checkout link, order status of the same phone,
  hand-off), each validated with Zod; the store comes from the conversation, never from the model. Limits:
  6 iterations, 45s, 15 AI replies per conversation per 5 minutes. Any failure, refusal, timeout or missing
  API key hands the conversation to a person with an apology.
- **Price guard**: every ₪ amount in a reply must have come from a tool result or the server's cart this turn;
  otherwise the model is asked once to rewrite, and if it still invents, a safe server text is sent instead.
- **Checkout from chat**: `create_checkout_link` creates a `pending_payment` order with channel
  `whatsapp`/`telegram` and the hosted payment page link (card data never in chat). Telegram has no phone
  number by default, so the agent asks the customer to share it with Telegram's contact button (only the
  sender's own contact is accepted). Payment → confirmation message in the same chat; status changes →
  chat updates (utility messages).
- **Hand-off**: the conversation switches to `human` (AI silent), staff are e-mailed, and they answer from
  the inbox; a staff reply also switches the conversation to human. They can hand it back to the agent.
- **WhatsApp 24h window**: free-form messages only within 24h of the customer's last message; outside it the
  message is stored as `skipped` (template messages are not configured in the MVP).
- **Transport**: `CHAT_TRANSPORT=log` (default outside production) stores outbound messages without sending,
  which powers the dev simulator (`/api/dev/chat-simulator`, provider-format, signed) and tests.

## Consequences / open

- Telegram is outside the original MVP scope; added at the founder's request.
- Not yet: WhatsApp template messages (order updates outside 24h, marketing to opted-in customers),
  delivery/read receipts, media messages (images are acknowledged as text placeholders), an agent eval set.
- MCP: `get_chat_stats` (spec's `get_whatsapp_stats`, covering both channels).
