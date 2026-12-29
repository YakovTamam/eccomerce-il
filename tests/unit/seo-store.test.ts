import { describe, expect, it } from "vitest";
import {
  breadcrumbsJsonLd,
  categoryDescription,
  clip,
  homeDescription,
  homeTitle,
  productDescription,
  productJsonLd,
} from "@/lib/seo/store";
import { readShipping } from "@/lib/shipping/settings";

const store = { name: "מאפיית הכפר", base: "https://kfar.example" };
const variant = {
  title: "רגיל",
  sku: "HL-1",
  priceAgorot: 2490,
  inStock: true,
};
const product = {
  slug: "חלה",
  title: "חלה לשבת",
  images: [{ url: "/uploads/a.webp" }],
  category: { name: "לחמים", slug: "breads" },
  variants: [variant],
};
const shipping = (s: object) => readShipping({ shipping: s });

describe("store SEO", () => {
  it("one variant: a single Offer with price, SKU, shipping and the returns page", () => {
    const ld = productJsonLd(product, store, "תיאור", shipping({}));
    expect(ld).toMatchObject({
      sku: "HL-1",
      image: ["https://kfar.example/uploads/a.webp"],
      offers: {
        "@type": "Offer",
        price: "24.90",
        priceCurrency: "ILS",
        availability: "https://schema.org/InStock",
        shippingDetails: { shippingRate: { value: "30.00" } },
        hasMerchantReturnPolicy: {
          merchantReturnLink: "https://kfar.example/returns",
        },
      },
    });
  });

  it("several variants: one Offer each, with its own price and stock", () => {
    const ld = productJsonLd(
      {
        ...product,
        variants: [
          variant,
          { title: "גדולה", sku: null, priceAgorot: 30000, inStock: false },
        ],
      },
      store,
      "",
      shipping({}),
    );
    expect(ld).not.toHaveProperty("sku");
    expect(ld.offers).toMatchObject([
      { name: "רגיל", price: "24.90" },
      {
        name: "גדולה",
        price: "300.00",
        availability: "https://schema.org/OutOfStock",
        shippingDetails: { shippingRate: { value: "0.00" } }, // over the free-shipping line
      },
    ]);
  });

  it("states no shipping price when there is none to state", () => {
    for (const s of [
      { deliveryEnabled: false },
      { weightTiers: [{ maxGrams: 1000, priceAgorot: 4900 }] },
    ])
      expect(
        productJsonLd(product, store, "", shipping(s)).offers,
      ).not.toHaveProperty("shippingDetails");
  });

  it("descriptions: the merchant's words first, then the store's own facts", () => {
    const p = { title: "חלה", descriptionMd: "**קמח** מלא", category: null };
    expect(productDescription(p, store.name)).toBe("קמח מלא");
    expect(productDescription({ ...p, descriptionMd: "" }, store.name)).toBe(
      "חלה. להזמנה באתר מאפיית הכפר.",
    );
    expect(
      categoryDescription("לחמים", store.name, ["א", "ב", "ג", "ד", "ה"]),
    ).toBe("לחמים באתר מאפיית הכפר: א, ב, ג, ד ועוד.");
    expect(homeDescription(store.name, [])).toContain(store.name);
    expect(homeTitle(store.name, "לחם טרי")).toBe("לחם טרי | מאפיית הכפר");
    expect(homeTitle(store.name, "מאפיית הכפר בנתניה")).toBe(
      "מאפיית הכפר בנתניה",
    );
  });

  it("clip ends at a whole word", () => {
    expect(clip("אחת שתיים שלוש", 11)).toBe("אחת שתיים…");
    expect(clip("קצר")).toBe("קצר");
  });

  it("breadcrumbs carry absolute addresses in order", () => {
    expect(
      breadcrumbsJsonLd(store.base, [
        { name: "בית", path: "/" },
        { name: "לחמים", path: "/category/breads" },
      ]).itemListElement.map((i) => [i.position, i.item]),
    ).toEqual([
      [1, "https://kfar.example"],
      [2, "https://kfar.example/category/breads"],
    ]);
  });
});
