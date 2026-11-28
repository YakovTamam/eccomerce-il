import { decryptSecret } from "@/lib/crypto/secrets";
import { telegramBots, whatsappAccounts } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";

/** Where the simulator should deliver for a store (its WhatsApp number / Telegram bot). */
export async function simulatorTarget(
  storeId: string,
  channel: "whatsapp" | "telegram",
) {
  return withStore(storeId, async (tx) => {
    if (channel === "whatsapp") {
      const [a] = await tx.select().from(whatsappAccounts);
      if (!a || a.status !== "active")
        return {
          error: "לחנות אין חשבון וואטסאפ פעיל (מגדירים בפאנל הניהול)",
        } as const;
      const appSecret = process.env.WHATSAPP_APP_SECRET;
      if (!appSecret) return { error: "חסר WHATSAPP_APP_SECRET בשרת" } as const;
      return { channel, phoneNumberId: a.phoneNumberId, appSecret } as const;
    }
    const [b] = await tx.select().from(telegramBots);
    if (!b || b.status !== "active")
      return { error: "לא חובר בוט טלגרם" } as const;
    return {
      channel,
      botId: b.id,
      secret: decryptSecret(b.webhookSecretEncrypted),
    } as const;
  });
}
