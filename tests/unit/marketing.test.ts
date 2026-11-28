import { describe, expect, it, vi } from "vitest";
import {
  campaignUrl,
  captureAttribution,
  decodeAttribution,
  encodeAttribution,
  orderAttribution,
} from "@/lib/marketing/attribution";
import { buildProductFeed, plainText } from "@/lib/marketing/feed";
import {
  hashEmail,
  hashPhone,
  purchaseEvent,
  sendCapiPurchase,
} from "@/lib/marketing/capi";
import {
  googleTagId,
  metaPixelId,
  readMarketingPublic,
} from "@/lib/marketing/settings";

const NOW = new Date("2026-11-28T10:00:00Z");
const cap = (url: string, ref: string | null = null) =>
  captureAttribution(new URL(url), ref, "shop.example.co.il", NOW);

describe("attribution capture", () => {
  it("UTM tags win and are normalised; click ids without UTM still name the platform", () => {
    expect(
      cap(
        "https://shop.example.co.il/products/x?utm_source=Facebook&utm_medium=Paid_Social&utm_campaign=hanukkah&utm_content=video1",
      ),
    ).toMatchObject({
      source: "facebook",
      medium: "paid_social",
      campaign: "hanukkah",
      content: "video1",
      landing: "/products/x",
    });
    expect(cap("https://shop.example.co.il/?gclid=abc")).toMatchObject({
      source: "google",
      medium: "cpc",
    });
    expect(cap("https://shop.example.co.il/?fbclid=abc")).toMatchObject({
      source: "facebook",
    });
  });

  it("referrers: search = organic, social, WhatsApp, other sites = referral; own site and direct = null", () => {
    expect(
      cap("https://shop.example.co.il/", "https://www.google.co.il/"),
    ).toMatchObject({ source: "google", medium: "organic" });
    expect(
      cap("https://shop.example.co.il/", "https://l.instagram.com/?u=x"),
    ).toMatchObject({ source: "instagram", medium: "social" });
    expect(cap("https://shop.example.co.il/", "https://wa.me/")).toMatchObject({
      source: "whatsapp",
      medium: "social",
    });
    expect(
      cap("https://shop.example.co.il/", "https://blog.example.org/post"),
    ).toMatchObject({ source: "blog.example.org", medium: "referral" });
    expect(
      cap("https://shop.example.co.il/cart", "https://shop.example.co.il/"),
    ).toBeNull();
    expect(cap("https://shop.example.co.il/")).toBeNull();
  });

  it("cookie round-trip; tampered or oversized cookies are ignored; control chars and long values are cleaned", () => {
    const a = cap(
      "https://shop.example.co.il/?utm_source=x%0Ay&utm_medium=email&utm_campaign=" +
        "c".repeat(300),
    )!;
    expect(a.source).toBe("xy");
    expect(a.campaign).toHaveLength(100);
    expect(decodeAttribution(encodeAttribution(a))).toEqual(a);
    expect(decodeAttribution("not-base64-json")).toBeNull();
    expect(
      decodeAttribution(
        Buffer.from(JSON.stringify({ source: 1 })).toString("base64url"),
      ),
    ).toBeNull();
    expect(decodeAttribution("x".repeat(3000))).toBeNull();
  });

  it("Meta browser ids reach the order ONLY with consent, and only in their real format", () => {
    const cookie = encodeAttribution(
      cap("https://s.example/?utm_source=ig&utm_medium=social")!,
    );
    const fbp = "fb.1.1700000000000.123456789";
    expect(
      orderAttribution({ cookie, consent: undefined, fbp, fbc: undefined }),
    ).toMatchObject({ source: "ig", consent: false });
    expect(
      orderAttribution({ cookie, consent: "denied", fbp, fbc: undefined }).fbp,
    ).toBeUndefined();
    expect(
      orderAttribution({ cookie, consent: "granted", fbp, fbc: "<script>" }),
    ).toMatchObject({ consent: true, fbp });
    expect(
      orderAttribution({ cookie, consent: "granted", fbp, fbc: "<script>" })
        .fbc,
    ).toBeUndefined();
    expect(
      orderAttribution({
        cookie: undefined,
        consent: "granted",
        fbp: undefined,
        fbc: undefined,
      }),
    ).toEqual({ consent: true });
  });

  it("campaign links stay on the store and are tagged", () => {
    expect(
      campaignUrl("https://shop.example.co.il", "/products/x", {
        source: "Facebook",
        medium: "paid social",
        campaign: "Hanukkah 2026",
      }),
    ).toBe(
      "https://shop.example.co.il/products/x?utm_source=facebook&utm_medium=paid_social&utm_campaign=hanukkah_2026",
    );
    expect(() =>
      campaignUrl("https://shop.example.co.il", "//evil.com/x", {
        source: "a",
        medium: "b",
        campaign: "c",
      }),
    ).toThrow();
    expect(() =>
      campaignUrl("https://shop.example.co.il", "https://evil.com", {
        source: "a",
        medium: "b",
        campaign: "c",
      }),
    ).toThrow();
  });
});

