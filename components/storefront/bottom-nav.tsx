"use client";

import { usePathname } from "next/navigation";
import { MenuButton } from "@/components/storefront/side-nav";
import { NavIcon } from "@/components/storefront/nav-icon";
import type { ResolvedNav } from "@/lib/theme/layout";

const item =
  "relative flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-neutral-600 no-underline aria-[current=page]:font-semibold aria-[current=page]:text-neutral-900";

/** Mobile-only bar fixed to the bottom of the screen. Its buttons come from the store's layout settings. */
export function BottomNav({
  items,
  cartCount,
}: {
  items: ResolvedNav[];
  cartCount: number;
}) {
  const pathname = usePathname();
  return (
    <nav
      aria-label="ניווט מהיר"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-900/10 bg-[color-mix(in_srgb,var(--page-bg)_94%,transparent)] pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="flex">
        {items.map((it, i) => (
          <li key={i} className="flex min-w-0 flex-1">
            {it.type === "menu" ? (
              <MenuButton className={item} label={it.label}>
                <NavIcon name={it.icon} />
                <span aria-hidden="true" className="max-w-full truncate">
                  {it.label}
                </span>
              </MenuButton>
            ) : (
              <a
                href={it.href}
                className={item}
                aria-current={pathname === it.href ? "page" : undefined}
                {...(it.type === "link" && it.external
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {})}
              >
                <NavIcon name={it.icon} />
                <span className="max-w-full truncate">{it.label}</span>
                {it.type === "cart" && cartCount > 0 && (
                  <span className="absolute start-[calc(50%+2px)] top-1 grid min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[11px] leading-5 font-semibold text-[var(--on-brand)]">
                    {cartCount}
                    <span className="sr-only"> פריטים</span>
                  </span>
                )}
              </a>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
