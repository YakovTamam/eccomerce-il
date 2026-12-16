import { describe, expect, it } from "vitest";
import {
  parseTelegramUpdate,
  parseWhatsAppPayload,
  verifyTelegramSecret,
  verifyWhatsAppSignature,
} from "@/lib/chat/inbound";
import {
  telegramSimulatedRequest,
  whatsappSimulatedRequest,
} from "@/lib/chat/simulator";
import { searchTerms } from "@/lib/chat/agent-tools";
import {
  collectAmounts,
  mentionedAmounts,
  priceViolations,
} from "@/lib/chat/agent";
import { normalizePhone } from "@/lib/phone";

const SECRET = "app-secret";

describe("WhatsApp webhook", () => {
  it("accepts only a valid X-Hub-Signature-256 over the exact raw body", () => {
    const r = whatsappSimulatedRequest({
      phoneNumberId: "123",
      from: "972501234567",
      name: "דנה",
      text: "שלום",
      appSecret: SECRET,
    });
    const sig = r.headers["x-hub-signature-256"];
    expect(verifyWhatsAppSignature(r.body, sig, SECRET)).toBe(true);
    expect(verifyWhatsAppSignature(r.body + " ", sig, SECRET)).toBe(false); // body changed
    expect(verifyWhatsAppSignature(r.body, sig, "other")).toBe(false);
    expect(verifyWhatsAppSignature(r.body, null, SECRET)).toBe(false);
    expect(verifyWhatsAppSignature(r.body, sig, undefined)).toBe(false); // not configured → reject
    expect(verifyWhatsAppSignature(r.body, "sha256=00", SECRET)).toBe(false);
  });

  it("parses text, buttons and non-text messages; namespaces ids; ignores junk", () => {
    const r = whatsappSimulatedRequest({
      phoneNumberId: "123",
      from: "972501234567",
      name: "דנה",
      text: "  2 חלות\u0007 ",
      appSecret: SECRET,
    });
    const [m] = parseWhatsAppPayload(JSON.parse(r.body));
    expect(m.phoneNumberId).toBe("123");
    expect(m.message).toMatchObject({
      threadId: "972501234567",
      phoneE164: "+972501234567",
      displayName: "דנה",
      text: "2 חלות",
    });
    expect(m.message.externalId).toMatch(/^wa:wamid\.SIM/);

    const body = JSON.parse(r.body);
    body.entry[0].changes[0].value.messages = [
      { from: "972501234567", id: "a", type: "image", image: {} },
      {
        from: "972501234567",
        id: "b",
        type: "interactive",
        interactive: { button_reply: { title: "כן" } },
      },
      { from: "not-a-number", id: "c", type: "text", text: { body: "x" } },
    ];
    const out = parseWhatsAppPayload(body).map((x) => x.message.text);
    expect(out).toEqual(["[הלקוח שלח תמונה]", "כן"]);
    // a voice note keeps its media id for the reply job to transcribe
    body.entry[0].changes[0].value.messages = [
      {
        from: "972501234567",
        id: "v",
        type: "audio",
        audio: {
          id: "MEDIA123",
          mime_type: "audio/ogg; codecs=opus",
          voice: true,
        },
      },
    ];
    const [v] = parseWhatsAppPayload(body);
    expect(v.message.text).toBe("[הלקוח שלח הקלטה]");
    expect(v.message.voice).toEqual({
      ref: "MEDIA123",
      mime: "audio/ogg; codecs=opus",
    });
    expect(parseWhatsAppPayload({ object: "page" })).toEqual([]);
    expect(parseWhatsAppPayload(null)).toEqual([]);
  });
});

