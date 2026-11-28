import { and, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { audit } from "@/lib/audit/log";
import type { Db } from "@/lib/db/client";
import { conversations, customers, orders, payments } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";

/**
 * Customers of a store and erasure on request (Privacy Protection Law, Amendment 13).
 * Erasure removes personal data everywhere we hold it, but keeps the orders themselves (amounts, items,
 * invoices) because accounting law requires them — without anything that identifies the person.
 */
export const ERASED_NAME = "לקוח שנמחק";

export function listCustomers(storeId: string, q = "", db?: Db) {
  return withStore(
    storeId,
    async (tx) => {
      const term = q.trim().replace(/[%_\\]/g, "\\$&");
      const rows = await tx
        .select({
          id: customers.id,
          name: customers.name,
          phone: customers.phoneE164,
          email: customers.email,
          marketingOptIn: customers.marketingOptIn,
          optInAt: customers.optInAt,
          createdAt: customers.createdAt,
          // qualified on purpose: a bare "id" inside the subquery would bind to orders.id
          orders: sql<number>`(select count(*)::int from orders o where o.customer_id = "customers"."id")`,
        })
        .from(customers)
        .where(
          term
            ? or(
                ilike(customers.name, `%${term}%`),
                ilike(customers.phoneE164, `%${term.replace(/^0/, "")}%`),
                ilike(customers.email, `%${term}%`),
              )
            : undefined,
        )
        .orderBy(desc(customers.createdAt))
        .limit(200);
      return rows.map((r) => ({ ...r, erased: r.phone.startsWith("erased:") }));
    },
    db,
  );
}

export class CustomerError extends Error {}

export function eraseCustomer(
  storeId: string,
  customerId: string,
  actorUserId: string,
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) => {
      const [c] = await tx
        .select()
        .from(customers)
        .where(eq(customers.id, customerId))
        .for("update");
      if (!c) throw new CustomerError("הלקוח לא נמצא");
      if (c.phoneE164.startsWith("erased:"))
        throw new CustomerError("פרטי הלקוח כבר נמחקו");

      const orderRows = await tx
        .select({ id: orders.id })
        .from(orders)
        .where(eq(orders.customerId, c.id));
      const orderIds = orderRows.map((o) => o.id);
      if (orderIds.length) {
        await tx
          .update(orders)
          .set({
            shippingAddress: null,
            notes: "",
            attribution: sql`case when ${orders.attribution} is null then null else ${orders.attribution} - 'fbp' - 'fbc' end`,
          })
          .where(inArray(orders.id, orderIds));
        // provider payloads can echo the payer's name/phone
        await tx
          .update(payments)
          .set({ raw: {} })
          .where(inArray(payments.orderId, orderIds));
      }
      const convs = await tx
        .delete(conversations)
        .where(
          or(
            eq(conversations.customerId, c.id),
            and(eq(conversations.phoneE164, c.phoneE164)),
          ),
        )
        .returning({ id: conversations.id });
      await tx
        .update(customers)
        .set({
          name: ERASED_NAME,
          phoneE164: `erased:${c.id}`,
          email: null,
          marketingOptIn: false,
          optInAt: null,
        })
        .where(eq(customers.id, c.id));
      // no personal data in the audit entry itself
      await audit(
        tx,
        storeId,
        { type: "user", id: actorUserId },
        {
          action: "customer.erase",
          entity: "customer",
          entityId: c.id,
          after: {
            orders_kept_anonymised: orderIds.length,
            conversations_deleted: convs.length,
          },
        },
      );
      return { orders: orderIds.length, conversations: convs.length };
    },
    db,
  );
}
