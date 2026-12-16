import { log } from "@/lib/log";
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { agentModel, defaultModel, type ModelFn } from "@/lib/chat/agent";
import type { TokenBreakdown } from "./quota";
import {
  buildStoreTools,
  INSTRUCTIONS,
  runStoreTool,
  type StoreTool,
  type StoreToolCtx,
} from "@/lib/mcp/server";
import type { AssistantChannel } from "@/lib/db/schema";

/**
 * The in-house store assistant (ADR 0032): the same store tools Claude gets over MCP, run by our own
 * tool loop for an owner/admin. The model can never approve a draft: approval is a button in the
 * dashboard or an "אישור" reply that the SERVER handles (lib/assistant/service).
 */
export const MAX_ITERATIONS = 8;
export const DEADLINE_MS = 55_000;

/** Tools the model never gets. */
const HIDDEN = new Set(["approve_draft"]);

export type HistoryItem = {
  role: "user" | "assistant";
  body: string;
  draftIds: string[];
};

export type AssistantResult = {
  text: string;
  draftIds: string[];
  usage: TokenBreakdown;
  failed: boolean;
};

/** Tokens by kind, because each kind has its own price (fuel). */
function addTokens(
  into: TokenBreakdown,
  u:
    | {
        input_tokens?: number | null;
        output_tokens?: number | null;
        cache_creation_input_tokens?: number | null;
        cache_read_input_tokens?: number | null;
      }
    | null
    | undefined,
) {
  if (!u) return into;
  into.input += u.input_tokens ?? 0;
  into.cacheWrite += u.cache_creation_input_tokens ?? 0;
  into.cacheRead += u.cache_read_input_tokens ?? 0;
  into.output += u.output_tokens ?? 0;
  return into;
}

const FORMAT: Record<AssistantChannel, string> = {
  dashboard:
    "The reply is shown in the dashboard chat: short paragraphs and simple '-' lists are fine; no tables, no headings.",
  whatsapp:
    "The reply is a WhatsApp message: plain text, short lines, '-' lists, *bold* sparingly. No markdown tables, headings or links in brackets.",
  telegram:
    "The reply is a Telegram message: plain text, short lines, '-' lists. No markdown tables or headings.",
};

function systemPrompt(o: {
  storeName: string;
  userName: string;
  channel: AssistantChannel;
}) {
  return `${INSTRUCTIONS}

You are the built-in assistant of the store "${o.storeName}" on איקומרס.ישראל, talking with ${o.userName || "the store's owner"}, who manages it.
- Always answer in Hebrew, warm and to the point. Ask a short question when a request is ambiguous.
- ${FORMAT[o.channel]}
- You CANNOT approve drafts. After creating a draft, summarize what will change in 1–4 lines and say how to approve: ${
    o.channel === "dashboard"
      ? 'with the "אישור" button under your message (or later in "טיוטות").'
      : 'by replying "אישור" here (or "ביטול" to discard), or in the dashboard under "טיוטות".'
  }
- Never invent numbers: products, prices, orders and reports come only from the tools. Show money in shekels (₪).
- Keep replies short; offer the next useful step.`;
}

/** Zod input shape → JSON schema for the Messages API (input form: defaults are optional). */
function toAnthropicTool(t: StoreTool): Anthropic.Beta.BetaTool {
  const schema = z.toJSONSchema(z.object(t.input), {
    io: "input",
    unrepresentable: "any",
  }) as Record<string, unknown>;
  delete schema.$schema;
  return {
    name: t.name,
    description: `${t.title}. ${t.description}`.slice(0, 1024),
    input_schema: schema as Anthropic.Beta.BetaTool.InputSchema,
  };
}

/** Draft ids returned by a tool result (single drafts and campaign bundles). */
export function collectDraftIds(value: unknown, into = new Set<string>()) {
  if (Array.isArray(value)) value.forEach((v) => collectDraftIds(v, into));
  else if (value && typeof value === "object")
    for (const [k, v] of Object.entries(value)) {
      if (k === "draft_id" && typeof v === "string") into.add(v);
      else collectDraftIds(v, into);
    }
  return into;
}