describe("Telegram webhook", () => {
  it("checks the secret header in constant time", () => {
    expect(verifyTelegramSecret("s3cret", "s3cret")).toBe(true);
    expect(verifyTelegramSecret("s3creT", "s3cret")).toBe(false);
    expect(verifyTelegramSecret(null, "s3cret")).toBe(false);
    expect(verifyTelegramSecret("short", "s3cret")).toBe(false);
  });

  it("private chats only; /start becomes a greeting; a shared contact counts only if it is the sender's own", () => {
    const parse = (b: object) => parseTelegramUpdate("bot1", b, normalizePhone);
    const text = JSON.parse(
      telegramSimulatedRequest({
        chatId: 555,
        name: "יוסי",
        text: "/start",
        secret: "x",
      }).body,
    );
    expect(parse(text)).toMatchObject({
      threadId: "555",
      text: "שלום",
      phoneE164: null,
      displayName: "יוסי",
    });
    expect(parse(text)!.externalId).toMatch(/^tg:bot1:\d+$/);

    const own = JSON.parse(
      telegramSimulatedRequest({
        chatId: 555,
        name: "יוסי",
        sharePhone: "+972521112233",
        secret: "x",
      }).body,
    );
    expect(parse(own)!.phoneE164).toBe("+972521112233");
    own.message.contact.user_id = 999; // someone else's contact card
    expect(parse(own)!.phoneE164).toBeNull();

    const group = {
      ...text,
      message: { ...text.message, chat: { id: -1, type: "group" } },
    };
    expect(parse(group)).toBeNull();
    const fromBot = {
      ...text,
      message: { ...text.message, from: { id: 1, is_bot: true } },
    };
    expect(parse(fromBot)).toBeNull();
    expect(parse({ update_id: 1 })).toBeNull();
  });
});

describe("Telegram voice notes", () => {
  it("keeps the file id, duration and size; text messages carry no voice", () => {
    const parse = (b: object) => parseTelegramUpdate("bot1", b, normalizePhone);
    const base = {
      update_id: 9,
      message: {
        message_id: 1,
        chat: { id: 555, type: "private" },
        from: { id: 555, first_name: "יוסי" },
      },
    };
    const m = parse({
      ...base,
      message: {
        ...base.message,
        voice: {
          file_id: "AwAD",
          duration: 7,
          mime_type: "audio/ogg",
          file_size: 21000,
        },
      },
    })!;
    expect(m.text).toBe("[הלקוח שלח הקלטה]");
    expect(m.voice).toEqual({
      ref: "AwAD",
      mime: "audio/ogg",
      seconds: 7,
      bytes: 21000,
    });
    expect(
      parse({ ...base, message: { ...base.message, text: "היי" } })!.voice,
    ).toBeUndefined();
  });
});

describe("agent helpers", () => {
  it("Hebrew search terms include simple singular forms", () => {
    expect(searchTerms("2 חלות לשישי")).toEqual(
      expect.arrayContaining(["חלות", "חלה", "לשישי"]),
    );
    expect(searchTerms("עוגיות שוקולד")).toContain("עוגיה");
    expect(searchTerms("נרות")).toContain("נרה"); // harmless extra variant
    expect(searchTerms("!!")).toEqual([]);
  });

  it("price guard: every ₪ amount in a reply must come from the server", () => {
    expect([
      ...mentionedAmounts("2 חלות, ₪40.00 בסך הכל (₪20 ליחידה)"),
    ]).toEqual([4000, 2000]);
    expect([...mentionedAmounts("עולה 1,250 ש״ח או 35.5 שקלים")]).toEqual([
      125000, 3550,
    ]);
    const allowed = collectAmounts({
      cart: {
        total: { agorot: 4000 },
        lines: [{ unit_price: { agorot: 2000 } }],
      },
    });
    expect([...allowed].sort()).toEqual([2000, 4000]);
    expect(priceViolations("סה״כ ₪40.00", allowed)).toEqual([]);
    expect(priceViolations("יש לנו פיצה ב-₪45", allowed)).toEqual([4500]);
    expect(priceViolations("2 חלות לשישי ב-10 בבוקר", allowed)).toEqual([]); // numbers without currency are fine
  });
});