describe("product feed", () => {
  const base = { name: "נרות & ריח", base: "https://shop.example.co.il" };
  const product = {
    id: "p1",
    slug: "נר-וניל",
    title: "נר וניל",
    descriptionMd: "# נר **ריחני**\n\nבעבודת יד",
    images: [
      { url: "/uploads/s/a.png", alt: "נר" },
      { url: "https://cdn.example/b.png", alt: "נר 2" },
    ],
    category: "נרות",
    variants: [
      {
        id: "v1",
        title: "קטן",
        sku: "C-S",
        priceAgorot: 5090,
        compareAtAgorot: 6000,
        inStock: true,
      },
      {
        id: "v2",
        title: "גדול",
        sku: null,
        priceAgorot: 8000,
        compareAtAgorot: null,
        inStock: false,
      },
    ],
  };

  it("one item per variant with sale price, availability, absolute links and escaped text", () => {
    const f = buildProductFeed(base, [
      product,
      { ...product, id: "p2", images: [] },
    ]);
    expect(f.items).toBe(2);
    expect(f.skipped).toBe(1);
    expect(f.xml).toContain("<g:id>v1</g:id>");
    expect(f.xml).toContain("<g:item_group_id>p1</g:item_group_id>");
    expect(f.xml).toContain("<g:title>נר וניל - קטן</g:title>");
    expect(f.xml).toContain("<g:price>60.00 ILS</g:price>");
    expect(f.xml).toContain("<g:sale_price>50.90 ILS</g:sale_price>");
    expect(f.xml).toContain("<g:availability>out_of_stock</g:availability>");
    expect(f.xml).toContain(
      "<g:image_link>https://shop.example.co.il/uploads/s/a.png</g:image_link>",
    );
    expect(f.xml).toContain(
      "<g:additional_image_link>https://cdn.example/b.png</g:additional_image_link>",
    );
    expect(f.xml).toContain("<g:brand>נרות &amp; ריח</g:brand>");
    expect(f.xml).toContain("<g:mpn>C-S</g:mpn>");
    expect(f.xml).toContain("<g:identifier_exists>no</g:identifier_exists>");
    expect(f.xml).toContain(
      `<g:link>https://shop.example.co.il/products/${encodeURIComponent("נר-וניל")}</g:link>`,
    );
    expect(f.xml).not.toContain("<script");
  });

  it("descriptions are plain text", () => {
    expect(plainText("# כותרת\n\n**מודגש** [קישור](https://x) ![img](y)")).toBe(
      "כותרת מודגש קישור",
    );
  });
});

describe("Meta Conversions API", () => {
  const order = {
    id: "11111111-1111-4111-8111-111111111111",
    totalAgorot: 12345,
    createdAt: NOW,
    paidAt: NOW,
    attribution: {
      consent: true,
      fbp: "fb.1.1.2",
      source: "facebook",
      medium: "cpc",
    },
    customer: { email: " Dana@Example.com ", phoneE164: "+972501234567" },
    items: [
      { variantId: "v1", qty: 2 },
      { variantId: null, qty: 1 },
    ],
  };

  it("hashes normalised personal data and de-duplicates with the browser event", () => {
    const e = purchaseEvent(
      order,
      "https://shop.example.co.il/checkout/success",
    );
    expect(e.event_id).toBe(order.id);
    expect(e.user_data.em).toEqual([hashEmail("dana@example.com")]);
    expect(e.user_data.ph).toEqual([hashPhone("972501234567")]);
    expect(JSON.stringify(e)).not.toContain("dana");
    expect(JSON.stringify(e)).not.toContain("0501234567");
    expect(e.custom_data).toMatchObject({
      currency: "ILS",
      value: 123.45,
      num_items: 3,
      content_ids: ["v1"],
    });
  });

  it("never sends without consent or configuration; API errors throw (so the outbox retries)", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 200 }));
    const base = {
      pixelId: "123456789",
      token: "t".repeat(30),
      eventSourceUrl: "https://x",
    };
    expect(
      await sendCapiPurchase(
        { ...base, order: { ...order, attribution: { consent: false } } },
        f,
      ),
    ).toBe("skipped:no_consent");
    expect(
      await sendCapiPurchase(
        { ...base, order: { ...order, attribution: null } },
        f,
      ),
    ).toBe("skipped:no_consent");
    expect(await sendCapiPurchase({ ...base, token: null, order }, f)).toBe(
      "skipped:not_configured",
    );
    expect(f).not.toHaveBeenCalled();
    expect(await sendCapiPurchase({ ...base, order }, f)).toBe("sent");
    expect((f.mock.calls[0] as unknown as [string])[0]).toBe(
      "https://graph.facebook.com/v21.0/123456789/events",
    );
    const bad = vi.fn(async () => new Response("bad token", { status: 400 }));
    await expect(sendCapiPurchase({ ...base, order }, bad)).rejects.toThrow(
      "meta capi 400",
    );
  });
});

describe("marketing settings", () => {
  it("validates ids and never exposes the token to the storefront", () => {
    expect(metaPixelId.safeParse("123456789012345").success).toBe(true);
    expect(metaPixelId.safeParse("12a").success).toBe(false);
    expect(googleTagId.parse("g-abc123")).toBe("G-ABC123");
    expect(googleTagId.safeParse("UA-1").success).toBe(false);
    const pub = readMarketingPublic({
      marketing: { metaPixelId: "123456789", metaCapiTokenEnc: "v1:secret" },
    });
    expect(pub).toEqual({ metaPixelId: "123456789", googleTagId: null });
    expect(
      readMarketingPublic({ marketing: { metaPixelId: "<script>" } }),
    ).toEqual({ metaPixelId: null, googleTagId: null });
  });
});
