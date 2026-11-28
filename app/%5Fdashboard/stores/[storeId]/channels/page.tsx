import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { requireStoreAccess } from "@/lib/auth/access";
import { stores } from "@/lib/db/schema";
import { withStore } from "@/lib/db/with-store";
import { channelStatus } from "@/lib/chat/channels-status";
import { readAiSettings } from "@/lib/chat/settings";
import { chatStats } from "@/lib/chat/stats";
import { usageMonth } from "@/lib/chat/service";
import {
  AiSettingsForm,
  TelegramConnectForm,
} from "@/components/dashboard/chat";
import { disconnectTelegramAction } from "../chat-actions";

export const metadata = { title: "ערוצי צ׳אט | איקומרס.ישראל" };

export default async function ChannelsPage({
  params,
}: {
  params: Promise<{ storeId: string }>;
}) {
  await connection();
  const { storeId } = await params;
  await requireStoreAccess(storeId);
  const [s] = await withStore(storeId, (tx) =>
    tx
      .select({ settings: stores.settings })
      .from(stores)
      .where(eq(stores.id, storeId)),
  );
  const ch = await channelStatus(storeId);
  const month = usageMonth();
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jerusalem",
  });
  const stats = await chatStats(storeId, { from: `${month}-01`, to: today });

  return (
    <main className="flex flex-col gap-10">
      <h1 className="text-2xl font-bold">ערוצי צ׳אט וסוכן ההזמנות</h1>

      <section aria-labelledby="wa-h" className="flex flex-col gap-2">
        <h2 id="wa-h" className="text-xl font-semibold">
          וואטסאפ
        </h2>
        {ch.whatsapp ? (
          <p>
            מחובר למספר <span dir="ltr">{ch.whatsapp.displayPhone}</span> ·{" "}
            {ch.whatsapp.status === "active"
              ? "פעיל"
              : ch.whatsapp.status === "pending"
                ? "ממתין להפעלה"
                : "מושבת"}
          </p>
        ) : (
          <p>
            עוד לא מחובר. חיבור מספר וואטסאפ עסקי נעשה כרגע על ידי צוות
            הפלטפורמה. פנו אלינו.
          </p>
        )}
      </section>

      <section aria-labelledby="tg-h" className="flex flex-col gap-3">
        <h2 id="tg-h" className="text-xl font-semibold">
          טלגרם
        </h2>
        {ch.telegram ? (
          <div className="flex flex-wrap items-center gap-3">
            <p>
              הבוט{" "}
              <a
                href={`https://t.me/${ch.telegram.username}`}
                className="underline"
                dir="ltr"
              >
                @{ch.telegram.username}
              </a>{" "}
              מחובר. לקוחות יכולים לכתוב לו ולהזמין.
            </p>
            <form action={disconnectTelegramAction}>
              <input type="hidden" name="storeId" value={storeId} />
              <button className="rounded-md border border-red-700 px-4 py-2 font-semibold text-red-800">
                ניתוק הבוט
              </button>
            </form>
          </div>
        ) : (
          <TelegramConnectForm storeId={storeId} />
        )}
      </section>

      <section aria-labelledby="ai-h" className="flex flex-col gap-3">
        <h2 id="ai-h" className="text-xl font-semibold">
          איך הסוכן מדבר
        </h2>
        <p className="text-neutral-700">
          הסוכן עונה בעברית, מוצא מוצרים מהקטלוג, בונה עגלה ושולח קישור לתשלום
          מאובטח. הוא לא ממציא מוצרים או מחירים, ומעביר אליכם תלונות, החזרים
          ובקשות מיוחדות.
        </p>
        <AiSettingsForm storeId={storeId} s={readAiSettings(s?.settings)} />
      </section>

      <section aria-labelledby="use-h" className="flex flex-col gap-3">
        <h2 id="use-h" className="text-xl font-semibold">
          החודש
        </h2>
        <table className="w-full max-w-3xl border-collapse">
          <caption className="sr-only">פעילות ושימוש בהודעות החודש</caption>
          <thead>
            <tr className="border-b border-neutral-400">
              <th scope="col" className="p-2 text-start">
                ערוץ
              </th>
              <th scope="col" className="p-2 text-start">
                שיחות
              </th>
              <th scope="col" className="p-2 text-start">
                הודעות נכנסות
              </th>
              <th scope="col" className="p-2 text-start">
                תשובות הסוכן
              </th>
              <th scope="col" className="p-2 text-start">
                הזמנות ששולמו
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.channels.map((c) => (
              <tr key={c.channel} className="border-b border-neutral-200">
                <th scope="row" className="p-2 text-start font-normal">
                  {c.channel === "whatsapp" ? "וואטסאפ" : "טלגרם"}
                </th>
                <td className="p-2">{c.conversations}</td>
                <td className="p-2">{c.messages_in}</td>
                <td className="p-2">{c.messages_out_ai}</td>
                <td className="p-2">{c.paid_orders}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-sm text-neutral-700">
          הודעות יוצאות שנשלחו החודש:{" "}
          {stats.usage.reduce((n, u) => n + Number(u.count), 0)} (בסיס למכסות
          המסלולים).
        </p>
      </section>
    </main>
  );
}
