import { eq } from "drizzle-orm";
import { audit } from "@/lib/audit/log";
import { decryptSecret, encryptSecret } from "@/lib/crypto/secrets";
import type { Db } from "@/lib/db/client";
import { paymentAccounts } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { getEnv } from "@/lib/env";
import { z } from "zod";
import { CardcomPaymentProvider } from "./cardcom";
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
  if (acc && acc.status === "active") {
    return {
      own: true,
      provider: new CardcomPaymentProvider({
        terminalNumber: acc.terminalNumber,
        apiName: decryptSecret(acc.apiNameEncrypted, env),
        apiPassword: acc.apiPasswordEncrypted
          ? decryptSecret(acc.apiPasswordEncrypted, env)
          : "",
        baseUrl: getEnv(env).CARDCOM_BASE_URL,
      }),
      webhookUrl: `${origin}/api/webhooks/payments/cardcom/${storeId}`,
    };
  }
  const platform = getPaymentProvider(env);
  if (
    platform.name === "cardcom" &&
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

export const cardcomAccountSchema = z.object({
  terminalNumber: z
    .string()
    .trim()
    .regex(/^\d{3,10}$/, "מספר מסוף הוא מספר בן 3–10 ספרות"),
  apiName: z.string().trim().min(3, "נא להזין שם משתמש API").max(100),
  apiPassword: z.string().trim().max(200).optional(),
});

/** Connects (or replaces) the store's Cardcom terminal. Password kept when left empty on update. */
export async function saveCardcomAccount(
  storeId: string,
  input: z.input<typeof cardcomAccountSchema>,
  actorUserId: string,
  db?: Db,
) {
  const p = cardcomAccountSchema.parse(input);
  return withStore(
    storeId,
    async (tx) => {
      const [cur] = await tx.select().from(paymentAccounts);
      const values = {
        provider: "cardcom" as const,
        terminalNumber: p.terminalNumber,
        apiNameEncrypted: encryptSecret(p.apiName),
        apiPasswordEncrypted: p.apiPassword
          ? encryptSecret(p.apiPassword)
          : (cur?.apiPasswordEncrypted ?? null),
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
          after: {
            provider: "cardcom",
            terminal: row.terminalNumber,
            refunds: !!row.apiPasswordEncrypted,
          },
        },
      );
      return row;
    },
    db,
  );
}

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
          before: { terminal: cur.terminalNumber },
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
  return acc
    ? {
        connected: true as const,
        provider: acc.provider,
        terminalNumber: acc.terminalNumber,
        refunds: !!acc.apiPasswordEncrypted,
        status: acc.status,
      }
    : { connected: false as const };
}
