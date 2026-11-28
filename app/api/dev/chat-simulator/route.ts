import { z } from "zod";
import { rateLimit } from "@/lib/ratelimit";
import { getSession } from "@/lib/auth/session";
import { isMemberOfStore } from "@/lib/tenancy/stores";
import { simulatorTarget } from "@/lib/chat/simulator-target";
import {
  telegramSimulatedRequest,
  whatsappSimulatedRequest,
} from "@/lib/chat/simulator";

/**
 * Dev-only: lets a store member send a customer message "as WhatsApp/Telegram" to the real webhooks
 * (same signature checks, same pipeline). Disabled in production unless ALLOW_CHAT_SIMULATOR=1.
 */
const input = z.object({
  storeId: z.string().uuid(),
  channel: z.enum(["whatsapp", "telegram"]),
  from: z.string().regex(/^\d{6,15}$/),
  name: z.string().trim().min(1).max(60),
  text: z.string().trim().max(1000).optional(),
  sharePhone: z.string().trim().max(20).optional(),
});

export async function POST(req: Request) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.ALLOW_CHAT_SIMULATOR !== "1"
  )
    return new Response("Not found", { status: 404 });
  const session = await getSession();
  if (!session) return new Response("Unauthorized", { status: 401 });
  if (!(await rateLimit(`chat-sim:${session.user.id}`, 30, 60)))
    return Response.json(
      { error: "יותר מדי הודעות. נסו שוב בעוד דקה." },
      { status: 429 },
    );
  const p = input.safeParse(await req.json().catch(() => null));
  if (!p.success)
    return Response.json({ error: p.error.issues[0].message }, { status: 400 });
  if (!(await isMemberOfStore(session.user.id, p.data.storeId)))
    return new Response("Not found", { status: 404 });

  const target = await simulatorTarget(p.data.storeId, p.data.channel);
  if ("error" in target) return Response.json(target, { status: 409 });
  const origin = new URL(req.url).origin;
  const r =
    target.channel === "whatsapp"
      ? whatsappSimulatedRequest({
          phoneNumberId: target.phoneNumberId,
          from: p.data.from,
          name: p.data.name,
          text: p.data.text ?? "",
          appSecret: target.appSecret,
        })
      : telegramSimulatedRequest({
          chatId: Number(p.data.from),
          name: p.data.name,
          text: p.data.text,
          sharePhone: p.data.sharePhone,
          secret: target.secret,
        });
  const url =
    target.channel === "whatsapp"
      ? `${origin}/api/webhooks/whatsapp`
      : `${origin}/api/webhooks/telegram/${target.botId}`;
  const res = await fetch(url, {
    method: "POST",
    headers: r.headers,
    body: r.body,
  });
  return Response.json({ delivered: res.ok, status: res.status });
}
