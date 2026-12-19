import { outboxJobs } from "@/lib/db/schema";
import type { StoreTx } from "@/lib/db/with-store";

export type JobType =
  | "create_invoice"
  | "send_order_email"
  | "send_order_placed_email"
  | "send_status_email"
  | "meta_capi_purchase"
  | "notify_merchant_order"
  | "abandoned_cart_email"
  | "product_import"
  | "chat_reply"
  | "chat_order_paid"
  | "chat_order_status"
  | "chat_handoff_notify"
  | "assistant_reply"
  | "assistant_order_notify";

/** Transactional outbox: call inside the same withStore() transaction as the state change. Idempotent via dedupeKey. */
export async function enqueue(
  tx: StoreTx,
  storeId: string,
  type: JobType,
  payload: Record<string, unknown>,
  dedupeKey: string,
) {
  await tx
    .insert(outboxJobs)
    .values({ storeId, type, payload, dedupeKey })
    .onConflictDoNothing({
      target: [outboxJobs.storeId, outboxJobs.dedupeKey],
    });
}
