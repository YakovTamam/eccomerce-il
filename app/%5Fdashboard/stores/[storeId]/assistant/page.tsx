import Link from "next/link";
import { requireStoreAccess } from "@/lib/auth/access";
import { canUseAssistant } from "@/lib/assistant/quota";
import {
  assistantStatus,
  draftBriefs,
  getThread,
  maskExternal,
  memberLinks,
} from "@/lib/assistant/service";
import { channelStatus } from "@/lib/chat/channels-status";
import {
  AssistantComposer,
  LinkCodeForm,
} from "@/components/dashboard/assistant";
import {
  decideAssistantDraftsAction,
  unlinkChannelAction,
  startTopupAction,
} from "../assistant-actions";
import { recentFuelEvents } from "@/lib/assistant/fuel";
import { formatAgorot } from "@/lib/catalog/money";

export const metadata = { title: "העוזר החכם | איקומרס.ישראל" };

const CHANNEL = {
  dashboard: "",
  whatsapp: "מוואטסאפ",
  telegram: "מטלגרם",
} as const;
const STATUS: Record<string, string> = {
  pending: "ממתין לאישור",
  approved: "אושר ועלה לחנות",
  rejected: "בוטל",
  expired: "פג תוקף",
};

export default async function AssistantPage({
  params,
  searchParams,
}: {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ fuel?: string }>;
}) {
  const { storeId } = await params;
  const { user, role } = await requireStoreAccess(storeId);
  if (!canUseAssistant(role))
    return (
      <main className="flex max-w-3xl flex-col gap-4">
        <h1 className="text-2xl font-bold">העוזר החכם</h1>
        <p>העוזר זמין לבעלים ולמנהלים של החנות.</p>
      </main>
    );

  const st = await assistantStatus(storeId);
  const fuel = (await searchParams).fuel;
  const events = await recentFuelEvents(storeId, 5);
  const notice =
    fuel === "paid"
      ? "התשלום התקבל. הדלק יתווסף ליתרה תוך כמה שניות."
      : fuel === "cancelled"
        ? "הרכישה בוטלה. לא חויבתם."
        : fuel === "unavailable"
          ? "רכישת דלק עוד לא זמינה. פנו לצוות איקומרס.ישראל."
          : fuel === "error"
            ? "משהו השתבש ברכישה. נסו שוב בעוד רגע."
            : null;

  const thread = await getThread(storeId, user.id, 60);
  const briefs = await draftBriefs(
    storeId,
    thread.flatMap((m) => m.draftIds),
  );
  const byId = new Map(briefs.map((d) => [d.id, d]));
  const links = await memberLinks(storeId, user.id);
  const channels = await channelStatus(storeId);
  const targets = {
    whatsapp:
      channels.whatsapp?.status === "active"
        ? channels.whatsapp.displayPhone
        : null,
    telegram:
      channels.telegram?.status === "active"
        ? `@${channels.telegram.username}`
        : null,
  };

  return (
    <main className="flex max-w-3xl flex-col gap-8">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">העוזר החכם</h1>
        <p>
          כתבו מה צריך, והעוזר יבדוק נתונים או יכין את השינוי. שינויים במחירים,
          מוצרים, קופונים, עמודים ועיצוב מחכים לאישור שלכם לפני שהם עולים לחנות.
        </p>
      </header>

      <section aria-labelledby="fuel" className="flex flex-col gap-3">
        <h2 id="fuel" className="text-xl font-semibold">
          דלק לעוזר
        </h2>
        {notice && (
          <p
            role="status"
            className="rounded-md border border-neutral-300 bg-neutral-100 p-3"
          >
            {notice}
          </p>
        )}
        <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-neutral-300 p-3">
            <dt className="text-sm text-neutral-600">זמין עכשיו</dt>
            <dd className="text-2xl font-bold">{formatAgorot(st.available)}</dd>
          </div>
          <div className="rounded-lg border border-neutral-300 p-3">
            <dt className="text-sm text-neutral-600">
              כלול בחבילה, נשאר החודש
            </dt>
            <dd className="text-lg font-semibold">
              {formatAgorot(st.includedLeft)} מתוך {formatAgorot(st.included)}
            </dd>
          </div>
          <div className="rounded-lg border border-neutral-300 p-3">
            <dt className="text-sm text-neutral-600">דלק שטענתם</dt>
            <dd className="text-lg font-semibold">{formatAgorot(st.wallet)}</dd>
          </div>
        </dl>
        <p className="text-sm text-neutral-700">
          כל תשובה עולה לפי האורך שלה, בדרך כלל כמה אגורות. קודם נצרך הדלק הכלול
          בחבילה (מתחדש בתחילת כל חודש), ואחר כך הדלק שטענתם, שלא פג. תשובה
          שנכשלה לא נספרת. נצרך החודש: {formatAgorot(st.spentThisMonth)}.
        </p>
        <div className="flex flex-wrap gap-2">
          {st.config.packages.map((p) => (
            <form key={p} action={startTopupAction}>
              <input type="hidden" name="storeId" value={storeId} />
              <input type="hidden" name="amount" value={p} />
              <button className="rounded-md bg-neutral-900 px-4 py-2 font-semibold text-white">
                טעינת {formatAgorot(p)}
              </button>
            </form>
          ))}
        </div>
        {events.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm">טעינות אחרונות</summary>
            <ul className="mt-2 flex flex-col gap-1 text-sm">
              {events.map((e, i) => (
                <li key={i}>
                  {e.createdAt.toLocaleDateString("he-IL")} ·{" "}
                  {e.kind === "topup" ? "טעינה" : "עדכון מהצוות"} ·{" "}
                  <bdi dir="ltr">{formatAgorot(e.amountAgorot)}</bdi>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      <section aria-labelledby="talk" className="flex flex-col gap-4">
        <h2 id="talk" className="sr-only">
          השיחה עם העוזר
        </h2>
        {thread.length === 0 ? (
          <p className="text-neutral-700">עוד לא דיברתם. אפשר להתחיל כאן.</p>
        ) : (
          <ol className="flex flex-col gap-3" aria-label="הודעות">
            {thread.map((m) => {
              const ds = m.draftIds
                .map((id) => byId.get(id))
                .filter((d) => d !== undefined)
                .filter(
                  (d) => !(d.parentId && m.draftIds.includes(d.parentId)),
                );
              const pending = ds.some((d) => d.status === "pending");
              return (
                <li
                  key={m.id}
                  className={`flex flex-col gap-2 rounded-lg p-3 ${
                    m.role === "user"
                      ? "ms-10 bg-neutral-900 text-white"
                      : "me-10 border border-neutral-300 bg-neutral-100"
                  }`}
                >
                  <p
                    className={`text-xs ${m.role === "user" ? "text-white" : "text-neutral-600"}`}
                  >
                    {m.role === "user" ? "אתם" : "העוזר"}
                    {CHANNEL[m.channel] && ` · ${CHANNEL[m.channel]}`}
                  </p>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                  {ds.length > 0 && (
                    <div className="flex flex-col gap-2 rounded-md bg-neutral-50 p-3">
                      <ul className="flex flex-col gap-2">
                        {ds.map((d) => (
                          <li key={d.id} className="flex flex-col gap-1">
                            <p className="font-semibold">
                              <Link
                                href={`/stores/${storeId}/drafts/${d.id}`}
                                className="underline"
                              >
                                {d.title}
                              </Link>{" "}
                              <span className="text-sm font-normal">
                                · {STATUS[d.status] ?? d.status}
                              </span>
                            </p>
                            {d.summary.length > 0 && (
                              <ul className="list-disc ps-5 text-sm">
                                {d.summary.slice(0, 6).map((s, i) => (
                                  <li key={i}>{s}</li>
                                ))}
                              </ul>
                            )}
                          </li>
                        ))}
                      </ul>
                      {pending && (
                        <div className="flex flex-wrap gap-2">
                          <form action={decideAssistantDraftsAction}>
                            <input
                              type="hidden"
                              name="storeId"
                              value={storeId}
                            />
                            <input
                              type="hidden"
                              name="messageId"
                              value={m.id}
                            />
                            <input
                              type="hidden"
                              name="decision"
                              value="approve"
                            />
                            <button className="rounded-md bg-neutral-900 px-4 py-2 font-semibold text-white">
                              אישור והעלאה לחנות
                            </button>
                          </form>
                          <form action={decideAssistantDraftsAction}>
                            <input
                              type="hidden"
                              name="storeId"
                              value={storeId}
                            />
                            <input
                              type="hidden"
                              name="messageId"
                              value={m.id}
                            />
                            <input
                              type="hidden"
                              name="decision"
                              value="reject"
                            />
                            <button className="rounded-md border border-neutral-400 px-4 py-2">
                              ביטול
                            </button>
                          </form>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
        {st.canStart ? (
          <AssistantComposer storeId={storeId} />
        ) : (
          <p className="rounded-md border border-neutral-300 bg-neutral-100 p-4">
            נגמר הדלק של העוזר ⛽ אפשר לטעון דלק למעלה בעמוד, והשיחה תמשיך מאותה
            נקודה.
          </p>
        )}
      </section>

      <section aria-labelledby="channels" className="flex flex-col gap-4">
        <h2 id="channels" className="text-xl font-semibold">
          לדבר עם העוזר מהטלפון
        </h2>
        <p>
          מחברים את הוואטסאפ או הטלגרם שלכם, ומאותו רגע ההודעות שלכם לערוץ של
          החנות מגיעות לעוזר (ולא לשיחות הלקוחות). שינויים מאשרים בתשובה
          ״אישור״. בטלגרם תקבלו גם הודעה על כל הזמנה חדשה ששולמה.
        </p>
        {(["whatsapp", "telegram"] as const).map((ch) => {
          const name = ch === "whatsapp" ? "וואטסאפ" : "טלגרם";
          const link = links.find((l) => l.channel === ch && l.linkedAt);
          return (
            <div
              key={ch}
              className="flex flex-col gap-2 border-t border-neutral-200 pt-4"
            >
              <h3 className="font-semibold">{name}</h3>
              {!targets[ch] ? (
                <p className="text-neutral-700">
                  קודם צריך לחבר את ה{name} של החנות בעמוד{" "}
                  <Link
                    href={`/stores/${storeId}/channels`}
                    className="underline"
                  >
                    ערוצי צ׳אט
                  </Link>
                  .
                </p>
              ) : link ? (
                <div className="flex flex-wrap items-center gap-3">
                  <p>
                    מחובר
                    {maskExternal(ch, link.externalId) && (
                      <>
                        {" "}
                        (
                        <bdi dir="ltr">{maskExternal(ch, link.externalId)}</bdi>
                        )
                      </>
                    )}
                  </p>
                  <form action={unlinkChannelAction}>
                    <input type="hidden" name="storeId" value={storeId} />
                    <input type="hidden" name="channel" value={ch} />
                    <button className="underline">ניתוק ה{name}</button>
                  </form>
                </div>
              ) : (
                <LinkCodeForm
                  storeId={storeId}
                  channel={ch}
                  target={targets[ch]!}
                />
              )}
            </div>
          );
        })}
      </section>
    </main>
  );
}
