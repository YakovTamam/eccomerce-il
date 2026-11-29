import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import {
  agentModel,
  mentionedAmounts,
  MODELS_WITH_DEFAULT_FALLBACK,
} from "@/lib/chat/agent";
import type { Db } from "@/lib/db/client";
import { categories, products, productVariants } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { createProductBulkUpdateDraft } from "@/lib/drafts/service";
import { UNITS, type UnitKey } from "./units";

/**
 * AI product descriptions (ADR 0022). Claude writes from the facts we send (name, category, unit,
 * variants, SKU, the current text) — never prices, stock, delivery or warranty claims. The result is a
 * DRAFT the owner approves (AI writes go through drafts + audit), never a direct change.
 */
export class DescribeError extends Error {}
export const MAX_PER_RUN = 20;

export type ProductFacts = {
  id: string;
  title: string;
  category: string | null;
  unit: string;
  current: string;
  variants: string[];
};

const outSchema = z.object({
  items: z.array(z.object({ id: z.string(), description: z.string() })),
});
export type Writer = (
  facts: ProductFacts[],
  storeName: string,
) => Promise<z.infer<typeof outSchema>>;

const SYSTEM = `You write product descriptions in Hebrew for an Israeli online store.
Write only from the facts given for each product. Do not invent specifications, materials, sizes,
certifications, uses or brand claims that the facts do not state. Never mention prices, discounts,
stock, delivery times, warranty or returns: the store shows those elsewhere and they change.
For each product: one or two short sentences on what it is and what it is for, then, when the facts
include them, a short Markdown bullet list of the known details (variants, unit of sale, code).
Plain, factual tone; about 40 to 120 words. Keep any correct facts from the current text.
Return one item per product id you were given, with the same id.`;

export function defaultWriter(): Writer | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  const client = new Anthropic({ timeout: 120_000, maxRetries: 1 });
  return async (facts, storeName) => {
    // A refusal is re-run server-side on a fallback model (same request, same structured output).
    const model = agentModel();
    const res = await client.beta.messages.parse({
      model,
      max_tokens: 16_000,
      ...(MODELS_WITH_DEFAULT_FALLBACK.has(model)
        ? {
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default" as const,
          }
        : {}),
      system: SYSTEM,
      output_config: { effort: "low", format: betaZodOutputFormat(outSchema) },
      messages: [
        {
          role: "user",
          content: `Store: ${storeName}\nProducts (JSON, facts only):\n${JSON.stringify(facts)}`,
        },
      ],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output)
      throw new DescribeError(
        "מודל ה-AI לא החזיר תיאורים הפעם. נסו שוב או עם פחות מוצרים.",
      );
    return res.parsed_output;
  };
}

/** Products whose description is missing or very short (the ones worth improving first). */
export async function productsNeedingDescription(
  storeId: string,
  limit = MAX_PER_RUN,
  db?: Db,
) {
  const rows = await withStore(
    storeId,
    (tx) =>
      tx
        .select({ id: products.id })
        .from(products)
        .where(
          and(
            sql`length(${products.descriptionMd}) < 80`,
            sql`${products.status} <> 'archived'`,
          ),
        )
        .orderBy(products.createdAt)
        .limit(limit),
    db,
  );
  return rows.map((r) => r.id);
}

async function facts(storeId: string, ids: string[], db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const ps = await tx
        .select({
          id: products.id,
          title: products.title,
          current: products.descriptionMd,
          unit: products.unit,
          category: categories.name,
        })
        .from(products)
        .leftJoin(categories, eq(categories.id, products.categoryId))
        .where(inArray(products.id, ids));
      const vs = await tx
        .select({
          productId: productVariants.productId,
          title: productVariants.title,
          sku: productVariants.sku,
        })
        .from(productVariants)
        .where(inArray(productVariants.productId, ids));
      return ps.map((p): ProductFacts => ({
        id: p.id,
        title: p.title,
        category: p.category,
        unit: UNITS[p.unit as UnitKey]?.label ?? "יחידה",
        current: p.current.slice(0, 1500),
        variants: vs
          .filter((v) => v.productId === p.id)
          .map((v) => (v.sku ? `${v.title} (מק"ט ${v.sku})` : v.title))
          .slice(0, 30),
      }));
    },
    db,
  );
}

/**
 * Writes descriptions for up to 20 products and returns ONE draft to approve. Output is validated:
 * unknown ids, empty/huge texts and any text mentioning a price are dropped.
 */
export async function draftDescriptions(
  storeId: string,
  storeName: string,
  userId: string,
  productIds: string[],
  o: { db?: Db; writer?: Writer | null } = {},
) {
  const ids = [...new Set(productIds)].slice(0, MAX_PER_RUN);
  if (!ids.length) throw new DescribeError("אין מוצרים שצריכים תיאור");
  const writer = o.writer === undefined ? defaultWriter() : o.writer;
  if (!writer)
    throw new DescribeError(
      "כתיבת תיאורים עם AI לא מוגדרת בשרת (חסר ANTHROPIC_API_KEY)",
    );
  const f = await facts(storeId, ids, o.db);
  const out = await writer(f, storeName);
  const known = new Set(f.map((p) => p.id));
  const seen = new Set<string>();
  const items: { productId: string; changes: { descriptionMd: string } }[] = [];
  let dropped = 0;
  for (const it of out.items) {
    const d = it.description.trim();
    if (
      !known.has(it.id) ||
      seen.has(it.id) ||
      d.length < 20 ||
      d.length > 3000 ||
      mentionedAmounts(d).size > 0
    ) {
      dropped++;
      continue;
    }
    seen.add(it.id);
    items.push({ productId: it.id, changes: { descriptionMd: d } });
  }
  if (!items.length)
    throw new DescribeError("לא התקבלו תיאורים תקינים. נסו שוב.");
  const draft = await createProductBulkUpdateDraft(
    storeId,
    { createdBy: "ai_agent", ref: userId },
    `תיאורים חדשים ל-${items.length} מוצרים (AI)`,
    items,
    o.db,
  );
  return { draftId: draft.id, count: items.length, dropped };
}
