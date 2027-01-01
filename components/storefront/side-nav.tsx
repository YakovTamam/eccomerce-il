"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import type { ResolvedNav } from "@/lib/theme/layout";

const OPEN_EVENT = "storefront:open-menu";

// The browser itself opens the dialog, so a tap that comes before React is ready is not lost.
const NATIVE_OPEN = { command: "show-modal", commandfor: "store-side-nav" };

/** Any button can open the side menu (header hamburger, bottom bar) without shared React state. */
export function MenuButton({
  className,
  children,
  label = "תפריט",
}: {
  className?: string;
  children: React.ReactNode;
  label?: string;
}) {
  return (
    <button
      type="button"
      {...NATIVE_OPEN}
      aria-haspopup="dialog"
      aria-controls="store-side-nav"
      aria-label={label}
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
    >
      {children}
    </button>
  );
}

export function MenuIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 7h16M4 12h16M4 17h10" />
    </svg>
  );
}

type NavLink = { href: string; label: string };

/**
 * Slide-in side menu built on the native <dialog> (focus is trapped and Esc closes it for free,
 * focus returns to the button that opened it). Opens from the inline-start side (right in RTL).
 */
export function SideNav({
  storeName,
  items,
  info,
}: {
  storeName: string;
  items: ResolvedNav[];
  info: NavLink[];
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();
  const [opener, setOpener] = useState<Element | null>(null);

  useEffect(() => {
    const open = () => {
      setOpener(document.activeElement);
      if (!ref.current?.open) ref.current?.showModal();
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  // Navigating (client-side) closes the menu. The first run is not a navigation: the menu may already be open.
  const shown = useRef(pathname);
  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    ref.current?.close();
  }, [pathname]);

  const close = () => ref.current?.close();
  const item =
    "flex items-center justify-between py-3 text-lg no-underline aria-[current=page]:font-semibold";
  const links = items.filter((i) => i.type !== "menu") as Extract<
    ResolvedNav,
    { href: string }
  >[];

  return (
    <dialog
      ref={ref}
      id="store-side-nav"
      aria-label="תפריט"
      onClose={() => (opener as HTMLElement | null)?.focus?.()}
      onClick={(e) => {
        if (e.target === e.currentTarget) close(); // click on the backdrop
      }}
      className="side-nav m-0 me-auto h-dvh max-h-dvh w-[min(86vw,380px)] max-w-none bg-[var(--page-bg)] p-0 text-neutral-900 backdrop:bg-black/40"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <span className="store-heading text-xl">{storeName}</span>
          <button
            type="button"
            onClick={close}
            aria-label="סגירת התפריט"
            className="grid size-10 place-items-center"
          >
            <svg
              viewBox="0 0 24 24"
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <nav
          aria-label="תפריט ראשי"
          className="flex-1 overflow-y-auto px-5 py-2"
        >
          <ul className="divide-y divide-neutral-100">
            {links.map((l, i) => (
              <li key={`${l.href}-${i}`}>
                <a
                  href={l.href}
                  className={item}
                  aria-current={pathname === l.href ? "page" : undefined}
                  {...("external" in l && l.external
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                >
                  {l.label}
                  <span aria-hidden="true" className="text-neutral-400">
                    ←
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        {info.length > 0 && (
          <nav
            aria-label="מידע"
            className="border-t border-neutral-200 bg-[var(--surface)] px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-[var(--on-surface)]"
          >
            <ul className="flex flex-col gap-2 text-sm">
              {info.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="underline underline-offset-4">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
    </dialog>
  );
}
