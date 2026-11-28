import { sql } from "drizzle-orm";
import { withStore } from "@/lib/db/with-store";
import type { Db } from "@/lib/db/client";

const TZ = "Asia/Jerusalem";
const REVENUE = sql`('paid','preparing','ready','shipped','completed')`;

/** Conversations, messages, chat orders and message usage for a date range (Israel time). */
export function chatStats(
  storeId: string,
  p: { from: string; to: string },
  db?: Db,
) {
  return withStore(
    storeId,
    async (tx) => {
      const start = sql`(${p.from}::date::timestamp at time zone ${TZ})`;
      const end = sql`((${p.to}::date + 1)::timestamp at time zone ${TZ})`;
      const conv = await tx.execute<{
        channel: string;
        conversations: string;
        waiting: string;
      }>(sql`
        select channel, count(*) as conversations, count(*) filter (where mode = 'human') as waiting
        from conversations where last_message_at >= ${start} and last_message_at < ${end} group by channel`);
      const msgs = await tx.execute<{
        channel: string;
        direction: string;
        author: string;
        n: string;
      }>(sql`
        select c.channel, m.direction, m.author, count(*) as n
        from chat_messages m join conversations c on c.id = m.conversation_id
        where m.created_at >= ${start} and m.created_at < ${end} group by 1, 2, 3`);
      const ord = await tx.execute<{
        channel: string;
        orders: string;
        revenue: string;
      }>(sql`
        select channel, count(*) as orders, coalesce(sum(total_agorot), 0) as revenue
        from orders where channel in ('whatsapp','telegram') and status in ${REVENUE}
          and paid_at >= ${start} and paid_at < ${end} group by channel`);
      const usage = await tx.execute<{
        month: string;
        channel: string;
        category: string;
        count: number;
      }>(sql`
        select month, channel, category, count from message_usage
        where month >= to_char(${start} at time zone ${TZ}, 'YYYY-MM') and month <= to_char(${end} at time zone ${TZ}, 'YYYY-MM')
        order by month, channel, category`);
      const channels = ["whatsapp", "telegram"].map((ch) => {
        const c = conv.rows.find((r) => r.channel === ch);
        const o = ord.rows.find((r) => r.channel === ch);
        const count = (dir: string, author?: string) =>
          msgs.rows
            .filter(
              (m) =>
                m.channel === ch &&
                m.direction === dir &&
                (!author || m.author === author),
            )
            .reduce((n, m) => n + Number(m.n), 0);
        return {
          channel: ch,
          conversations: Number(c?.conversations ?? 0),
          waiting_for_human: Number(c?.waiting ?? 0),
          messages_in: count("in"),
          messages_out_ai: count("out", "bot"),
          messages_out_human: count("out", "agent"),
          paid_orders: Number(o?.orders ?? 0),
          revenue_agorot: Number(o?.revenue ?? 0),
        };
      });
      return { from: p.from, to: p.to, channels, usage: usage.rows };
    },
    db,
  );
}
