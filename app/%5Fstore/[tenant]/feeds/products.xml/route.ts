import { connection } from "next/server";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { getFeedData, getStorefrontStore } from "@/lib/storefront/data";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { buildProductFeed } from "@/lib/marketing/feed";

/** Public product feed for Google Merchant Center / Meta Commerce Manager (active products only). */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ tenant: string }> },
) {
  await connection(); // tenants are only known at runtime
  if (!(await rateLimit(`feed:${clientIp(req)}`, 60, 60)))
    return new Response("Too many requests", { status: 429 });
  const { tenant } = await params;
  const store = await getStorefrontStore(decodeURIComponent(tenant));
  if (!store) return new Response("Not found", { status: 404 });
  const feed = buildProductFeed(
    { name: store.name, base: storeBaseUrl(store) },
    await getFeedData(store.id),
  );
  return new Response(feed.xml, {
    headers: {
      "content-type": "application/xml; charset=utf-8",
      "cache-control": "public, max-age=900",
      "x-feed-items": String(feed.items),
      "x-feed-skipped-no-image": String(feed.skipped),
    },
  });
}
