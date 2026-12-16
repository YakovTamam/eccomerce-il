"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MenuButton } from "@/components/storefront/side-nav";

const item =
  "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] text-neutral-600 no-underline aria-[current=page]:font-semibold aria-[current=page]:text-neutral-900";

function Icon({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

/** Mobile-only bar fixed to the bottom of the screen: home · categories (opens the side menu) · cart. */
export function BottomNav({ cartCount }: { cartCount: number }) {
  const pathname = usePathname();
  const at = (p: string) => (pathname === p ? "page" : undefined);
  return (
    <nav
      aria-label="ניווט מהיר"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      <ul className="flex">
        <li className="flex flex-1">
          <Link href="/" className={item} aria-current={at("/")}>
            <Icon d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />
            בית
          </Link>
        </li>
        <li className="flex flex-1">
          <MenuButton className={item} label="קטגוריות">
            <Icon d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v6H4zM14 15h6v6h-6z" />
            <span aria-hidden="true">קטגוריות</span>
          </MenuButton>
        </li>
        <li className="flex flex-1">
          <a
            href="/cart"
            className={`${item} relative`}
            aria-current={at("/cart")}
          >
            <Icon d="M5 8h14l-1.2 12H6.2zM9 8V6a3 3 0 0 1 6 0v2" />
            <span>עגלה</span>
            {cartCount > 0 && (
              <span className="absolute start-[calc(50%+2px)] top-1 grid min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[11px] leading-5 font-semibold text-[var(--on-brand)]">
                {cartCount}
                <span className="sr-only"> פריטים</span>
              </span>
            )}
          </a>
        </li>
      </ul>
    </nav>
  );
}
