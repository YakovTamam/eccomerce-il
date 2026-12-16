import { and, asc, eq, gte, sql } from "drizzle-orm";
import { z } from "zod";
import type { Db } from "@/lib/db/client";
import {
  chatMessages,
  conversations,
  products,
  stores,
  telegramBots,
  whatsappAccounts,
  type ChatChannel,
  type ChatMedia,
} from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { decryptSecret } from "@/lib/crypto/secrets";
import { log } from "@/lib/log";
import { readAiSettings } from "./settings";
import { WHATSAPP_GRAPH_VERSION } from "./transport";

/**
 * Voice notes from customers (ADR 0034): the webhook stores only the provider's file id; the reply
 * job downloads the audio, transcribes it, and replaces the message body with "🎤 <text>" so the
 * rules, the agent and the inbox all read it like a typed message. Audio is never stored.
 */

/** Longer notes are not transcribed (cost cap); the agent asks the customer to write or shorten. */
export const MAX_VOICE_SECONDS = 120;
/** Opus voice notes are ~2–4 KB per second, so this is far above 2 minutes. */
export const MAX_VOICE_BYTES = 3 * 1024 * 1024;
export const VOICE_PREFIX = "🎤 ";
export const VOICE_FAILED = "[הלקוח שלח הקלטה שלא הצלחנו לתמלל]";
export const VOICE_TOO_LONG = "[הלקוח שלח הקלטה ארוכה מדי (מעל 2 דקות)]";
export const VOICE_OFF = "[הלקוח שלח הקלטה. העסק לא מקבל הזמנות בהקלטה]";

export class VoiceTooLarge extends Error {}

type Creds =
  | { channel: "whatsapp"; accessToken: string }
  | { channel: "telegram"; token: string };

export type VoiceIO = {
  /** null = transcription is not configured on this deployment. */
  configured(): boolean;
  download(
    creds: Creds,
    ref: string,
  ): Promise<{ bytes: Uint8Array; mime: string }>;
  transcribe(
    audio: { bytes: Uint8Array; mime: string },
    keywords: string[],
  ): Promise<string>;
};

async function capped(res: Response) {
  const len = Number(res.headers.get("content-length") ?? 0);
  if (len > MAX_VOICE_BYTES) throw new VoiceTooLarge();
  const buf = new Uint8Array(await res.arrayBuffer());
  if (buf.byteLength > MAX_VOICE_BYTES) throw new VoiceTooLarge();
  return buf;
}

const waMedia = z.object({
  url: z.string().url(),
  mime_type: z.string().optional(),
  file_size: z.number().optional(),
});
const tgFile = z.object({
  ok: z.literal(true),
  result: z.object({
    file_path: z.string().min(1),
    file_size: z.number().optional(),
  }),
});
const transcription = z.object({ text: z.string() });

const live = (f: typeof fetch = fetch): VoiceIO => ({
  configured: () => !!process.env.OPENAI_API_KEY,
  async download(creds, ref) {
    if (creds.channel === "whatsapp") {
      const auth = { authorization: `Bearer ${creds.accessToken}` };
      const meta = await f(
        `https://graph.facebook.com/${WHATSAPP_GRAPH_VERSION()}/${encodeURIComponent(ref)}`,
        { headers: auth, signal: AbortSignal.timeout(10_000) },
      );
      if (!meta.ok) throw new Error(`whatsapp media ${meta.status}`);
      const m = waMedia.parse(await meta.json());
      if ((m.file_size ?? 0) > MAX_VOICE_BYTES) throw new VoiceTooLarge();
      // The media URL is on Meta's CDN and needs the same token.
      if (
        !/^https:\/\/[a-z0-9.-]+\.(fbsbx|facebook|whatsapp)\.(com|net)\//.test(
          m.url,
        )
      )
        throw new Error("unexpected whatsapp media host");
      const res = await f(m.url, {
        headers: auth,
        signal: AbortSignal.timeout(20_000),
      });
      if (!res.ok) throw new Error(`whatsapp media download ${res.status}`);
      return { bytes: await capped(res), mime: m.mime_type ?? "audio/ogg" };
    }
    const base = `https://api.telegram.org`;
    const meta = await f(
      `${base}/bot${creds.token}/getFile?file_id=${encodeURIComponent(ref)}`,
      { signal: AbortSignal.timeout(10_000) },
    );
    const m = tgFile.parse(await meta.json());
    if ((m.result.file_size ?? 0) > MAX_VOICE_BYTES) throw new VoiceTooLarge();
    const res = await f(
      `${base}/file/bot${creds.token}/${m.result.file_path
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`,
      { signal: AbortSignal.timeout(20_000) },
    );
    if (!res.ok) throw new Error(`telegram file download ${res.status}`);
    return { bytes: await capped(res), mime: "audio/ogg" };
  },
  async transcribe(audio, keywords) {
    const mime = audio.mime.split(";")[0].trim() || "audio/ogg";
    const ext =
      {
        "audio/ogg": "ogg",
        "audio/mpeg": "mp3",
        "audio/mp4": "m4a",
        "audio/aac": "m4a",
        "audio/webm": "webm",
        "audio/wav": "wav",
      }[mime] ?? "ogg";
    const form = new FormData();
    form.set(
      "file",
      new Blob([audio.bytes as BlobPart], { type: mime }),
      `voice.${ext}`,
    );
    form.set("model", process.env.TRANSCRIBE_MODEL || "gpt-transcribe");
    form.set("response_format", "json");
    form.append("languages[]", "he");
    for (const k of keywords) form.append("keywords[]", k);
    const res = await f("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
      body: form,
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) throw new Error(`transcribe ${res.status}`);
    return transcription.parse(await res.json()).text;
  },
});

