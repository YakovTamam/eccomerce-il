import { and, eq, inArray, sql } from "drizzle-orm";
import {
  carts,
  discounts,
  orderItems,
  orders,
  productVariants,
} from "@/lib/db/schema";
import type { StoreTx } from "@/lib/db/with-store";
import { enqueue } from "@/lib/outbox/enqueue";

type OrderRow = typeof orders.$inferSelect;

/**
 * Commits the order's goods: decrement tracked stock (clamped at 0, flagged when oversold), count the
 * coupon use, convert the cart. Card orders run it when paid; offline orders when placed (ADR 0038).
 */
export async function reserveOrder(
  tx: StoreTx,
  order: Pick<OrderRow, "id" | "discountCode" | "cartId">,
): Promise<{ oversold: boolean }> {
  let oversold = false;
  const items = await tx
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id));
  for (const it of items) {
    if (!it.variantId) continue;
    const [v] = await tx
      .select({
        stockQty: productVariants.stockQty,
        trackStock: productVariants.trackStock,
      })
      .from(productVariants)
      .where(eq(productVariants.id, it.variantId))
      .for("update");
    if (!v?.trackStock) continue;
    if (v.stockQty < it.qty) oversold = true;
    await tx
      .update(productVariants)
      .set({
        stockQty: sql`greatest(${productVariants.stockQty} - ${it.qty}, 0)`,
      })
      .where(eq(productVariants.id, it.variantId));
  }
  if (oversold) {
    await tx
      .update(orders)
      .set({
        notes: sql`${orders.notes} || E'\n[מערכת] חוסר מלאי בעת ההזמנה — נדרש טיפול ידני'`,
      })
      .where(eq(orders.id, order.id));
  }
  if (order.discountCode) {
    await tx
      .update(discounts)
      .set({ usedCount: sql`${discounts.usedCount} + 1` })
      .where(eq(discounts.code, order.discountCode));
  }
  if (order.cartId)
    await tx
      .update(carts)
      .set({ status: "converted" })
      .where(eq(carts.id, order.cartId));
  return { oversold };
}

/** Undo of reserveOrder for an offline order cancelled before payment: stock and coupon use come back. */
export async function releaseOrder(
  tx: StoreTx,
  order: Pick<OrderRow, "id" | "discountCode">,
) {
  const items = (
    await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id))
  ).filter((i) => i.variantId);
  if (items.length) {
    const tracked = new Set(
      (
        await tx
          .select({ id: productVariants.id })
          .from(productVariants)
          .where(
            and(
              inArray(
                productVariants.id,
                items.map((i) => i.variantId as string),
              ),
              eq(productVariants.trackStock, true),
            ),
          )
      ).map((r) => r.id),
    );
    for (const it of items) {
      if (!tracked.has(it.variantId as string)) continue;
      await tx
        .update(productVariants)
        .set({ stockQty: sql`${productVariants.stockQty} + ${it.qty}` })
        .where(eq(productVariants.id, it.variantId as string));
    }
  }
  if (order.discountCode)
    await tx
      .update(discounts)
      .set({ usedCount: sql`greatest(${discounts.usedCount} - 1, 0)` })
      .where(eq(discounts.code, order.discountCode));
}

/** "New order" e-mail and Telegram message to the business (each checks the store's own switches). */
export async function enqueueNewOrderNotices(
  tx: StoreTx,
  storeId: string,
  orderId: string,
) {
  await enqueue(
    tx,
    storeId,
    "notify_merchant_order",
    { orderId },
    `merchant:${orderId}`,
  );
  await enqueue(
    tx,
    storeId,
    "assistant_order_notify",
    { orderId },
    `merchant-tg:${orderId}`,
  );
}

/** What happens once money is in: invoice-receipt, the customer's confirmation, the chat notice, the CAPI event. */
export async function enqueuePaidJobs(
  tx: StoreTx,
  storeId: string,
  order: Pick<OrderRow, "id" | "channel" | "attribution">,
) {
  const orderId = order.id;
  await enqueue(
    tx,
    storeId,
    "create_invoice",
    { orderId },
    `invoice:${orderId}`,
  );
  await enqueue(
    tx,
    storeId,
    "send_order_email",
    { orderId },
    `email-paid:${orderId}`,
  );
  if (order.channel === "whatsapp" || order.channel === "telegram")
    await enqueue(
      tx,
      storeId,
      "chat_order_paid",
      { orderId },
      `chat-paid:${orderId}`,
    );
  // Server-side conversion only when the shopper consented (the worker also checks the store is configured).
  if ((order.attribution as { consent?: unknown } | null)?.consent === true)
    await enqueue(
      tx,
      storeId,
      "meta_capi_purchase",
      { orderId },
      `capi:${orderId}`,
    );
}
