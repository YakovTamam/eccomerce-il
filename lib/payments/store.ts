import { eq } from "drizzle-orm";
import { audit } from "@/lib/audit/log";
import { decryptSecret, encryptSecret } from "@/lib/crypto/secrets";
import type { Db } from "@/lib/db/client";
import { paymentAccounts } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { getEnv } from "@/lib/env";
import { providerDef } from "./registry";
import { appOrigin, getPaymentProvider } from "./index";
import type { PaymentProvider } from "./provider";

/**
 * Which terminal takes a store's payments (ADR 0013):
 * 1. the store's own Cardcom terminal (money goes straight to the business), else
 * 2. the platform-level provider from the environment: the mock (demo/dev), or a shared platform
 *    Cardcom terminal only when ALLOW_PLATFORM_TERMINAL=1 (money would reach the platform's account).
 */
export class PaymentsNotConfigured extends Error {
  constructor() {
    super("החנות עוד לא חיברה מסוף סליקה, ולכן אי אפשר לשלם כרגע.");
  }
}

export type ResolvedProvider = {
  provider: PaymentProvider;
  webhookUrl: string;
  own: boolean;
};

type AccountRow = typeof paymentAccounts.$inferSelect;

/** Decrypted credentials of a stored account (legacy Cardcom columns supported). */
function readCredentials(
  acc: AccountRow,
  env: Record<string, string | undefined>,
): Record<string, string> {
  if (acc.credentialsEncrypted)
    return JSON.parse(decryptSecret(acc.credentialsEncrypted, env));
  return {
    terminalNumber: acc.terminalNumber ?? acc.publicRef,
    apiName: acc.apiNameEncrypted
      ? decryptSecret(acc.apiNameEncrypted, env)
      : "",
    apiPassword: acc.apiPasswordEncrypted
      ? decryptSecret(acc.apiPasswordEncrypted, env)
      : "",
  };
}

export async function getStorePaymentProvider(
  storeId: string,
  db?: Db,
  env: Record<string, string | undefined> = process.env,
): Promise<ResolvedProvider> {
  const acc = await withStore(
    storeId,
    async (tx) => (await tx.select().from(paymentAccounts))[0] ?? null,
    db,
  );
  const origin = appOrigin(env);
  const def = acc && acc.status === "active" ? providerDef(acc.provider) : null;
  if (acc && def) {
    return {
      own: true,
      provider: def.create(readCredentials(acc, env), getEnv(env)),
      webhookUrl: `${origin}/api/webhooks/payments/${def.id}/${storeId}`,
    };
  }
  const platform = getPaymentProvider(env);
  if (
    platform.name !== "mock" &&
    env.NODE_ENV === "production" &&
    env.ALLOW_PLATFORM_TERMINAL !== "1"
  )
    throw new PaymentsNotConfigured();
  return {
    own: false,
    provider: platform,
    webhookUrl: `${origin}/api/webhooks/payments/${platform.name}`,
  };
}

/** Can this store take card payments right now (own terminal, or the dev/demo platform provider)? */
export async function cardPaymentsAvailable(
  storeId: string,
  db?: Db,
  env: Record<string, string | undefined> = process.env,
): Promise<boolean> {
  try {
    await getStorePaymentProvider(storeId, db, env);
    return true;
  } catch (e) {
    if (e instanceof PaymentsNotConfigured) return false;
    throw e;
  }
}

export class PaymentAccountError extends Error {}

/**
 * Connects (or replaces) the store's payment account with any registry provider.
 * Secret fields left empty keep their saved value when updating the same provider.
 */
export async function savePaymentAccount(
  storeId: string,
  providerId: string,
  input: Record<string, string | undefined>,
  actorUserId: string,
  db?: Db,
) {
  const def = providerDef(providerId);
  if (!def) throw new PaymentAccountError("ספק סליקה לא מוכר");
  return withStore(
    storeId,
    async (tx) => {
      const [cur] = await tx.select().from(paymentAccounts);
      const prev =
        cur && cur.provider === def.id ? readCredentials(cur, process.env) : {};
      const merged: Record<string, string> = {};
      for (const f of def.fields) {
        const v = (input[f.name] ?? "").trim();
        merged[f.name] = v === "" && f.secret ? (prev[f.name] ?? "") : v;
      }
      const creds = def.schema.parse(merged);
      const values = {
        provider: def.id,
        publicRef: def.publicRef(creds),
        credentialsEncrypted: encryptSecret(JSON.stringify(creds)),
        terminalNumber: null,
        apiNameEncrypted: null,
        apiPasswordEncrypted: null,
        status: "active" as const,
        updatedAt: new Date(),
      };
      const [row] = cur
        ? await tx
            .update(paymentAccounts)
            .set(values)
            .where(eq(paymentAccounts.id, cur.id))
            .returning()
        : await tx
            .insert(paymentAccounts)
            .values({ storeId, ...values })
            .returning();
      await audit(
        tx,
        storeId,
        { type: "user", id: actorUserId },
        {
          action: cur
            ? "payments.terminal_update"
            : "payments.terminal_connect",
          entity: "payment_account",
          entityId: row.id,
          before: cur
            ? { provider: cur.provider, ref: cur.publicRef }
            : undefined,
          after: {
            provider: def.id,
            ref: row.publicRef,
            refunds: def.canRefund(creds),
          },
        },
      );
      return row;
    },
    db,
  );
}

/** Cardcom shortcut (kept for callers/tests written before the registry). */
export const saveCardcomAccount = (
  storeId: string,
  input: { terminalNumber: string; apiName: string; apiPassword?: string },
  actorUserId: string,
  db?: Db,
) => savePaymentAccount(storeId, "cardcom", input, actorUserId, db);

export async function disconnectPaymentAccount(
  storeId: string,
  actorUserId: string,
  db?: Db,
) {
  await withStore(
    storeId,
    async (tx) => {
      const [cur] = await tx.select().from(paymentAccounts);
      if (!cur) return;
      await tx.delete(paymentAccounts).where(eq(paymentAccounts.id, cur.id));
      await audit(
        tx,
        storeId,
        { type: "user", id: actorUserId },
        {
          action: "payments.terminal_disconnect",
          entity: "payment_account",
          entityId: cur.id,
          before: { provider: cur.provider, ref: cur.publicRef },
        },
      );
    },
    db,
  );
}

/** Safe to show in the dashboard: no credentials. */
export async function paymentAccountStatus(storeId: string, db?: Db) {
  const acc = await withStore(
    storeId,
    async (tx) => (await tx.select().from(paymentAccounts))[0] ?? null,
    db,
  );
  const def = acc ? providerDef(acc.provider) : null;
  if (!acc || !def) return { connected: false as const };
  let refunds = false;
  try {
    refunds = def.canRefund(readCredentials(acc, process.env));
  } catch {
    // key rotated / unreadable: shown as connected without refunds; reconnecting fixes it
  }
  return {
    connected: true as const,
    provider: def.id,
    providerLabel: def.label,
    publicRefLabel: def.publicRefLabel,
    publicRef: acc.publicRef,
    terminalNumber: acc.publicRef,
    refunds,
    status: acc.status,
  };
}
