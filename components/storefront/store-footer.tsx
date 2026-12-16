import Link from "next/link";
import {
  SOCIAL_LABELS,
  type ResolvedNav,
  type SocialNetwork,
  type StoreFooter as Footer,
} from "@/lib/theme/layout";

/** Simple outline glyphs (decorative; the link's name comes from sr-only text). */
const SOCIAL_PATHS: Record<SocialNetwork, string> = {
  instagram:
    "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h.01",
  facebook:
    "M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z",
  tiktok: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.7 2.2 4.4 5 4.6",
  youtube:
    "M3.5 8.2A3 3 0 0 1 6.2 5.6C8 5.4 10 5.3 12 5.3s4 .1 5.8.3a3 3 0 0 1 2.7 2.6 25 25 0 0 1 0 7.6 3 3 0 0 1-2.7 2.6c-1.8.2-3.8.3-5.8.3s-4-.1-5.8-.3a3 3 0 0 1-2.7-2.6 25 25 0 0 1 0-7.6zM10 9.3v5.4l4.6-2.7z",
  whatsapp:
    "M4 20l1.3-4A8 8 0 1 1 8 18.7zM9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .9a4.6 4.6 0 0 1-2.3-2.3l.9-1-1-2z",
};

function SocialIcon({ name }: { name: SocialNetwork }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d={SOCIAL_PATHS[name]} />
    </svg>
  );
}

type Link_ = Extract<ResolvedNav, { href: string }>;

function NavLink({ l }: { l: Link_ }) {
  const ext = l.type === "link" && l.external;
  return ext ? (
    <a href={l.href} target="_blank" rel="noopener noreferrer">
      {l.label}
      <span className="sr-only"> (נפתח בחלון חדש)</span>
    </a>
  ) : (
    <Link href={l.href}>{l.label}</Link>
  );
}

const telHref = (p: string) => `tel:${p.replace(/[^\d+]/g, "")}`;

export function StoreFooter({
  storeName,
  footer,
  columns,
  legal,
  extra,
}: {
  storeName: string;
  footer: Footer;
  /** footer columns with their items already resolved */
  columns: { title: string; links: Link_[] }[];
  legal: { href: string; label: string }[];
  extra?: React.ReactNode;
}) {
  const c = footer.contact;
  const hasContact = Boolean(c.phone || c.email || c.address || c.hours);
  const rich =
    footer.about || columns.length > 0 || hasContact || footer.social.length;

  return (
    <footer className="mt-16 bg-[var(--surface)] text-[var(--on-surface)]">
      {rich ? (
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-3">
            <p className="store-heading text-xl">{storeName}</p>
            {footer.about && (
              <p className="leading-relaxed whitespace-pre-line opacity-90">
                {footer.about}
              </p>
            )}
            {footer.social.length > 0 && (
              <ul
                className="mt-1 flex flex-wrap gap-2"
                aria-label="רשתות חברתיות"
              >
                {footer.social.map((s, i) => (
                  <li key={`${s.network}-${i}`}>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="grid size-11 place-items-center rounded-full border border-current/30 hover:bg-black/5"
                    >
                      <SocialIcon name={s.network} />
                      <span className="sr-only">
                        {SOCIAL_LABELS[s.network]} (נפתח בחלון חדש)
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {columns.map((col, i) => (
            <nav key={i} aria-label={col.title} className="flex flex-col gap-3">
              <p className="font-semibold">{col.title}</p>
              <ul className="flex flex-col gap-2 [&_a]:underline-offset-4 [&_a:hover]:underline">
                {col.links.map((l, j) => (
                  <li key={j}>
                    <NavLink l={l} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          {hasContact && (
            <div className="flex flex-col gap-3">
              <p className="font-semibold">יצירת קשר</p>
              <address className="flex flex-col gap-2 not-italic">
                {c.phone && (
                  <a href={telHref(c.phone)} dir="ltr" className="self-start">
                    {c.phone}
                  </a>
                )}
                {c.email && (
                  <a
                    href={`mailto:${c.email}`}
                    dir="ltr"
                    className="self-start"
                  >
                    {c.email}
                  </a>
                )}
                {c.address && <span>{c.address}</span>}
                {c.hours && (
                  <span className="whitespace-pre-line opacity-90">
                    {c.hours}
                  </span>
                )}
              </address>
            </div>
          )}
        </div>
      ) : null}
      <div
        className={`mx-auto flex w-full max-w-6xl flex-col items-center gap-2 px-4 text-center ${rich ? "border-t border-current/15 py-6 text-sm" : "p-8"}`}
      >
        <p>© {storeName}</p>
        <nav aria-label="מידע משפטי">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            {legal.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="underline underline-offset-4">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {extra}
      </div>
    </footer>
  );
}