let override: VoiceIO | null = null;
/** Tests inject a fake (no network); production uses OpenAI transcription. */
export function setVoiceForTests(v: VoiceIO | null) {
  override = v;
}
const io = () => override ?? live();

const clean = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2000);

/** Active product titles: hints so the transcriber spells the catalog right ("חלה", "בורקס"). */
async function catalogKeywords(storeId: string, db?: Db) {
  const rows = await withStore(
    storeId,
    (tx) =>
      tx
        .select({ t: products.title })
        .from(products)
        .where(eq(products.status, "active"))
        .orderBy(asc(products.title))
        .limit(60),
    db,
  );
  return [...new Set(rows.map((r) => r.t.trim().slice(0, 40)).filter(Boolean))];
}

/**
 * Transcribes the conversation's pending voice notes (last 30 minutes), oldest first. Each note is
 * claimed (pending → processing) so a concurrent job never pays for it twice. Never throws: a
 * failure leaves a marker the agent understands ("ask to write it").
 */
export async function transcribePending(
  storeId: string,
  conversationId: string,
  db?: Db,
) {
  const claimed = await withStore(
    storeId,
    (tx) =>
      tx
        .update(chatMessages)
        .set({
          media: sql`jsonb_set(${chatMessages.media}, '{status}', '"processing"')`,
        })
        .where(
          and(
            eq(chatMessages.conversationId, conversationId),
            eq(chatMessages.direction, "in"),
            sql`${chatMessages.media}->>'status' = 'pending'`,
            gte(chatMessages.createdAt, new Date(Date.now() - 30 * 60_000)),
          ),
        )
        .returning({
          id: chatMessages.id,
          media: chatMessages.media,
          createdAt: chatMessages.createdAt,
        }),
    db,
  );
  if (claimed.length === 0) return 0;
  claimed.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const setup = await withStore(
    storeId,
    async (tx) => {
      const [s] = await tx.select({ settings: stores.settings }).from(stores);
      const [conv] = await tx
        .select({ channel: conversations.channel })
        .from(conversations)
        .where(eq(conversations.id, conversationId));
      const channel: ChatChannel | undefined = conv?.channel;
      const wa =
        channel === "whatsapp"
          ? ((await tx.select().from(whatsappAccounts))[0] ?? null)
          : null;
      const tg =
        channel === "telegram"
          ? ((await tx.select().from(telegramBots))[0] ?? null)
          : null;
      return { settings: s?.settings, wa, tg };
    },
    db,
  );
  const v = io();
  const enabled = readAiSettings(setup.settings).voiceNotes && v.configured();
  const creds: Creds | null = setup.wa
    ? {
        channel: "whatsapp",
        accessToken: decryptSecret(setup.wa.accessTokenEncrypted),
      }
    : setup.tg
      ? { channel: "telegram", token: decryptSecret(setup.tg.tokenEncrypted) }
      : null;
  const keywords = enabled ? await catalogKeywords(storeId, db) : [];

  let done = 0;
  for (const c of claimed) {
    const media = c.media as ChatMedia;
    let body: string;
    let next: ChatMedia;
    if (!enabled || !creds) {
      body = VOICE_OFF;
      next = {
        ...media,
        status: "skipped",
        reason: !v.configured() ? "not_configured" : "off",
      };
    } else if ((media.seconds ?? 0) > MAX_VOICE_SECONDS) {
      body = VOICE_TOO_LONG;
      next = { ...media, status: "skipped", reason: "too_long" };
    } else {
      try {
        const audio = await v.download(creds, media.ref);
        const text = clean(await v.transcribe(audio, keywords));
        if (!text) throw new Error("empty transcription");
        body = `${VOICE_PREFIX}${text}`;
        next = { ...media, status: "done", bytes: audio.bytes.byteLength };
        done++;
      } catch (e) {
        const tooLarge = e instanceof VoiceTooLarge;
        body = tooLarge ? VOICE_TOO_LONG : VOICE_FAILED;
        next = {
          ...media,
          status: tooLarge ? "skipped" : "failed",
          reason: tooLarge ? "too_long" : "error",
        };
        if (!tooLarge)
          log.warn("chat.voice_failed", {
            storeId,
            messageId: c.id,
            error: e instanceof Error ? e.message : String(e),
          });
      }
    }
    await withStore(
      storeId,
      (tx) =>
        tx
          .update(chatMessages)
          .set({ body, media: next })
          .where(eq(chatMessages.id, c.id)),
      db,
    );
  }
  return done;
}
