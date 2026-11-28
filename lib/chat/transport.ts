import { randomBytes } from "node:crypto";

/**
 * Outbound delivery for chat channels. In "log" mode (default outside production, and in tests)
 * nothing leaves the server: the message is only stored, which makes the local simulator and tests
 * deterministic. Production always delivers for real.
 */
export const WHATSAPP_GRAPH_VERSION = () =>
  process.env.WHATSAPP_GRAPH_API_VERSION || "v21.0";

export type SendOptions = {
  /** Telegram: show a one-tap "share my phone number" button (needed to check out). */
  requestPhone?: boolean;
};
export type SendResult = { externalId: string };

export type Transport = {
  whatsapp(
    creds: { phoneNumberId: string; accessToken: string },
    to: string,
    text: string,
  ): Promise<SendResult>;
  telegram(
    creds: { token: string },
    chatId: string,
    text: string,
    opts: SendOptions,
  ): Promise<SendResult>;
};

export class SendError extends Error {}

const live = (f: typeof fetch = fetch): Transport => ({
  async whatsapp(creds, to, text) {
    const res = await f(
      `https://graph.facebook.com/${WHATSAPP_GRAPH_VERSION()}/${encodeURIComponent(creds.phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          authorization: `Bearer ${creds.accessToken}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to,
          type: "text",
          text: { body: text, preview_url: true },
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    const body = (await res.json().catch(() => ({}))) as {
      messages?: { id: string }[];
      error?: { message?: string };
    };
    if (!res.ok || !body.messages?.[0]?.id)
      throw new SendError(
        `whatsapp ${res.status}: ${body.error?.message ?? "send failed"}`,
      );
    return { externalId: `wa:${body.messages[0].id}` };
  },
  async telegram(creds, chatId, text, opts) {
    const res = await f(
      `https://api.telegram.org/bot${creds.token}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          link_preview_options: { is_disabled: false },
          reply_markup: opts.requestPhone
            ? {
                keyboard: [
                  [{ text: "📱 שיתוף מספר הטלפון", request_contact: true }],
                ],
                one_time_keyboard: true,
                resize_keyboard: true,
              }
            : { remove_keyboard: true },
        }),
        signal: AbortSignal.timeout(10_000),
      },
    );
    const body = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      result?: { message_id: number };
      description?: string;
    };
    if (!res.ok || !body.ok || !body.result)
      throw new SendError(
        `telegram ${res.status}: ${body.description ?? "send failed"}`,
      );
    return { externalId: `tgout:${chatId}:${body.result.message_id}` };
  },
});

const logOnly: Transport = {
  async whatsapp() {
    return { externalId: `log:${randomBytes(8).toString("hex")}` };
  },
  async telegram() {
    return { externalId: `log:${randomBytes(8).toString("hex")}` };
  },
};

let override: Transport | null = null;
/** Tests can inject a transport (e.g. one that records or fails). */
export function setTransportForTests(t: Transport | null) {
  override = t;
}

export function transportMode(): "live" | "log" {
  const m = process.env.CHAT_TRANSPORT;
  if (m === "live" || m === "log") return m;
  return process.env.NODE_ENV === "production" ? "live" : "log";
}

export function getTransport(): Transport {
  if (override) return override;
  return transportMode() === "live" ? live() : logOnly;
}

export const liveTransport = live;
