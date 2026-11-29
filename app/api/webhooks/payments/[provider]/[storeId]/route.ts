import { after } from "next/server";
import { z } from "zod";
import { log } from "@/lib/log";
import { parsePaymentOrderRef } from "@/lib/orders/checkout";
import { processPaymentEvent } from "@/lib/orders/payments";
import { runOutbox } from "@/lib/outbox/worker";
import { getStorePaymentProvider } from "@/lib/payments/store";
import { clientIp, rateLimit } from "@/lib/ratelimit";
import { invalidateStoreFromRoute } from "@/lib/storefront/revalidate";

/**
 * Payment webhook for a store's OWN terminal. The event is verified with that store's credentials
 * (Cardcom: the result is fetched server-side), and it must belong to the same store as the URL.
 */
export async function POST(
  req: Request,
  { params }: { params: Promise<{ provider: string; storeId: string }> },
) {
  const { provider: name, storeId } = await params;
  if (!z.string().uuid().safeParse(storeId).success)
    return Response.json({ error: "not_found" }, { status: 404 });
  if (!(await rateLimit(`pay-webhook:${clientIp(req)}`, 300, 60)))
    return Response.json({ error: "rate_limited" }, { status: 429 });

  let resolved;
  try {
    resolved = await getStorePaymentProvider(storeId);
  } catch {
    return Response.json({ error: "payments_unavailable" }, { status: 503 });
  }
  if (!resolved.own || resolved.provider.name !== name)
    return Response.json({ error: "unknown_provider" }, { status: 404 });

  let event;
  try {
    event = await resolved.provider.verifyWebhook(req);
  } catch {
    return Response.json({ error: "invalid_webhook" }, { status: 400 });
  }
  if (parsePaymentOrderRef(event.orderId)?.storeId !== storeId) {
    log.warn("payment.webhook_store_mismatch", { storeId });
    return Response.json({ error: "invalid_webhook" }, { status: 400 });
  }

  const result = await processPaymentEvent(name, event);
  if (result.status === "paid") {
    invalidateStoreFromRoute(storeId);
    after(() =>
      runOutbox().catch((e) => log.error("outbox.failed", e, { storeId })),
    );
  }
  return Response.json({ status: result.status });
}
