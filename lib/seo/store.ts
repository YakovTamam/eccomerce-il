import { plainText } from "@/lib/marketing/feed";
import type { ShippingSettings } from "@/lib/shipping/settings";

/** Search metadata and structured data for merchants' stores. Only facts the store itself shows. */

const MAX_DESCRIPTION = 160;

const money = (agorot: number) =>
  `${Math.trunc(agorot / 100)}.${String(agorot % 100).padStart(2, "0")}`;

/** Cuts at a word, so a search result never ends in half a word. */
export function clip(text: string, max = MAX_DESCRIPTION): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > max / 2 ? space : cut.length).replace(/[\s,.:;]+$/, "")}…`;
}

const andMore = (names: string[], limit: number) =>
  names.slice(0, limit).join(", ") + (names.length > limit ? " ועוד" : "");

export function productDescription(
  p: { title: string; descriptionMd: string; category: string | null },
  storeName: string,
): string {
  const own = plainText(p.descriptionMd);
  if (own) return clip(own);
  return clip(
    `${p.title}${p.category ? `, ${p.category}` : ""}. להזמנה באתר ${storeName}.`,
  );
}

export function categoryDescription(
  category: string,
  storeName: string,
  titles: string[],
): string {
  return clip(
    titles.length
      ? `${category} באתר ${storeName}: ${andMore(titles, 4)}.`
      : `${category} באתר ${storeName}.`,
  );
}

export function homeDescription(
  storeName: string,
  categories: string[],
): string {
  return clip(
    categories.length
      ? `החנות של ${storeName}: ${andMore(categories, 5)}. הזמנה באתר.`
      : `החנות של ${storeName}. הזמנה באתר.`,
  );
}

/** The merchant's own title wins; the store name is added when it is missing from it. */
export function homeTitle(storeName: string, own?: string | null): string {
  if (!own) return storeName;
  return own.includes(storeName) ? own : `${own} | ${storeName}`;
}

type SeoProduct = {
  slug: string;
  title: string;
  images: { url: string }[];
  category: { name: string; slug: string } | null;
  variants: {
    title: string;
    sku: string | null;
    priceAgorot: number;
    inStock: boolean;
  }[];
};

export function productJsonLd(
  p: SeoProduct,
  store: { name: string; base: string },
  description: string,
  shipping: ShippingSettings,
) {
  const abs = (u: string) => (u.startsWith("/") ? `${store.base}${u}` : u);
  const url = `${store.base}/products/${encodeURIComponent(p.slug)}`;
  const single = p.variants.length === 1;
  const offers = p.variants.map((v) => ({
    "@type": "Offer",
    ...(single ? {} : { name: v.title }),
    ...(v.sku ? { sku: v.sku } : {}),
    url,
    priceCurrency: "ILS",
    price: money(v.priceAgorot),
    availability: v.inStock
      ? "https://schema.org/InStock"
      : "https://schema.org/OutOfStock",
    seller: { "@type": "Organization", name: store.name },
    // By weight the rate depends on the whole order: nothing exact to state, so nothing is stated.
    ...(shipping.deliveryEnabled && shipping.weightTiers.length === 0
      ? {
          shippingDetails: {
            "@type": "OfferShippingDetails",
            shippingRate: {
              "@type": "MonetaryAmount",
              currency: "ILS",
              value: money(
                shipping.freeOverAgorot !== null &&
                  v.priceAgorot >= shipping.freeOverAgorot
                  ? 0
                  : shipping.flatRateAgorot,
              ),
            },
            shippingDestination: {
              "@type": "DefinedRegion",
              addressCountry: "IL",
            },
          },
        }
      : {}),
    // A link, not "14 days": food and made-to-order goods are exempt, and the policy page says so.
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      merchantReturnLink: `${store.base}/returns`,
    },
  }));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    description,
    url,
    ...(p.images.length ? { image: p.images.map((i) => abs(i.url)) } : {}),
    ...(single && p.variants[0].sku ? { sku: p.variants[0].sku } : {}),
    ...(p.category ? { category: p.category.name } : {}),
    ...(offers.length ? { offers: single ? offers[0] : offers } : {}),
  };
}

export function breadcrumbsJsonLd(
  base: string,
  trail: { name: string; path: string }[],
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: t.path === "/" ? base : `${base}${t.path}`,
    })),
  };
}

export function storeWebsiteJsonLd(store: { name: string; base: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: store.name,
    url: store.base,
    inLanguage: "he-IL",
  };
}
