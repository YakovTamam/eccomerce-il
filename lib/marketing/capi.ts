import { createHash } from "node:crypto";
import type { OrderAttribution } from "./attribution";

/**
 * Meta Conversions API: a server-side Purchase, sent only for orders whose shopper consented.
 * Same event_id as the browser pixel's Purchase (the order id), so Meta de-duplicates the two.
 * Personal data is normalized and SHA-256 hashed before it leaves the server.
 */
export const META_GRAPH_VERSION = "v21.0";

const sha = (s: string) => createHash("sha256").update(s).digest("hex");
export const hashEmail = (e: string) => sha(e.trim().toLowerCase());
/** E.164 without "+" (Meta's expected phone format), e.g. +972501234567 → 972501234567. */
export const hashPhone = (p: string) => sha(p.replace(/\D/g, ""));

export type CapiOrder = {
  id: string;
  totalAgorot: number;
  createdAt: Date;
  paidAt: Date | null;
  attribution: OrderAttribution | null;
  customer: { email: string | null; phoneE164: string } | null;
  items: { variantId: string | null; qty: number }[];
};

export function purchaseEvent(order: CapiOrder, eventSourceUrl: string) {
  const a = order.attribution;
  const user_data: Record<string, unknown> = {};
  if (order.customer?.email) user_data.em = [hashEmail(order.customer.email)];
  if (order.customer?.phoneE164)
    user_data.ph = [hashPhone(order.customer.phoneE164)];
  if (a?.fbp) user_data.fbp = a.fbp;
  if (a?.fbc) user_data.fbc = a.fbc;
  const ids = order.items.flatMap((i) => (i.variantId ? [i.variantId] : []));
  return {
    event_name: "Purchase",
    event_time: Math.floor((order.paidAt ?? order.createdAt).getTime() / 1000),
    event_id: order.id,
    action_source: "website",
    event_source_url: eventSourceUrl,
    user_data,
    custom_data: {
      currency: "ILS",
      value: order.totalAgorot / 100,
      content_type: "product",
      content_ids: ids,
      num_items: order.items.reduce((n, i) => n + i.qty, 0),
    },
  };
}

/** Returns "sent" | "skipped:<reason>". Throws on API errors so the outbox retries. */
export async function sendCapiPurchase(
  opts: {
    pixelId: string | null;
    token: string | null;
    order: CapiOrder;
    eventSourceUrl: string;
  },
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  if (!opts.pixelId || !opts.token) return "skipped:not_configured";
  if (!opts.order.attribution?.consent) return "skipped:no_consent";
  const res = await fetchImpl(
    `https://graph.facebook.com/${META_GRAPH_VERSION}/${opts.pixelId}/events`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        data: [purchaseEvent(opts.order, opts.eventSourceUrl)],
        access_token: opts.token,
      }),
      signal: AbortSignal.timeout(10_000),
    },
  );
  if (!res.ok) {
    const body = (await res.text()).slice(0, 300);
    throw new Error(`meta capi ${res.status}: ${body}`);
  }
  return "sent";
}
