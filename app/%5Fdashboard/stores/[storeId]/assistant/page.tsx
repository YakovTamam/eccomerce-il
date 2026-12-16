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
} from "../assistant-actions";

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
}: {
  params: Promise<{ storeId: string }>;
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
  if (st.limit === 0)
    return (
      <main className="flex max-w-3xl flex-col gap-4">
        <h1 className="text-2xl font-bold">העוזר החכם</h1>
        <p>
          כותבים לעוזר בשפה רגילה, והוא מנהל את החנות בשבילכם: דוחות, מחירים,
          מוצרים, קופונים ועמודים. מלוח הבקרה, מוואטסאפ או מטלגרם.
        </p>
        <p className="rounded-md bg-amber-50 p-4">
          העוזר החכם כלול בחבילות Pro ו-Growth. כדי לשדרג, פנו לצוות
          איקומרס.ישראל.
        </p>
      </main>
    );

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
        <p className="text-sm text-neutral-700">
          החודש: {st.used.toLocaleString("he-IL")} מתוך{" "}
          {st.limit.toLocaleString("he-IL")} הודעות.
        </p>
      </header>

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
        {st.remaining > 0 ? (
          <AssistantComposer storeId={storeId} />
        ) : (
          <p className="rounded-md bg-amber-50 p-4">
            הגעתם למכסת ההודעות של החודש. המכסה מתחדשת בתחילת החודש הבא.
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
          ״אישור״.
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
