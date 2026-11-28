import { telegramBots, whatsappAccounts } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import type { Db } from "@/lib/db/client";

/** Which chat channels a store can receive on, with public display info only (no tokens). */
export function channelStatus(storeId: string, db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const [wa] = await tx
        .select({
          displayPhone: whatsappAccounts.displayPhone,
          status: whatsappAccounts.status,
        })
        .from(whatsappAccounts);
      const [tg] = await tx
        .select({
          username: telegramBots.username,
          status: telegramBots.status,
        })
        .from(telegramBots);
      return { whatsapp: wa ?? null, telegram: tg ?? null };
    },
    db,
  );
}

export async function connectedChannels(storeId: string, db?: Db) {
  const s = await channelStatus(storeId, db);
  const out: ("whatsapp" | "telegram")[] = [];
  if (s.whatsapp?.status === "active") out.push("whatsapp");
  if (s.telegram?.status === "active") out.push("telegram");
  return out;
}
