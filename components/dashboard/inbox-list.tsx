import Link from "next/link";
import type { listConversations } from "@/lib/chat/service";

type Row = Awaited<ReturnType<typeof listConversations>>[number];
export const CHANNEL_LABEL = {
  whatsapp: "וואטסאפ",
  telegram: "טלגרם",
} as const;

/** One list for every channel: WhatsApp and Telegram conversations side by side, newest first. */
export function InboxList({
  base,
  rows,
  activeId,
}: {
  base: string;
  rows: Row[];
  activeId?: string;
}) {
  if (!rows.length)
    return (
      <p className="text-neutral-700">
        אין עדיין שיחות. כשלקוחות יכתבו לעסק בוואטסאפ או בטלגרם, השיחות יופיעו
        כאן.
      </p>
    );
  return (
    <ul
      className="flex flex-col divide-y divide-neutral-200 rounded-md border border-neutral-300"
      aria-label="שיחות"
    >
      {rows.map((c) => (
        <li key={c.id}>
          <Link
            href={`${base}/inbox/${c.id}`}
            aria-current={c.id === activeId ? "page" : undefined}
            className={`flex flex-col gap-1 p-3 no-underline hover:bg-neutral-50 ${c.id === activeId ? "bg-neutral-100" : ""}`}
          >
            <span className="flex flex-wrap items-center gap-2">
              <strong>{c.displayName || c.phoneE164 || "לקוח"}</strong>
              <span className="rounded bg-neutral-200 px-2 text-sm">
                {CHANNEL_LABEL[c.channel]}
              </span>
              {c.mode === "human" && (
                <span className="rounded bg-amber-200 px-2 text-sm text-amber-950">
                  ממתין לצוות
                </span>
              )}
              {c.unread > 0 && (
                <span className="rounded-full bg-blue-700 px-2 text-sm text-white">
                  {c.unread}
                  <span className="sr-only"> הודעות שלא נקראו</span>
                </span>
              )}
            </span>
            {c.last && (
              <span
                className="line-clamp-1 text-sm text-neutral-700"
                dir="auto"
              >
                {c.last.author === "customer" ? "" : "↩ "}
                {c.last.body}
              </span>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
