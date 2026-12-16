import { log } from "@/lib/log";
import { after } from "next/server";
import { rateLimit } from "@/lib/ratelimit";
import { z } from "zod";
import { decryptSecret } from "@/lib/crypto/secrets";
import { recordInbound } from "@/lib/chat/service";
import { ownerInbound } from "@/lib/assistant/service";
import { parseTelegramUpdate, verifyTelegramSecret } from "@/lib/chat/inbound";
import { normalizePhone } from "@/lib/phone";
import { runOutbox } from "@/lib/outbox/worker";
import { telegramBotForWebhook } from "@/lib/tenancy/channels";

/** Incoming Telegram updates for one store's bot. The secret header is checked before anything else. */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ botId: string }> },
) {
  const { botId } = await params;
  if (!(await rateLimit(`tg-webhook:${botId}`, 600, 60)))
    return new Response("Too many requests", { status: 429 });
  if (!z.string().uuid().safeParse(botId).success)
    return new Response("Not found", { status: 404 });
  const bot = await telegramBotForWebhook(botId);
  if (!bot) return new Response("Not found", { status: 404 });
  let secret: string;
  try {
    secret = decryptSecret(bot.webhookSecretEncrypted);
  } catch {
    return new Response("Unavailable", { status: 503 });
  }
  if (
    !verifyTelegramSecret(
      req.headers.get("x-telegram-bot-api-secret-token"),
      secret,
    )
  )
    return new Response("Forbidden", { status: 403 });
  const body = await req.json().catch(() => null);
  const msg = parseTelegramUpdate(botId, body, normalizePhone);
  if (msg) {
    // A linked owner/admin talks to the store assistant; everyone else is a customer.
    const owner = await ownerInbound(bot.storeId, "telegram", msg);
    const r = owner.handled
      ? { replyQueued: owner.queued }
      : await recordInbound(bot.storeId, "telegram", msg);
    if (r.replyQueued)
      after(() =>
        runOutbox({ limit: 10 }).then(
          () => undefined,
          (e) => log.error("outbox.failed", e),
        ),
      );
  }
  return Response.json({ ok: true });
}
