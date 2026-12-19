import { and, eq } from "drizzle-orm";
import { audit } from "@/lib/audit/log";
import { orders, payments } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import type { Db } from "@/lib/db/client";
import { isOffline } from "@/lib/payments/offline";
import type { PaymentEvent } from "@/lib/payments/provider";
import { parsePaymentOrderRef } from "./checkout";
import {
  enqueueNewOrderNotices,
  enqueuePaidJobs,
  reserveOrder,
} from "./effects";
import { OrderError } from "./service";

export type PaymentResult =
  | { status: "paid"; storeId: string; orderId: string; oversold: boolean }
  | {
      status:
        | "duplicate"
        | "unknown_order"
        | "amount_mismatch"
        | "payment_failed"
        | "invalid_ref";
    };

/**
 * Applies a VERIFIED payment event. Idempotent: the order row is locked and only a
 * `pending_payment` → `paid` transition has side effects (stock, coupon usage, invoice, email).
 * A replayed webhook therefore changes nothing.
 */
export async function processPaymentEvent(
  providerName: string,
  event: PaymentEvent,
  db?: Db,
): Promise<PaymentResult> {
  if (event.orderId.startsWith("fuel:")) {
    // An assistant fuel top-up paid on the platform's payment page (ADR 0033).
    const { processFuelPayment } = await import("@/lib/assistant/fuel");
    const r = await processFuelPayment(providerName, event, db);
    return r.status === "paid"
      ? {
          status: "paid",
          storeId: r.storeId,
          orderId: event.orderId,
          oversold: false,
        }
      : { status: r.status };
  }
  const ref = parsePaymentOrderRef(event.orderId);
  if (!ref) return { status: "invalid_ref" };
  const { storeId, orderId } = ref;

  return withStore(
    storeId,
    async (tx): Promise<PaymentResult> => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .for("update");
      if (!order) return { status: "unknown_order" };

      if (event.status === "failed") {
        await tx
          .update(payments)
          .set({ status: "failed", raw: event.raw as object })
          .where(
            and(
              eq(payments.provider, providerName),
              eq(payments.providerRef, event.providerRef),
              eq(payments.status, "pending"),
            ),
          );
        return { status: "payment_failed" };
      }

      if (order.status !== "pending_payment") return { status: "duplicate" };
      // An offline order is already reserved; only the store can mark it paid (markOfflineOrderPaid).
      if (order.paymentMethod !== "card") return { status: "duplicate" };

      if (event.amountAgorot !== order.totalAgorot) {
        // Never mark an order paid for a different amount than the server computed.
        await tx
          .update(payments)
          .set({
            status: "failed",
            raw: {
              mismatch: {
                expected: order.totalAgorot,
                got: event.amountAgorot,
              },
              event: event.raw,
            },
          })
          .where(
            and(
              eq(payments.provider, providerName),
              eq(payments.providerRef, event.providerRef),
            ),
          );
        return { status: "amount_mismatch" };
      }

      const [paid] = await tx
        .update(orders)
        .set({ status: "paid", paidAt: new Date() })
        .where(
          and(eq(orders.id, orderId), eq(orders.status, "pending_payment")),
        )
        .returning({ id: orders.id });
      if (!paid) return { status: "duplicate" };

      await tx
        .insert(payments)
        .values({
          storeId,
          orderId,
          provider: providerName,
          providerRef: event.providerRef,
          status: "paid",
          amountAgorot: event.amountAgorot,
          raw: event.raw as object,
        })
        .onConflictDoUpdate({
          target: [payments.provider, payments.providerRef],
          set: { status: "paid", raw: event.raw as object },
        });

      const { oversold } = await reserveOrder(tx, order);
      await enqueuePaidJobs(tx, storeId, order);
      await enqueueNewOrderNotices(tx, storeId, orderId);
      return { status: "paid", storeId, orderId, oversold };
    },
    db,
  );
}

/**
 * The store confirms that an offline order (cash / transfer / Bit) was paid (ADR 0038). Stock was reserved
 * when the order was placed, so this only records the payment and runs the paid jobs (invoice, receipt).
 * Idempotent: the row is locked and only `pending_payment` → `paid` changes anything. Audited.
 */
export async function markOfflineOrderPaid(
  storeId: string,
  orderId: string,
  userId: string,
  db?: Db,
): Promise<{ changed: boolean }> {
  return withStore(
    storeId,
    async (tx) => {
      const [order] = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .for("update");
      if (!order) throw new OrderError("ההזמנה לא נמצאה");
      if (!isOffline(order.paymentMethod))
        throw new OrderError(
          "הזמנה בכרטיס אשראי מסומנת כשולמה רק לפי אישור חברת הסליקה",
        );
      if (order.status !== "pending_payment") return { changed: false };
      await tx
        .update(orders)
        .set({ status: "paid", paidAt: new Date() })
        .where(eq(orders.id, orderId));
      await tx
        .insert(payments)
        .values({
          storeId,
          orderId,
          provider: `offline:${order.paymentMethod}`,
          providerRef: orderId,
          status: "paid",
          amountAgorot: order.totalAgorot,
          raw: { markedBy: userId },
        })
        .onConflictDoNothing();
      await enqueuePaidJobs(tx, storeId, order);
      await audit(
        tx,
        storeId,
        { type: "user", id: userId },
        {
          action: "order.mark_paid",
          entity: "order",
          entityId: orderId,
          before: { status: order.status },
          after: {
            status: "paid",
            paymentMethod: order.paymentMethod,
            totalAgorot: order.totalAgorot,
          },
        },
      );
      return { changed: true };
    },
    db,
  );
}
