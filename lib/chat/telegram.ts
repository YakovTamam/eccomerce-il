import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { audit } from "@/lib/audit/log";
import { decryptSecret, encryptSecret } from "@/lib/crypto/secrets";
import type { Db } from "@/lib/db/client";
import { telegramBots } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { appOrigin } from "@/lib/payments";
import { transportMode } from "./transport";

/**
 * Connecting a store's Telegram bot: the owner creates a bot with @BotFather and pastes its token.
 * We check it (getMe), register our webhook with a random secret (setWebhook), and keep the token and
 * secret encrypted. In "log" transport mode (dev/tests) Telegram is not contacted.
 */
export const telegramTokenSchema = z
  .string()
  .trim()
  .regex(
    /^\d{5,15}:[A-Za-z0-9_-]{30,64}$/,
    "הטוקן לא תקין (מקבלים אותו מ-@BotFather)",
  );

export class TelegramError extends Error {}

type Api = (
  method: string,
  token: string,
  body?: object,
) => Promise<Record<string, unknown>>;
const api: Api = async (method, token, body) => {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body ?? {}),
    signal: AbortSignal.timeout(10_000),
  });
  const j = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    result?: Record<string, unknown>;
    description?: string;
  };
  if (!j.ok) throw new TelegramError(j.description ?? `telegram ${res.status}`);
  return j.result ?? {};
};

export function telegramWebhookUrl(botRowId: string) {
  return `${appOrigin()}/api/webhooks/telegram/${botRowId}`;
}

export async function connectTelegram(
  storeId: string,
  rawToken: string,
  actorUserId: string,
  db?: Db,
  call: Api = api,
) {
  const token = telegramTokenSchema.parse(rawToken);
  const live = transportMode() === "live";
  const me = live
    ? await call("getMe", token)
    : {
        id: Number(token.split(":")[0]),
        username: `dev_${token.split(":")[0]}_bot`,
      };
  const botUserId = String(me.id);
  const username = String(me.username ?? "");
  if (!username) throw new TelegramError("הבוט לא נמצא");
  const secret = randomBytes(32).toString("hex");

  const row = await withStore(
    storeId,
    async (tx) => {
      const [existing] = await tx.select().from(telegramBots);
      const values = {
        botUserId,
        username,
        tokenEncrypted: encryptSecret(token),
        webhookSecretEncrypted: encryptSecret(secret),
        status: "active" as const,
      };
      const [r] = existing
        ? await tx
            .update(telegramBots)
            .set(values)
            .where(eq(telegramBots.id, existing.id))
            .returning()
        : await tx
            .insert(telegramBots)
            .values({ storeId, ...values })
            .returning();
      await audit(
        tx,
        storeId,
        { type: "user", id: actorUserId },
        {
          action: "telegram.connect",
          entity: "telegram_bot",
          entityId: r.id,
          after: { username },
        },
      );
      return r;
    },
    db,
  );
  if (live)
    await call("setWebhook", token, {
      url: telegramWebhookUrl(row.id),
      secret_token: secret,
      allowed_updates: ["message"],
      drop_pending_updates: true,
    });
  return { id: row.id, username };
}

export async function disconnectTelegram(
  storeId: string,
  actorUserId: string,
  db?: Db,
  call: Api = api,
) {
  const bot = await withStore(
    storeId,
    async (tx) => (await tx.select().from(telegramBots))[0] ?? null,
    db,
  );
  if (!bot) return;
  if (transportMode() === "live") {
    try {
      await call("deleteWebhook", decryptSecret(bot.tokenEncrypted));
    } catch {
      // token may already be revoked; removing our record is what matters
    }
  }
  await withStore(
    storeId,
    async (tx) => {
      await tx.delete(telegramBots).where(eq(telegramBots.id, bot.id));
      await audit(
        tx,
        storeId,
        { type: "user", id: actorUserId },
        {
          action: "telegram.disconnect",
          entity: "telegram_bot",
          entityId: bot.id,
          before: { username: bot.username },
        },
      );
    },
    db,
  );
}
