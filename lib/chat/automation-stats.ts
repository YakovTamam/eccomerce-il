import { sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import { withStore } from "@/lib/db/with-store";
import type { ChatDepartment, ResolvedBy } from "@/lib/db/schema";

/**
 * "Rules vs AI" automation numbers (ADR 0025), from the tags on outbound replies in chat_messages.
 * Store numbers go through withStore (RLS). Platform numbers use the owner connection and return
 * aggregates only (ADR 0007) — callers must be gated by requirePlatformAdmin().
 */

const TZ = "Asia/Jerusalem";
export const AUTOMATION_DAYS = 30;

/**
 * ESTIMATED AI cost, in agorot per million tokens. One place to change it; override with env
 * AI_COST_INPUT_AGOROT_PER_MTOK / AI_COST_OUTPUT_AGOROT_PER_MTOK. Shown only to the platform admin,
 * always labelled as an estimate (real billing is on the Anthropic console).
 */
export function aiCostRates(
  env: Record<string, string | undefined> = process.env,
) {
  const n = (v: string | undefined, d: number) => {
    const x = Number(v);
    return Number.isInteger(x) && x >= 0 ? x : d;
  };
  return {
    inputPerMTok: n(env.AI_COST_INPUT_AGOROT_PER_MTOK, 1_800),
    outputPerMTok: n(env.AI_COST_OUTPUT_AGOROT_PER_MTOK, 9_000),
  };
}

export function estimateCostAgorot(
  inputTokens: number,
  outputTokens: number,
  rates = aiCostRates(),
): number {
  return Math.round(
    (inputTokens * rates.inputPerMTok + outputTokens * rates.outputPerMTok) /
      1_000_000,
  );
}

export type TagRow = {
  day: string; // YYYY-MM-DD, Israel time
  resolvedBy: ResolvedBy;
  department: ChatDepartment | null;
  n: number;
  inputTokens: number;
  outputTokens: number;
};

export type Split = Record<ResolvedBy, number>;
const emptySplit = (): Split => ({ rule: 0, ai: 0, human: 0 });

export type AutomationSummary = {
  totals: Split;
  total: number;
  /** Share of replies resolved without a person (rule + ai), 0–100, rounded. */
  automatedPct: number;
  days: { day: string; split: Split }[];
  departments: {
    department: ChatDepartment | "other";
    split: Split;
    total: number;
  }[];
  tokens: { input: number; output: number; costAgorot: number };
};

/** Last `days` calendar days ending today (Israel time), oldest first. */
export function dayRange(days: number, today: Date = new Date()): string[] {
  const fmt = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const end = new Date(`${fmt.format(today)}T12:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(end);
    d.setUTCDate(end.getUTCDate() - (days - 1 - i));
    return d.toISOString().slice(0, 10);
  });
}

/** Pure aggregation of tag rows (unit-tested). */
export function summarize(
  rows: TagRow[],
  days: string[],
  rates = aiCostRates(),
): AutomationSummary {
  const totals = emptySplit();
  const byDay = new Map(days.map((d) => [d, emptySplit()]));
  const byDept = new Map<ChatDepartment | "other", Split>();
  let input = 0;
  let output = 0;
  for (const r of rows) {
    totals[r.resolvedBy] += r.n;
    const d = byDay.get(r.day);
    if (d) d[r.resolvedBy] += r.n;
    const key = r.department ?? "other";
    const s = byDept.get(key) ?? emptySplit();
    s[r.resolvedBy] += r.n;
    byDept.set(key, s);
    input += r.inputTokens;
    output += r.outputTokens;
  }
  const total = totals.rule + totals.ai + totals.human;
  return {
    totals,
    total,
    automatedPct: total
      ? Math.round(((totals.rule + totals.ai) / total) * 100)
      : 0,
    days: days.map((day) => ({ day, split: byDay.get(day)! })),
    departments: [...byDept.entries()]
      .map(([department, split]) => ({
        department,
        split,
        total: split.rule + split.ai + split.human,
      }))
      .sort((a, b) => b.total - a.total),
    tokens: {
      input,
      output,
      costAgorot: estimateCostAgorot(input, output, rates),
    },
  };
}

const num = (v: unknown) => Number(v ?? 0);

function tagRowsSql(days: number, storeId?: string) {
  return sql`
    select to_char(created_at at time zone ${TZ}, 'YYYY-MM-DD') as day, resolved_by, department,
      count(*) as n, coalesce(sum(input_tokens), 0) as input_tokens, coalesce(sum(output_tokens), 0) as output_tokens
    from chat_messages
    where direction = 'out' and resolved_by is not null
      and created_at >= date_trunc('day', now() at time zone ${TZ}) at time zone ${TZ} - make_interval(days => ${days - 1})
      ${storeId ? sql`and store_id = ${storeId}` : sql``}
    group by 1, 2, 3`;
}

type RawTag = {
  day: string;
  resolved_by: ResolvedBy;
  department: ChatDepartment | null;
  n: string;
  input_tokens: string;
  output_tokens: string;
};
const toTagRow = (x: RawTag): TagRow => ({
  day: x.day,
  resolvedBy: x.resolved_by,
  department: x.department,
  n: num(x.n),
  inputTokens: num(x.input_tokens),
  outputTokens: num(x.output_tokens),
});

export type Unrecognized = { snippet: string; n: number };

export type StoreAutomation = AutomationSummary & {
  unrecognized: Unrecognized[];
  /** Conversations with tagged replies in the period, and how many ended with an order from the chat. */
  conversations: number;
  conversationsWithOrder: number;
  /** Median seconds from a customer message to the first reply after it (bot or person), or null. */
  medianFirstReplySec: number | null;
};

/** One store, last 30 days (RLS via withStore). */
export function storeAutomation(
  storeId: string,
  db?: Db,
  days = AUTOMATION_DAYS,
): Promise<StoreAutomation> {
  return withStore(
    storeId,
    async (tx) => {
      const rows = await tx.execute<RawTag>(tagRowsSql(days));
      const since = sql`date_trunc('day', now() at time zone ${TZ}) at time zone ${TZ} - make_interval(days => ${days - 1})`;
      const unrec = await tx.execute<{ snippet: string; n: string }>(sql`
        select trigger_snippet as snippet, count(*) as n from chat_messages
        where resolved_by = 'ai' and trigger_snippet is not null and trigger_snippet <> '' and created_at >= ${since}
        group by 1 order by n desc, snippet limit 10`);
      const conv = await tx.execute<{
        conversations: string;
        with_order: string;
      }>(sql`
        select count(*) as conversations, count(*) filter (where c.state ? 'lastOrderId') as with_order
        from conversations c
        where exists (select 1 from chat_messages m where m.conversation_id = c.id and m.resolved_by is not null and m.created_at >= ${since})`);
      const reply = await tx.execute<{ median: string | null }>(sql`
        select percentile_cont(0.5) within group (order by extract(epoch from (r.created_at - i.created_at))) as median
        from chat_messages i
        join lateral (
          select o.created_at from chat_messages o
          where o.conversation_id = i.conversation_id and o.direction = 'out' and o.created_at >= i.created_at
          order by o.created_at limit 1
        ) r on true
        where i.direction = 'in' and i.created_at >= ${since}`);
      const s = summarize(rows.rows.map(toTagRow), dayRange(days));
      const median = reply.rows[0]?.median;
      return {
        ...s,
        unrecognized: unrec.rows.map((x) => ({
          snippet: x.snippet,
          n: num(x.n),
        })),
        conversations: num(conv.rows[0]?.conversations),
        conversationsWithOrder: num(conv.rows[0]?.with_order),
        medianFirstReplySec:
          median === null || median === undefined
            ? null
            : Math.round(Number(median)),
      };
    },
    db,
  );
}

export type StoreAutomationRow = {
  storeId: string;
  name: string;
  slug: string;
  split: Split;
  total: number;
  inputTokens: number;
  outputTokens: number;
  costAgorot: number;
};

/** All stores, last 30 days — aggregates only (platform admin). */
export async function platformAutomation(
  db: Db = getDb(),
  days = AUTOMATION_DAYS,
): Promise<AutomationSummary & { stores: StoreAutomationRow[] }> {
  const rates = aiCostRates();
  const [rows, per] = await Promise.all([
    db.execute<RawTag>(tagRowsSql(days)),
    db.execute<{
      store_id: string;
      name: string;
      slug: string;
      rule: string;
      ai: string;
      human: string;
      input_tokens: string;
      output_tokens: string;
    }>(sql`
      select s.id as store_id, s.name, s.slug,
        count(*) filter (where m.resolved_by = 'rule') as rule,
        count(*) filter (where m.resolved_by = 'ai') as ai,
        count(*) filter (where m.resolved_by = 'human') as human,
        coalesce(sum(m.input_tokens), 0) as input_tokens, coalesce(sum(m.output_tokens), 0) as output_tokens
      from chat_messages m join stores s on s.id = m.store_id
      where m.direction = 'out' and m.resolved_by is not null
        and m.created_at >= date_trunc('day', now() at time zone ${TZ}) at time zone ${TZ} - make_interval(days => ${days - 1})
      group by s.id, s.name, s.slug
      order by count(*) desc limit 200`),
  ]);
  return {
    ...summarize(rows.rows.map(toTagRow), dayRange(days), rates),
    stores: per.rows.map((x) => {
      const split = { rule: num(x.rule), ai: num(x.ai), human: num(x.human) };
      const inputTokens = num(x.input_tokens);
      const outputTokens = num(x.output_tokens);
      return {
        storeId: x.store_id,
        name: x.name,
        slug: x.slug,
        split,
        total: split.rule + split.ai + split.human,
        inputTokens,
        outputTokens,
        costAgorot: estimateCostAgorot(inputTokens, outputTokens, rates),
      };
    }),
  };
}
