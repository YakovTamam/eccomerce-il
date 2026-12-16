import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/**
 * Parsing and authenticating incoming chat webhooks. Everything here is pure (no DB, no network).
 * Message text from customers is untrusted content: it is stored and shown, never executed.
 */
export type InboundMessage = {
  /** Provider message id, namespaced so WhatsApp and Telegram ids never collide. */
  externalId: string;
  /** Thread key on the channel: WhatsApp wa_id, Telegram chat id. */
  threadId: string;
  displayName: string;
  /** E.164 phone when the channel gives it (WhatsApp always; Telegram only via shared contact). */
  phoneE164: string | null;
  text: string;
  /** A voice note: the provider's file id, transcribed later by the reply job (lib/chat/voice). */
  voice?: { ref: string; mime?: string; seconds?: number; bytes?: number };
};

const MAX_TEXT = 4000;
const clean = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_TEXT);

const safeEqual = (a: string, b: string) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

// ── WhatsApp (Meta Cloud API) ────────────────────────────────────────────────

/** `X-Hub-Signature-256: sha256=<hex HMAC of the raw body with the App Secret>` — checked before anything else. */
export function verifyWhatsAppSignature(
  rawBody: string,
  header: string | null,
  appSecret: string | undefined,
) {
  if (!appSecret || !header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  return safeEqual(header.slice(7), expected);
}

const waMessage = z.object({
  id: z.string().min(1).max(200),
  from: z.string().regex(/^\d{6,20}$/),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
  button: z.object({ text: z.string() }).optional(),
  audio: z
    .object({
      id: z.string().min(1).max(200),
      mime_type: z.string().max(100).optional(),
    })
    .optional(),
  interactive: z
    .object({
      button_reply: z.object({ title: z.string() }).optional(),
      list_reply: z.object({ title: z.string() }).optional(),
    })
    .optional(),
});
const waPayload = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          value: z.object({
            metadata: z.object({ phone_number_id: z.string().min(1).max(64) }),
            contacts: z
              .array(
                z.object({
                  wa_id: z.string(),
                  profile: z.object({ name: z.string() }).optional(),
                }),
              )
              .optional(),
            messages: z.array(z.unknown()).optional(),
          }),
        }),
      ),
    }),
  ),
});

const NON_TEXT = (type: string) =>
  `[הלקוח שלח ${type === "image" ? "תמונה" : type === "audio" ? "הקלטה" : type === "location" ? "מיקום" : "הודעה שאינה טקסט"}]`;

/** Groups messages by the business phone number they were sent to. Unknown shapes are skipped. */
export function parseWhatsAppPayload(body: unknown) {
  const p = waPayload.safeParse(body);
  if (!p.success) return [];
  const out: { phoneNumberId: string; message: InboundMessage }[] = [];
  for (const e of p.data.entry)
    for (const c of e.changes) {
      const names = new Map(
        (c.value.contacts ?? []).map((x) => [x.wa_id, x.profile?.name ?? ""]),
      );
      for (const raw of c.value.messages ?? []) {
        const m = waMessage.safeParse(raw);
        if (!m.success) continue;
        const text =
          m.data.text?.body ??
          m.data.button?.text ??
          m.data.interactive?.button_reply?.title ??
          m.data.interactive?.list_reply?.title ??
          NON_TEXT(m.data.type);
        out.push({
          phoneNumberId: c.value.metadata.phone_number_id,
          message: {
            externalId: `wa:${m.data.id}`,
            threadId: m.data.from,
            displayName: clean(names.get(m.data.from) ?? "").slice(0, 100),
            phoneE164: `+${m.data.from}`,
            text: clean(text) || NON_TEXT(m.data.type),
            ...(m.data.type === "audio" && m.data.audio
              ? {
                  voice: {
                    ref: m.data.audio.id,
                    mime: m.data.audio.mime_type,
                  },
                }
              : {}),
          },
        });
      }
    }
  return out;
}

// ── Telegram (Bot API) ───────────────────────────────────────────────────────

/** Telegram echoes the secret we set in setWebhook in `X-Telegram-Bot-Api-Secret-Token`. */
export function verifyTelegramSecret(header: string | null, secret: string) {
  return !!header && safeEqual(header, secret);
}

const tgUpdate = z.object({
  update_id: z.number().int(),
  message: z
    .object({
      message_id: z.number().int(),
      chat: z.object({ id: z.number().int(), type: z.string() }),
      from: z
        .object({
          id: z.number().int(),
          is_bot: z.boolean().optional(),
          first_name: z.string().optional(),
          last_name: z.string().optional(),
        })
        .optional(),
      text: z.string().optional(),
      contact: z
        .object({
          phone_number: z.string(),
          user_id: z.number().int().optional(),
        })
        .optional(),
      photo: z.unknown().optional(),
      voice: z
        .object({
          file_id: z.string().min(1).max(300),
          duration: z.number().int().nonnegative().optional(),
          mime_type: z.string().max(100).optional(),
          file_size: z.number().int().nonnegative().optional(),
        })
        .optional(),
      audio: z
        .object({
          file_id: z.string().min(1).max(300),
          duration: z.number().int().nonnegative().optional(),
          mime_type: z.string().max(100).optional(),
          file_size: z.number().int().nonnegative().optional(),
        })
        .optional(),
      location: z.unknown().optional(),
    })
    .optional(),
});

/** Private chats only (groups and channels are ignored). A shared contact counts only if it is the sender's own. */
export function parseTelegramUpdate(
  botRowId: string,
  body: unknown,
  normalizePhone: (p: string) => string | null,
): InboundMessage | null {
  const u = tgUpdate.safeParse(body);
  if (!u.success || !u.data.message) return null;
  const m = u.data.message;
  if (m.chat.type !== "private" || m.from?.is_bot) return null;
  const name = clean(
    [m.from?.first_name, m.from?.last_name].filter(Boolean).join(" "),
  ).slice(0, 100);
  let text: string;
  let phone: string | null = null;
  if (m.contact) {
    const own =
      m.contact.user_id !== undefined && m.contact.user_id === m.from?.id;
    phone = own ? normalizePhone(m.contact.phone_number) : null;
    text = phone
      ? `[הלקוח שיתף את מספר הטלפון שלו: ${phone}]`
      : "[הלקוח שיתף איש קשר]";
  } else if (m.text !== undefined) {
    text = m.text.trim() === "/start" ? "שלום" : clean(m.text);
  } else {
    text = m.photo
      ? "[הלקוח שלח תמונה]"
      : m.voice || m.audio
        ? "[הלקוח שלח הקלטה]"
        : m.location
          ? "[הלקוח שלח מיקום]"
          : "[הלקוח שלח הודעה שאינה טקסט]";
  }
  const v =
    m.text === undefined && !m.contact ? (m.voice ?? m.audio) : undefined;
  return {
    externalId: `tg:${botRowId}:${u.data.update_id}`,
    threadId: String(m.chat.id),
    displayName: name,
    phoneE164: phone,
    text: text || "[הודעה ריקה]",
    ...(v
      ? {
          voice: {
            ref: v.file_id,
            mime: v.mime_type,
            seconds: v.duration,
            bytes: v.file_size,
          },
        }
      : {}),
  };
}
