import { sql } from "drizzle-orm";
import { withStore } from "@/lib/db/with-store";
import type { Db } from "@/lib/db/client";

const TZ = "Asia/Jerusalem";
const REVENUE = sql`('paid','preparing','ready','shipped','completed')`;

export type AttributionGroup = "source" | "campaign";
export type AttributionRow = {
  source: string;
  medium: string;
  campaign: string | null;
  orders: number;
  revenue_agorot: number;
  avg_order_agorot: number;
  share: number; // 0..1 of revenue in the range
};

/**
 * Paid revenue by marketing source (last non-direct touch, see lib/marketing/attribution).
 * Dates are YYYY-MM-DD in Israel time, by payment date. Orders without attribution are "(direct)".
 */
export function attributionReport(
  storeId: string,
  p: { from: string; to: string; groupBy: AttributionGroup },
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) => {
      const start = sql`(${p.from}::date::timestamp at time zone ${TZ})`;
      const end = sql`((${p.to}::date + 1)::timestamp at time zone ${TZ})`;
      const campaign =
        p.groupBy === "campaign"
          ? sql`nullif(o.attribution->>'campaign', '')`
          : sql`null::text`;
      const r = await tx.execute<{
        source: string;
        medium: string;
        campaign: string | null;
        orders: string;
        revenue: string;
      }>(sql`
        select coalesce(nullif(o.attribution->>'source', ''), '(direct)') as source,
               coalesce(nullif(o.attribution->>'medium', ''), '(none)') as medium,
               ${campaign} as campaign,
               count(*) as orders, sum(o.total_agorot) as revenue
        from orders o
        where o.status in ${REVENUE} and o.paid_at >= ${start} and o.paid_at < ${end}
        group by 1, 2, 3 order by revenue desc limit 100`);
      const total = r.rows.reduce((n, x) => n + Number(x.revenue), 0);
      const rows: AttributionRow[] = r.rows.map((x) => ({
        source: x.source,
        medium: x.medium,
        campaign: x.campaign,
        orders: Number(x.orders),
        revenue_agorot: Number(x.revenue),
        avg_order_agorot: Math.round(Number(x.revenue) / Number(x.orders)),
        share: total ? Number(x.revenue) / total : 0,
      }));
      return {
        from: p.from,
        to: p.to,
        group_by: p.groupBy,
        total_revenue_agorot: total,
        total_orders: rows.reduce((n, x) => n + x.orders, 0),
        rows,
        model:
          "Last non-direct touch within 30 days (UTM tags, ad click ids, or the referring site).",
      };
    },
    db,
  );
}
