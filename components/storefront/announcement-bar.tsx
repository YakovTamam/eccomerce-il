import type { StoreLayout } from "@/lib/theme/layout";

const TONE = {
  brand: "bg-[var(--brand)] text-[var(--on-brand)]",
  dark: "bg-neutral-900 text-white",
  light: "bg-[var(--surface)] text-[var(--on-surface)]",
} as const;

/** Thin text bar above the header. Static (no rotation/marquee), so nothing moves on its own. */
export function AnnouncementBar({ a }: { a: StoreLayout["announcement"] }) {
  if (!a.enabled || !a.text) return null;
  const ext = a.link?.href.startsWith("https://");
  return (
    <div
      className={`${TONE[a.tone]} px-4 py-2 text-center text-sm leading-6`}
      role="region"
      aria-label="הודעה"
    >
      <span>{a.text}</span>
      {a.link && (
        <>
          {" "}
          <a
            href={a.link.href}
            className="font-semibold whitespace-nowrap underline underline-offset-4"
            {...(ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {a.link.label}
            {ext && <span className="sr-only"> (נפתח בחלון חדש)</span>}
          </a>
        </>
      )}
    </div>
  );
}
