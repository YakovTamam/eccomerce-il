import Link from "next/link";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { readNotifications } from "@/lib/notifications/settings";
import { saveNotificationsAction } from "../commerce-actions";
import { formatAgorot } from "@/lib/catalog/money";
import { listOrders } from "@/lib/orders/service";
import { memberLinks } from "@/lib/assistant/service";
import { canUseAssistant } from "@/lib/assistant/quota";
import { ORDER_STATUSES, STATUS_LABELS } from "@/lib/orders/status";
import { unpaidMethodLabel } from "@/lib/payments/offline";

export const metadata = { title: "הזמנות | איקומרס.ישראל" };

export default async function OrdersPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const { storeId } = await params;
  const { user, role } = await requireStoreAccess(storeId);
  const status = z.enum(ORDER_STATUSES).safeParse((await searchParams).status);
  const items = await listOrders(storeId, {
    status: status.success ? status.data : undefined,
  });
  const base = `/stores/${storeId}/orders`;
  const [st] = await withStore(storeId, (tx) =>
    tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId)),
  );
  const notify = readNotifications(st?.settings);
  const tgLinked = (await memberLinks(storeId, user.id)).some(
    (l) => l.channel === "telegram" && l.linkedAt,
  );
  return (
    <main className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">הזמנות</h1>
      <form
        action={saveNotificationsAction}
        className="flex flex-wrap items-center gap-3 rounded-md bg-neutral-100 p-3"
      >
        <input type="hidden" name="storeId" value={storeId} />
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="newOrderEmail"
            defaultChecked={notify.newOrderEmail}
          />
          לשלוח לבעלי החנות מייל על כל הזמנה חדשה ששולמה
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="newOrderTelegram"
            defaultChecked={notify.newOrderTelegram}
          />
          ולשלוח הודעה בטלגרם
        </label>
        <button className="rounded-md border border-neutral-700 px-3 py-1 font-semibold">
          שמירה
        </button>
        {canUseAssistant(role) && (
          <p className="w-full text-sm">
            {tgLinked ? (
              "הטלגרם שלכם מחובר: הודעה על כל הזמנה חדשה תגיע אליכם לשם."
            ) : (
              <>
                כדי לקבל הודעות בטלגרם, חברו את הטלגרם שלכם בעמוד{" "}
                <Link
                  href={`/stores/${storeId}/assistant`}
                  className="underline"
                >
                  העוזר החכם
                </Link>
                .
              </>
            )}
          </p>
        )}
      </form>
      <nav aria-label="סינון לפי סטטוס" className="flex flex-wrap gap-3">
        <Link
          href={base}
          className={status.success ? "underline" : "font-bold"}
          aria-current={status.success ? undefined : "page"}
        >
          הכול
        </Link>
        {ORDER_STATUSES.map((s) => (
          <Link
            key={s}
            href={`${base}?status=${s}`}
            className={
              status.success && status.data === s ? "font-bold" : "underline"
            }
            aria-current={
              status.success && status.data === s ? "page" : undefined
            }
          >
            {STATUS_LABELS[s]}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <p>אין הזמנות.</p>
      ) : (
        <table className="w-full">
          <caption className="sr-only">רשימת הזמנות</caption>
          <thead>
            <tr>
              {["מספר", "תאריך", "לקוח", "סטטוס", "ערוץ", "סכום"].map((h) => (
                <th key={h} scope="col" className="p-2 text-start">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id} className="border-t border-neutral-200">
                <td className="p-2">
                  <Link className="underline" href={`${base}/${o.id}`}>
                    #{o.number}
                  </Link>
                </td>
                <td className="p-2">{o.createdAt.toLocaleString("he-IL")}</td>
                <td className="p-2">{o.customerName ?? "—"}</td>
                <td className="p-2">
                  {STATUS_LABELS[o.status]}
                  {unpaidMethodLabel(o) && ` (${unpaidMethodLabel(o)})`}
                </td>
                <td className="p-2">{o.channel}</td>
                <td className="p-2">{formatAgorot(o.totalAgorot)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
