import { describe, expect, it, vi } from "vitest";
import {
  accessibilityStatement,
  legalSettingsSchema,
  missingLegalFields,
  privacyPolicy,
  returnsPolicy,
  type LegalFacts,
} from "@/lib/legal/templates";
import { securityHeaders, tryOnHeaders } from "@/lib/security/headers";
import { log, redact } from "@/lib/log";

const facts = (over: Partial<LegalFacts> = {}): LegalFacts => ({
  storeName: "מאפיית הכפר",
  storeUrl: "https://kfar.example.co.il",
  legal: legalSettingsSchema.parse({
    businessName: "מאפיית הכפר בע״מ",
    businessId: "515555555",
    phone: "03-5555555",
    accessibilityContactName: "רונית",
    accessibilityContactEmail: "a11y@kfar.example",
    updatedAt: "2026-11-29",
  }),
  hasPixels: false,
  chatChannels: [],
  deliveryEnabled: true,
  ...over,
});
const text = (d: { sections: { heading: string; paragraphs: string[] }[] }) =>
  d.sections.flatMap((s) => [s.heading, ...s.paragraphs]).join("\n");

describe("legal templates", () => {
  it("accessibility statement names the standard, the level, the coordinator and the date", () => {
    const d = accessibilityStatement(facts());
    expect(d.updated).toBe("29.11.2026");
    expect(text(d)).toContain("5568");
    expect(text(d)).toContain("AA");
    expect(text(d)).toContain("רונית, אימייל a11y@kfar.example");
  });

  it("privacy policy reflects the features the store really uses", () => {
    const plain = text(privacyPolicy(facts()));
    expect(plain).toContain("אין באתר עוגיות שיווק של צד שלישי");
    expect(plain).not.toContain("Anthropic");
    const full = text(
      privacyPolicy(
        facts({ hasPixels: true, chatChannels: ["whatsapp", "telegram"] }),
      ),
    );
    expect(full).toContain("Meta ו-Google");
    expect(full).toContain("רק אם אישרתם");
    expect(full).toContain("וואטסאפ וטלגרם");
    expect(full).toContain("Anthropic");
    expect(full).toContain("לבקש למחוק");
    expect(full).toContain("לא מקבלים ולא שומרים פרטי כרטיס אשראי");
  });

  it("returns policy: 14 days, the legal cancellation fee and the store's own notes", () => {
    const t = text(
      returnsPolicy(
        facts({
          legal: { ...facts().legal, returnsNotes: "החלפה בחנות תוך 30 יום" },
        }),
      ),
    );
    expect(t).toContain("14 ימים");
    expect(t).toContain("5% ממחיר העסקה או 100 ₪");
    expect(t).toContain("מוצרי מזון");
    expect(t).toContain("החלפה בחנות תוך 30 יום");
  });

  it("missing details show placeholders and are listed for the owner", () => {
    const empty = facts({ legal: legalSettingsSchema.parse({}) });
    expect(text(accessibilityStatement(empty))).toContain(
      "[יש להשלים בהגדרות החנות]",
    );
    expect(missingLegalFields(empty.legal)).toEqual([
      "שם העסק",
      "טלפון או אימייל ליצירת קשר",
      "רכז/ת נגישות",
      "פרטי קשר לרכז/ת הנגישות",
    ]);
    expect(missingLegalFields(facts().legal)).toEqual([]);
  });
});

describe("security headers", () => {
  const get = (prod: boolean, k: string) =>
    securityHeaders(prod).find((h) => h.key === k)?.value;
  it("strict CSP basics everywhere; HSTS and upgrade only in production", () => {
    const csp = get(true, "Content-Security-Policy")!;
    for (const d of [
      "default-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "upgrade-insecure-requests",
    ])
      expect(csp).toContain(d);
    expect(csp).not.toContain("unsafe-eval");
    expect(get(true, "Strict-Transport-Security")).toContain(
      "max-age=63072000",
    );
    expect(get(false, "Strict-Transport-Security")).toBeUndefined();
    expect(get(false, "Content-Security-Policy")).toContain("unsafe-eval"); // dev tooling only
    expect(get(true, "Permissions-Policy")).toContain("camera=()");
  });
  it("the watch try-on page: camera allowed, but nothing can leave our origin", () => {
    const h = (k: string) =>
      tryOnHeaders(true).find((x) => x.key === k)?.value ?? "";
    expect(h("Permissions-Policy")).toContain("camera=(self)");
    expect(h("Permissions-Policy")).toContain("microphone=()");
    expect(h("Content-Security-Policy")).toContain("connect-src 'self';");
    expect(h("Content-Security-Policy")).not.toContain("https:");
    expect(h("Content-Security-Policy")).not.toContain(" 'unsafe-eval'");
  });
});

describe("structured logging", () => {
  it("redacts personal data and secrets, keeps ids", () => {
    expect(
      redact({
        phone: "+972501234567",
        nested: { customerEmail: "a@b.c", token: "x", count: 3 },
        orderId: "o1",
      }),
    ).toEqual({
      phone: "[redacted]",
      nested: { customerEmail: "[redacted]", token: "[redacted]", count: 3 },
      orderId: "o1",
    });
  });
  it("writes one JSON line with store_id and request_id", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    log.error("checkout.failed", new Error("boom"), {
      storeId: "s1",
      requestId: "r1",
      email: "x@y.z",
    });
    const line = JSON.parse(spy.mock.calls[0][0] as string);
    expect(line).toMatchObject({
      level: "error",
      event: "checkout.failed",
      store_id: "s1",
      request_id: "r1",
      email: "[redacted]",
      error: { message: "boom" },
    });
    spy.mockRestore();
  });
});
