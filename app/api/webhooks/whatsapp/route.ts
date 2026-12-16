import { log } from "@/lib/log";
import { after } from "next/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { recordInbound } from "@/lib/chat/service";
import { ownerInbound } from "@/lib/assistant/service";
import {
  parseWhatsAppPayload,
  verifyWhatsAppSignature,
} from "@/lib/chat/inbound";
import { runOutbox } from "@/lib/outbox/worker";
import { storeForWhatsAppNumber } from "@/lib/tenancy/channels";

/** Meta webhook verification handshake. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const token = process.env.WHATSAPP_VERIFY_TOKEN;
  if (
    token &&
    q.get("hub.mode") === "subscribe" &&
    q.get("hub.verify_token") === token
  )
    return new Response(q.get("hub.challenge") ?? "", { status: 200 });
  return new Response("Forbidden", { status: 403 });
}

/**
 * Incoming WhatsApp messages. The signature is checked on the raw body BEFORE anything else; messages
 * are stored idempotently and the AI reply runs from the outbox right after we answer 200.
 */
export async function POST(req: Request) {
  if (!(await rateLimit(`wa-webhook:${clientIp(req)}`, 600, 60)))
    return new Response("Too many requests", { status: 429 });
  const raw = await req.text();
  if (
    !verifyWhatsAppSignature(
      raw,
      req.headers.get("x-hub-signature-256"),
      process.env.WHATSAPP_APP_SECRET,
    )
  )
    return new Response("Invalid signature", { status: 401 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  let queued = false;
  for (const { phoneNumberId, message } of parseWhatsAppPayload(body)) {
    const storeId = await storeForWhatsAppNumber(phoneNumberId);
    if (!storeId) continue; // unknown / disabled number: acknowledge so Meta doesn't retry forever
    // A linked owner/admin talks to the store assistant; everyone else is a customer.
    const owner = await ownerInbound(storeId, "whatsapp", message);
    if (owner.handled) {
      queued ||= owner.queued;
      continue;
    }
    const r = await recordInbound(storeId, "whatsapp", message);
    queued ||= r.replyQueued;
  }
  if (queued)
    after(() =>
      runOutbox({ limit: 10 }).then(
        () => undefined,
        (e) => log.error("outbox.failed", e),
      ),
    );
  return new Response("ok", { status: 200 });
}
