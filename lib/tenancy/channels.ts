import { and, eq } from "drizzle-orm";
import { getDb, type Db } from "@/lib/db/client";
import { stores, telegramBots, whatsappAccounts } from "@/lib/db/schema";

/**
 * Webhook → store routing (platform level, owner connection, before any store context exists).
 * Only active accounts of active stores are returned; everything after this runs inside withStore.
 */
export async function storeForWhatsAppNumber(
  phoneNumberId: string,
  db: Db = getDb(),
): Promise<string | null> {
  const [r] = await db
    .select({ storeId: whatsappAccounts.storeId })
    .from(whatsappAccounts)
    .innerJoin(stores, eq(stores.id, whatsappAccounts.storeId))
    .where(
      and(
        eq(whatsappAccounts.phoneNumberId, phoneNumberId),
        eq(whatsappAccounts.status, "active"),
        eq(stores.status, "active"),
      ),
    );
  return r?.storeId ?? null;
}

export async function telegramBotForWebhook(
  botRowId: string,
  db: Db = getDb(),
): Promise<{ storeId: string; webhookSecretEncrypted: string } | null> {
  const [r] = await db
    .select({
      storeId: telegramBots.storeId,
      webhookSecretEncrypted: telegramBots.webhookSecretEncrypted,
    })
    .from(telegramBots)
    .innerJoin(stores, eq(stores.id, telegramBots.storeId))
    .where(
      and(
        eq(telegramBots.id, botRowId),
        eq(telegramBots.status, "active"),
        eq(stores.status, "active"),
      ),
    );
  return r ?? null;
}
