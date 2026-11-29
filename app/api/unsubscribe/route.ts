import { connection } from "next/server";
import { z } from "zod";
import { optOutByLink } from "@/lib/marketing/abandoned";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { storeOriginById } from "@/lib/storefront/urls-db";

/**
 * RFC 8058 one-click unsubscribe target (List-Unsubscribe header). Mail providers POST
 * "List-Unsubscribe=One-Click" here; the signed token is bound to the store, so the storeId in the
 * query can't be swapped. Browsers opening it (GET) are sent to the store's confirm page instead.
 */
const q = z.object({ s: z.string().uuid(), t: z.string().max(200) });

function parse(req: Request) {
  const u = new URL(req.url);
  return q.safeParse({
    s: u.searchParams.get("s"),
    t: u.searchParams.get("t"),
  });
}

export async function POST(req: Request) {
  await connection();
  if (!(await rateLimit(`unsub:${clientIp(req)}`, 60, 60)))
    return new Response("Too many requests", { status: 429 });
  const p = parse(req);
  if (!p.success || !(await optOutByLink(p.data.s, p.data.t)))
    return new Response("Invalid link", { status: 400 });
  return new Response("Unsubscribed", { status: 200 });
}

export async function GET(req: Request) {
  await connection();
  const p = parse(req);
  if (!p.success) return new Response("Invalid link", { status: 400 });
  const base = await storeOriginById(p.data.s);
  if (!base) return new Response("Not found", { status: 404 });
  return Response.redirect(
    `${base}/unsubscribe?t=${encodeURIComponent(p.data.t)}`,
    303,
  );
}
