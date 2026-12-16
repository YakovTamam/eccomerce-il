import { randomUUID } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import {
  assistantFuel,
  fuelTopups,
  platformSettings,
  stores,
} from "@/lib/db/schema";
import { withStore, type StoreTx } from "@/lib/db/with-store";
import { appOrigin, getPaymentProvider } from "@/lib/payments";
import type { PaymentEvent } from "@/lib/payments/provider";
import { usageMonth } from "@/lib/chat/service";
import {
  DEFAULT_FUEL,
  fuelConfigSchema,
  fuelCost,
  monthlyIncluded,
  readAssistantSettings,
  readFuelConfig,
  splitCharge,
  type FuelConfig,
  type Plan,
  type TokenBreakdown,
} from "./quota";

/** Fuel = pay-as-you-go by tokens for the store assistant (ADR 0033). Tenant data via withStore (RLS). */

const CONFIG_KEY = "assistant_fuel";

export async function getFuelConfig(db: Db = getDb()): Promise<FuelConfig> {
  const [row] = await db
    .select({ value: platformSettings.value })
    .from(platformSettings)
    .where(eq(platformSettings.key, CONFIG_KEY));
  return row ? readFuelConfig(row.value) : DEFAULT_FUEL;
}

export async function setFuelConfig(
  adminId: string,
  input: unknown,
  db: Db = getDb(),
) {
  const cfg = fuelConfigSchema.parse(input);
  await db
    .insert(platformSettings)
    .values({ key: CONFIG_KEY, value: cfg, updatedBy: adminId })
    .onConflictDoUpdate({
      target: platformSettings.key,
      set: { value: cfg, updatedBy: adminId, updatedAt: new Date() },
    });
  return cfg;
}

export type FuelStatus = {
  plan: Plan;
  storeName: string;
  /** Monthly fuel included in the plan (or the store's override). */
  included: number;
  includedUsed: number;
  includedLeft: number;
  /** Prepaid balance (top-ups + adjustments − usage beyond the monthly fuel). May dip below 0. */
  wallet: number;
  available: number;
  canStart: boolean;
  /** Everything charged this month (monthly fuel + wallet). */
  spentThisMonth: number;
  override: number | null;
  config: FuelConfig;
};

async function statusIn(
  tx: StoreTx,
  storeId: string,
  cfg: FuelConfig,
): Promise<FuelStatus> {
  const [s] = await tx
    .select({ plan: stores.plan, settings: stores.settings, name: stores.name })
    .from(stores)
    .where(eq(stores.id, storeId));
  const month = usageMonth();
  const [sums] = await tx
    .select({
      wallet: sql<number>`coalesce(sum(${assistantFuel.amountAgorot}), 0)::int`,
      includedUsed: sql<number>`coalesce(sum(${assistantFuel.includedAgorot}) filter (where ${assistantFuel.month} = ${month}), 0)::int`,
      walletSpent: sql<number>`coalesce(-sum(${assistantFuel.amountAgorot}) filter (where ${assistantFuel.month} = ${month} and ${assistantFuel.kind} = 'usage'), 0)::int`,
    })
    .from(assistantFuel);
  const included = monthlyIncluded(s.plan, s.settings, cfg);
  const includedLeft = Math.max(0, included - sums.includedUsed);
  const available = includedLeft + sums.wallet;
  return {
    plan: s.plan,
    storeName: s.name,
    included,
    includedUsed: sums.includedUsed,
    includedLeft,
    wallet: sums.wallet,
    available,
    canStart: available >= Math.max(1, cfg.minToStart),
    spentThisMonth: sums.includedUsed + sums.walletSpent,
    override: readAssistantSettings(s.settings).monthlyFuelAgorot ?? null,
    config: cfg,
  };
}

export async function fuelStatus(storeId: string, db?: Db) {
  const cfg = await getFuelConfig(db ?? getDb());
  return withStore(storeId, (tx) => statusIn(tx, storeId, cfg), db);
}

/** Charges one answer by its tokens: the monthly fuel first, then the wallet. Idempotent per message. */
export async function chargeAnswer(
  storeId: string,
  messageId: string,
  tokens: TokenBreakdown,
  db?: Db,
) {
  const cfg = await getFuelConfig(db ?? getDb());
  return withStore(
    storeId,
    async (tx) => {
      // one charge at a time per store, so two answers can't both spend the same monthly fuel
      await tx.execute(
        sql`select pg_advisory_xact_lock(hashtext(${`fuel:${storeId}`}))`,
      );
      const st = await statusIn(tx, storeId, cfg);
      const cost = fuelCost(tokens, cfg.rates);
      const part = splitCharge(cost, st.includedLeft);
      await tx
        .insert(assistantFuel)
        .values({
          storeId,
          kind: "usage",
          amountAgorot: -part.wallet,
          includedAgorot: part.included,
          month: usageMonth(),
          tokens,
          ref: messageId,
        })
        .onConflictDoNothing();
      return { cost, ...part };
    },
    db,
  );
}

