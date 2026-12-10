# Proposal: per-store "agents", rules first, AI only at the edge (2026-12-11)

Status: in progress: infra built (2026-12-10) — tagging, rule-first router (human request + info), stats and pie charts; ADR 0025. More rules next.

## Today (code)

Every inbound WhatsApp/Telegram message goes straight to the LLM order agent (`lib/chat/agent.ts`) with tools
(search products, cart, payment link, `handoff_to_human`). Every message costs tokens.

## Target: a router in front, departments behind it

1. **Front desk (rule-based router)** — every message first: buttons/list menu, keyword + regex intents
   (order number, "סטטוס", "שעות", "משלוח", "החזרה", "נציג"), conversation state. Decides the department.
2. **Departments (rule-based handlers, read from the store's own data, 0 tokens):**
   - Orders: status by order number + phone match; cancel request → handoff.
   - Info/FAQ: hours, address, shipping prices, returns policy — from store settings/legal pages.
   - Catalog: menu of categories → products → "add to cart" buttons → payment link (prices from server).
   - Human: complaints, refunds, "נציג" → handoff + notify the business.
3. **AI order agent (tokens, only when needed):** free text the router can't classify, e.g.
   "2 חלות ועוגת שוקולד לשישי, איסוף". Same tools and guardrails as today. Daily per-store cap;
   over the cap → menu + handoff.
4. **Merchant side (store management): 0 tokens for us** — the merchant manages via Claude (MCP) on their
   own Claude subscription; drafts + approval as today. Plus rule-based jobs: low-stock alert,
   abandoned cart reminder (opt-in), daily summary.

## Measure

Per store: % of messages resolved by rules vs AI, tokens/month, handoffs. Goal for the pilot: ≥ 70% rules.

## Open questions for the founder

- WhatsApp interactive buttons/lists need Cloud API templates outside the 24h window — OK?
- Per-store AI cap (messages/day) and what happens over it.
- Order of build: router + orders/FAQ first (fast, cheap), catalog menu second.

## Dashboard: rules vs AI (founder request, 2026-12-11)

- **Card on the store home** (merchant dashboard): pie chart "נסגרו ע״י חוקים / ע״י AI / הועברו לנציג", last 30 days.
- **Click → detail page** `/stores/[id]/automation`:
  - trend per day (rules / AI / human), stacked bars
  - per department: orders, info, catalog, AI, human — count and % resolved without a human
  - AI usage: messages, tokens, estimated cost (₪), days that hit the cap
  - top unrecognized messages (what the router sent to AI) → candidates for new rules
  - efficiency: avg first-reply time, % of conversations that ended in an order
- **Platform admin**: the same numbers across all stores (tokens and cost per store).
- Needs: each conversation turn tagged with `resolved_by` (rule|ai|human) + department + tokens. Built together with the router.
- Open: show it to the merchant, or only to the platform admin? (Cost numbers are internal.)
