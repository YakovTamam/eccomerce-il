/**
 * Product feed in Google Merchant RSS 2.0 format (also accepted by Meta Commerce Manager as a data feed).
 * One item per variant, grouped by product. Prices are VAT-inclusive ILS from integer agorot.
 * Products without an image are left out (both platforms reject them) and counted.
 */
export type FeedProduct = {
  id: string;
  slug: string;
  title: string;
  descriptionMd: string;
  images: { url: string; alt: string }[];
  category: string | null;
  variants: {
    id: string;
    title: string;
    sku: string | null;
    priceAgorot: number;
    compareAtAgorot: number | null;
    inStock: boolean;
  }[];
};

const esc = (s: string) =>
  s
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const money = (a: number) =>
  `${Math.trunc(a / 100)}.${String(a % 100).padStart(2, "0")} ILS`;
/** Markdown → plain text, max 5000 chars (Google's limit). */
export const plainText = (md: string) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_>`~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 5000);
const DEFAULT_VARIANT = /^(רגיל|ברירת מחדל|default)$/i;

export function buildProductFeed(
  store: { name: string; base: string },
  products: FeedProduct[],
) {
  const abs = (u: string) => (u.startsWith("/") ? `${store.base}${u}` : u);
  let skipped = 0;
  const items: string[] = [];
  for (const p of products) {
    if (!p.images.length || !p.variants.length) {
      skipped++;
      continue;
    }
    const description = plainText(p.descriptionMd) || p.title;
    const extra = p.images
      .slice(1, 11)
      .map(
        (i) =>
          `<g:additional_image_link>${esc(abs(i.url))}</g:additional_image_link>`,
      );
    for (const v of p.variants) {
      const single = p.variants.length === 1 || DEFAULT_VARIANT.test(v.title);
      const onSale =
        v.compareAtAgorot !== null && v.compareAtAgorot > v.priceAgorot;
      const fields = [
        `<g:id>${esc(v.id)}</g:id>`,
        `<g:item_group_id>${esc(p.id)}</g:item_group_id>`,
        `<g:title>${esc((single ? p.title : `${p.title} - ${v.title}`).slice(0, 150))}</g:title>`,
        `<g:description>${esc(description)}</g:description>`,
        `<g:link>${esc(`${store.base}/products/${encodeURIComponent(p.slug)}`)}</g:link>`,
        `<g:image_link>${esc(abs(p.images[0].url))}</g:image_link>`,
        ...extra,
        `<g:availability>${v.inStock ? "in_stock" : "out_of_stock"}</g:availability>`,
        `<g:price>${money(onSale ? v.compareAtAgorot! : v.priceAgorot)}</g:price>`,
        ...(onSale
          ? [`<g:sale_price>${money(v.priceAgorot)}</g:sale_price>`]
          : []),
        `<g:condition>new</g:condition>`,
        `<g:brand>${esc(store.name)}</g:brand>`,
        ...(v.sku
          ? [`<g:mpn>${esc(v.sku)}</g:mpn>`]
          : [`<g:identifier_exists>no</g:identifier_exists>`]),
        ...(p.category
          ? [`<g:product_type>${esc(p.category)}</g:product_type>`]
          : []),
      ];
      items.push(`    <item>\n      ${fields.join("\n      ")}\n    </item>`);
    }
  }
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">\n  <channel>\n` +
    `    <title>${esc(store.name)}</title>\n    <link>${esc(store.base)}</link>\n` +
    `    <description>${esc(`מוצרים של ${store.name}`)}</description>\n` +
    items.join("\n") +
    `\n  </channel>\n</rss>\n`;
  return { xml, items: items.length, skipped };
}