/** Platform admin: add (or take back) fuel by hand, e.g. a trial gift. */
export async function adjustFuel(
  adminId: string,
  storeId: string,
  amountAgorot: number,
  note: string,
  db?: Db,
) {
  if (
    !Number.isInteger(amountAgorot) ||
    amountAgorot === 0 ||
    Math.abs(amountAgorot) > 10_000_000
  )
    throw new Error("סכום לא תקין");
  await withStore(
    storeId,
    (tx) =>
      tx.insert(assistantFuel).values({
        storeId,
        kind: "adjust",
        amountAgorot,
        month: usageMonth(),
        ref: randomUUID(),
        note: `${note.trim().slice(0, 200) || "התאמה ידנית"} (${adminId})`,
      }),
    db,
  );
}

export async function recentFuelEvents(storeId: string, limit = 8, db?: Db) {
  return withStore(
    storeId,
    (tx) =>
      tx
        .select({
          kind: assistantFuel.kind,
          amountAgorot: assistantFuel.amountAgorot,
          createdAt: assistantFuel.createdAt,
        })
        .from(assistantFuel)
        .where(inArray(assistantFuel.kind, ["topup", "adjust"]))
        .orderBy(desc(assistantFuel.createdAt))
        .limit(limit),
    db,
  );
}

// ── top-ups on the platform's payment page ───────────────────────────────────

export const fuelRef = (storeId: string, topupId: string) =>
  `fuel:${storeId}:${topupId}`;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
export function parseFuelRef(ref: string) {
  const [p, storeId, topupId, ...rest] = ref.split(":");
  if (
    p !== "fuel" ||
    rest.length ||
    !UUID.test(storeId ?? "") ||
    !UUID.test(topupId ?? "")
  )
    return null;
  return { storeId, topupId };
}

export class FuelError extends Error {}

/** Starts a purchase of one of the configured packages; returns the hosted payment page URL. */
export async function startTopup(
  storeId: string,
  user: { id: string; email: string; name: string },
  amountAgorot: number,
  db?: Db,
) {
  const cfg = await getFuelConfig(db ?? getDb());
  if (!cfg.packages.includes(amountAgorot))
    throw new FuelError("חבילה לא קיימת");
  let provider;
  try {
    provider = getPaymentProvider();
  } catch {
    throw new FuelError("רכישת דלק עוד לא זמינה. פנו לצוות איקומרס.ישראל.");
  }
  const [t] = await withStore(
    storeId,
    (tx) =>
      tx
        .insert(fuelTopups)
        .values({
          storeId,
          amountAgorot,
          provider: provider.name,
          createdBy: user.id,
        })
        .returning(),
    db,
  );
  const page = `${appOrigin()}/stores/${storeId}/assistant`;
  const { url, providerRef } = await provider.createHostedPayment({
    orderId: fuelRef(storeId, t.id),
    amountAgorot,
    customer: { name: user.name, email: user.email },
    successUrl: `${page}?fuel=paid`,
    cancelUrl: `${page}?fuel=cancelled`,
    webhookUrl: `${appOrigin()}/api/webhooks/payments/${provider.name}`,
  });
  await withStore(
    storeId,
    (tx) =>
      tx.update(fuelTopups).set({ providerRef }).where(eq(fuelTopups.id, t.id)),
    db,
  );
  return url;
}

/** Applies a verified payment event for a fuel top-up. Idempotent; the amount must match exactly. */
export async function processFuelPayment(
  providerName: string,
  event: PaymentEvent,
  db?: Db,
): Promise<
  | { status: "paid"; storeId: string }
  | {
      status:
        "duplicate" | "invalid_ref" | "amount_mismatch" | "payment_failed";
    }
> {
  const ref = parseFuelRef(event.orderId);
  if (!ref) return { status: "invalid_ref" };
  return withStore(
    ref.storeId,
    async (tx) => {
      const [t] = await tx
        .select()
        .from(fuelTopups)
        .where(
          and(
            eq(fuelTopups.id, ref.topupId),
            eq(fuelTopups.provider, providerName),
          ),
        )
        .for("update");
      if (!t) return { status: "invalid_ref" as const };
      if (t.status === "paid") return { status: "duplicate" as const };
      if (event.status === "failed" || event.amountAgorot !== t.amountAgorot) {
        await tx
          .update(fuelTopups)
          .set({ status: "failed" })
          .where(eq(fuelTopups.id, t.id));
        return {
          status:
            event.status === "failed"
              ? ("payment_failed" as const)
              : ("amount_mismatch" as const),
        };
      }
      await tx
        .update(fuelTopups)
        .set({
          status: "paid",
          paidAt: new Date(),
          providerRef: event.providerRef,
        })
        .where(eq(fuelTopups.id, t.id));
      await tx
        .insert(assistantFuel)
        .values({
          storeId: ref.storeId,
          kind: "topup",
          amountAgorot: t.amountAgorot,
          month: usageMonth(),
          ref: t.id,
        })
        .onConflictDoNothing();
      return { status: "paid" as const, storeId: ref.storeId };
    },
    db,
  );
}