export async function runAssistantTurn(
  ctx: { storeId: string; userId: string },
  o: {
    storeName: string;
    userName: string;
    channel: AssistantChannel;
    history: HistoryItem[];
  },
  deps: { model?: ModelFn | null; now?: () => number } = {},
): Promise<AssistantResult> {
  const usage: TokenBreakdown = {
    input: 0,
    cacheWrite: 0,
    cacheRead: 0,
    output: 0,
  };
  const model = deps.model === undefined ? defaultModel() : deps.model;
  if (!model)
    return {
      text: "העוזר עדיין לא הופעל בשרת (חסר מפתח API). אפשר לנהל את החנות מלוח הבקרה בינתיים.",
      draftIds: [],
      usage,
      failed: true,
    };
  const now = deps.now ?? Date.now;

  const tctx: StoreToolCtx = {
    storeId: ctx.storeId,
    scopes: ["read", "write"],
    via: "assistant",
    ref: ctx.userId,
  };
  const tools = buildStoreTools(tctx).filter((t) => !HIDDEN.has(t.name));
  const byName = new Map(tools.map((t) => [t.name, t]));
  const apiTools = tools.map(toAnthropicTool);

  const messages: Anthropic.Beta.BetaMessageParam[] = [];
  for (const h of o.history) {
    if (!messages.length && h.role === "assistant") continue; // must start with the person
    const body =
      h.role === "assistant" && h.draftIds.length
        ? `${h.body}\n\n[drafts created in this message: ${h.draftIds.join(", ")}]`
        : h.body;
    const prev = messages[messages.length - 1];
    if (prev && prev.role === h.role && typeof prev.content === "string")
      prev.content = `${prev.content}\n\n${body}`; // collapse repeats (e.g. a failed reply)
    else messages.push({ role: h.role, content: body });
  }
  if (!messages.length || messages[messages.length - 1].role !== "user")
    return { text: "", draftIds: [], usage, failed: true };

  const drafts = new Set<string>();
  const started = now();
  try {
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      if (now() - started > DEADLINE_MS) throw new Error("deadline");
      const res = await model({
        model: agentModel(),
        max_tokens: 3000,
        system: systemPrompt(o),
        tools: apiTools,
        output_config: { effort: "low" },
        // tools + system are the same on every call of the loop: cache them (cheaper fuel)
        cache_control: { type: "ephemeral" },
        messages,
      });
      addTokens(usage, res.usage);
      if (res.stop_reason === "refusal") throw new Error("refusal");
      messages.push({ role: "assistant", content: res.content });
      const uses = res.content.filter(
        (b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use",
      );
      if (uses.length) {
        const results: Anthropic.Beta.BetaToolResultBlockParam[] = [];
        for (const u of uses) {
          const t = byName.get(u.name);
          const r = t
            ? await runStoreTool(tctx, t, u.input)
            : { ok: false as const, message: `unknown tool ${u.name}` };
          if (r.ok) collectDraftIds(r.data, drafts);
          results.push({
            type: "tool_result",
            tool_use_id: u.id,
            content: r.ok ? JSON.stringify(r.data) : r.message,
            ...(r.ok ? {} : { is_error: true }),
          });
        }
        messages.push({ role: "user", content: results });
        continue;
      }
      const text = res.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join("\n")
        .trim();
      if (!text) throw new Error("empty reply");
      return { text, draftIds: [...drafts], usage, failed: false };
    }
    throw new Error("too_many_iterations");
  } catch (e) {
    log.error("assistant.failed", e, { storeId: ctx.storeId });
    return {
      text: drafts.size
        ? "משהו השתבש באמצע, אבל הטיוטות שכבר הכנתי מחכות לאישור שלך."
        : "סליחה, משהו השתבש אצלי. אפשר לנסות שוב בעוד רגע.",
      draftIds: [...drafts],
      usage,
      failed: true,
    };
  }
}
