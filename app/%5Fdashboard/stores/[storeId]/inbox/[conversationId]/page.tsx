import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { z } from "zod";
import { requireStoreAccess } from "@/lib/auth/access";
import {
  getConversation,
  listConversations,
  readState,
  recentMessages,
  updateConversation,
} from "@/lib/chat/service";
import { AutoRefresh, HumanReplyForm } from "@/components/dashboard/chat";
import { CHANNEL_LABEL, InboxList } from "@/components/dashboard/inbox-list";
import { setConversationModeAction } from "../../chat-actions";

export const metadata = { title: "שיחה | איקומרס.ישראל" };

const AUTHOR = {
  customer: "לקוח",
  bot: "סוכן AI",
  agent: "צוות",
  system: "מערכת",
} as const;
const time = (d: Date) =>
  d.toLocaleString("he-IL", {
    timeZone: "Asia/Jerusalem",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default async function ConversationPage({
  params,
}: {
  params: Promise<{ storeId: string; conversationId: string }>;
}) {
  await connection();
  const { storeId, conversationId } = await params;
  await requireStoreAccess(storeId);
  if (!z.string().uuid().safeParse(conversationId).success) notFound();
  const conv = await getConversation(storeId, conversationId);
  if (!conv) notFound();
  if (conv.unread > 0)
    await updateConversation(storeId, conv.id, { unread: 0 });
  const [messages, rows] = await Promise.all([
    recentMessages(storeId, conv.id, 200),
    listConversations(storeId),
  ]);
  const state = readState(conv.state);
  const base = `/stores/${storeId}`;

  return (
    <main className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <AutoRefresh />
      <nav aria-label="רשימת שיחות" className="hidden lg:block">
        <InboxList base={base} rows={rows} activeId={conv.id} />
      </nav>
      <section aria-labelledby="conv-title" className="flex flex-col gap-4">
        <Link href={`${base}/inbox`} className="underline lg:hidden">
          חזרה לכל השיחות
        </Link>
        <header className="flex flex-wrap items-center gap-3">
          <h1 id="conv-title" className="text-2xl font-bold">
            {conv.displayName || conv.phoneE164 || "לקוח"}
          </h1>
          <span className="rounded bg-neutral-200 px-2">
            {CHANNEL_LABEL[conv.channel]}
          </span>
          {conv.phoneE164 && (
            <span dir="ltr" className="text-neutral-700">
              {conv.phoneE164}
            </span>
          )}
        </header>
        <div className="flex flex-wrap items-center gap-3 rounded-md bg-neutral-100 p-3">
          <p className="flex-1">
            {conv.mode === "bot" ? (
              "הסוכן עונה בשיחה הזו."
            ) : (
              <>
                <strong>ממתין לצוות.</strong>{" "}
                {conv.handoffReason ? `סיבה: ${conv.handoffReason}` : ""}
              </>
            )}
          </p>
          <form action={setConversationModeAction}>
            <input type="hidden" name="storeId" value={storeId} />
            <input type="hidden" name="conversationId" value={conv.id} />
            <input
              type="hidden"
              name="mode"
              value={conv.mode === "bot" ? "human" : "bot"}
            />
            <button className="rounded-md border border-neutral-700 px-4 py-2 font-semibold">
              {conv.mode === "bot"
                ? "העברה לצוות (הסוכן יפסיק)"
                : "החזרה לסוכן"}
            </button>
          </form>
          {state.lastOrderId && (
            <Link
              href={`${base}/orders/${state.lastOrderId}`}
              className="underline"
            >
              ההזמנה האחרונה מהשיחה
            </Link>
          )}
        </div>
        <ol className="flex flex-col gap-3" aria-label="הודעות">
          {messages.map((m) => (
            <li
              key={m.id}
              className={`max-w-[85%] rounded-lg p-3 ${
                m.direction === "in"
                  ? "self-start bg-neutral-100"
                  : m.author === "bot"
                    ? "self-end bg-blue-50"
                    : "self-end bg-green-50"
              }`}
            >
              <p className="text-sm text-neutral-700">
                {AUTHOR[m.author]} · {time(m.createdAt)}
                {m.status === "skipped" && " · לא נשלח (מחוץ לחלון 24 השעות)"}
                {m.status === "failed" && " · השליחה נכשלה"}
              </p>
              <p className="break-words whitespace-pre-wrap" dir="auto">
                {m.body}
              </p>
            </li>
          ))}
        </ol>
        <HumanReplyForm storeId={storeId} conversationId={conv.id} />
      </section>
    </main>
  );
}
