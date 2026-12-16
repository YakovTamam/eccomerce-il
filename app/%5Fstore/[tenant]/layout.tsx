import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getNav, getStorefrontStore } from "@/lib/storefront/data";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { themeCssVars } from "@/lib/theme/theme";
import { resolveNav, type ResolvedNav } from "@/lib/theme/layout";
import { getCartView } from "@/lib/cart/service";
import { readCartId } from "@/lib/storefront/tenant";
import {
  MenuButton,
  MenuIcon,
  SideNav,
} from "@/components/storefront/side-nav";
import { BottomNav } from "@/components/storefront/bottom-nav";
import { AnnouncementBar } from "@/components/storefront/announcement-bar";
import { StoreFooter } from "@/components/storefront/store-footer";
import { MotionObserver } from "@/components/storefront/motion";
import {
  ConsentSettingsLink,
  MarketingConsent,
} from "@/components/storefront/marketing";

type P = { params: Promise<{ tenant: string }> };

export async function resolveStore(params: P["params"]) {
  const { tenant } = await params;
  const store = await getStorefrontStore(decodeURIComponent(tenant));
  if (!store) notFound();
  return store;
}

async function cartCount(storeId: string) {
  const id = await readCartId();
  const cart = id ? await getCartView(storeId, id) : null;
  return cart?.itemCount ?? 0;
}

async function CartLink({ storeId }: { storeId: string }) {
  return <CartIcon n={await cartCount(storeId)} />;
}

async function BottomBar({
  storeId,
  items,
}: {
  storeId: string;
  items: ResolvedNav[];
}) {
  return <BottomNav items={items} cartCount={await cartCount(storeId)} />;
}

const INFO_LINKS = [
  { href: "/accessibility", label: "הצהרת נגישות" },
  { href: "/privacy", label: "מדיניות פרטיות" },
  { href: "/returns", label: "ביטול עסקה והחזרות" },
];

function CartIcon({ n }: { n: number }) {
  return (
    <Link
      href="/cart"
      className="relative flex items-center gap-2 py-2 no-underline"
    >
      <svg
        viewBox="0 0 24 24"
        className="size-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        aria-hidden="true"
      >
        <path d="M5 8h14l-1.2 12H6.2zM9 8V6a3 3 0 0 1 6 0v2" />
      </svg>
      <span className="sr-only text-sm sm:not-sr-only">עגלה</span>
      {n > 0 && (
        <span className="absolute start-3 -top-0.5 grid min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[11px] leading-5 font-semibold text-[var(--on-brand)]">
          {n}
          <span className="sr-only"> פריטים</span>
        </span>
      )}
    </Link>
  );
}

async function Shell({ params, children }: P & { children: React.ReactNode }) {
  const store = await resolveStore(params);
  const nav = await getNav(store.id);
  const { layout } = store;
  const headerLinks = resolveNav(layout.header.links, nav).filter(
    (l) => l.type !== "menu",
  ) as Extract<ResolvedNav, { href: string }>[];
  const sideItems = layout.sideMenu.enabled
    ? resolveNav(layout.sideMenu.items, nav)
    : [];
  const bottomItems = layout.bottomBar.enabled
    ? resolveNav(layout.bottomBar.items, nav).filter(
        (i) => i.type !== "menu" || layout.sideMenu.enabled,
      )
    : [];
  const showBottom = bottomItems.length >= 2;
  const footerColumns = layout.footer.columns
    .map((c) => ({
      title: c.title,
      links: resolveNav(c.items, nav).filter(
        (l) => l.type !== "menu",
      ) as Extract<ResolvedNav, { href: string }>[],
    }))
    .filter((c) => c.links.length > 0);
  return (
    <div
      data-motion={store.theme.motion}
      className={`store-root flex min-h-screen flex-col bg-[var(--page-bg)] text-neutral-900 ${showBottom ? "pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0" : ""}`}
      style={themeCssVars(store.theme) as React.CSSProperties}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3 focus:underline"
      >
        דלג לתוכן הראשי
      </a>
      <AnnouncementBar a={layout.announcement} />
      <header className="sticky top-0 z-30 border-b border-neutral-900/10 bg-[color-mix(in_srgb,var(--page-bg)_92%,transparent)] text-neutral-900 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-2">
            {layout.sideMenu.enabled && layout.header.menuButton && (
              <MenuButton className="-ms-2 grid size-10 place-items-center">
                <MenuIcon />
              </MenuButton>
            )}
            <Link
              href="/"
              className="store-heading flex items-center gap-3 text-xl no-underline md:text-2xl"
            >
              {store.theme.logoUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={store.theme.logoUrl} alt="" className="h-9 w-auto" />
              )}
              <span>{store.name}</span>
            </Link>
          </div>
          {headerLinks.length > 0 && (
            <nav aria-label="ניווט ראשי" className="hidden md:block">
              <ul className="flex flex-wrap gap-7 text-sm">
                {headerLinks.map((l, i) => (
                  <li key={`${l.href}-${i}`}>
                    <a
                      href={l.href}
                      className="underline-offset-8 hover:underline"
                      {...(l.type === "link" && l.external
                        ? { target: "_blank", rel: "noopener noreferrer" }
                        : {})}
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
          <Suspense fallback={<CartIcon n={0} />}>
            <CartLink storeId={store.id} />
          </Suspense>
        </div>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 p-4 md:py-8"
      >
        {children}
      </main>
      <StoreFooter
        storeName={store.name}
        footer={layout.footer}
        columns={footerColumns}
        legal={INFO_LINKS}
        extra={
          (store.marketing.metaPixelId || store.marketing.googleTagId) && (
            <ConsentSettingsLink />
          )
        }
      />
      {layout.sideMenu.enabled && (
        <SideNav
          storeName={store.name}
          items={sideItems}
          info={layout.sideMenu.showLegal ? INFO_LINKS : []}
        />
      )}
      {showBottom && (
        <Suspense fallback={<BottomNav items={bottomItems} cartCount={0} />}>
          <BottomBar storeId={store.id} items={bottomItems} />
        </Suspense>
      )}
      {store.theme.motion === "subtle" && <MotionObserver />}
      <MarketingConsent pixels={store.marketing} storeName={store.name} />
    </div>
  );
}

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { tenant } = await params;
  const store = await getStorefrontStore(decodeURIComponent(tenant));
  if (!store) return { robots: { index: false } };
  return {
    metadataBase: new URL(storeBaseUrl(store)),
    title: { default: store.name, template: `%s | ${store.name}` },
    openGraph: { siteName: store.name, locale: "he_IL", type: "website" },
  };
}

export default function StoreLayout({
  params,
  children,
}: P & { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p className="p-8">טוען...</p>}>
      <Shell params={params}>{children}</Shell>
    </Suspense>
  );
}
