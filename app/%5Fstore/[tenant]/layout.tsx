import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getNav, getStorefrontStore } from "@/lib/storefront/data";
import { storeBaseUrl } from "@/lib/storefront/urls";
import { themeCssVars } from "@/lib/theme/theme";
import { getCartView } from "@/lib/cart/service";
import { readCartId } from "@/lib/storefront/tenant";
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

async function CartLink({ storeId }: { storeId: string }) {
  const id = await readCartId();
  const cart = id ? await getCartView(storeId, id) : null;
  const n = cart?.itemCount ?? 0;
  return <CartIcon n={n} />;
}

function CartIcon({ n }: { n: number }) {
  return (
    <Link
      href="/cart"
      className="relative flex items-center gap-2 py-2 no-underline"
      aria-label={n > 0 ? `עגלה, ${n} פריטים` : "עגלה"}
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
      <span className="hidden text-sm sm:inline" aria-hidden="true">
        עגלה
      </span>
      {n > 0 && (
        <span
          aria-hidden="true"
          className="absolute start-3 -top-0.5 grid min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1 text-[11px] leading-5 font-semibold text-[var(--on-brand)]"
        >
          {n}
        </span>
      )}
    </Link>
  );
}

async function Shell({ params, children }: P & { children: React.ReactNode }) {
  const store = await resolveStore(params);
  const nav = await getNav(store.id);
  return (
    <div
      className="store-root flex min-h-screen flex-col bg-white text-neutral-900"
      style={themeCssVars(store.theme) as React.CSSProperties}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:bg-white focus:p-3 focus:underline"
      >
        דלג לתוכן הראשי
      </a>
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 text-neutral-900 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3">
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
          {nav.length > 0 && (
            <nav aria-label="קטגוריות" className="hidden md:block">
              <ul className="flex flex-wrap gap-7 text-sm">
                {nav.map((c) => (
                  <li key={c.slug}>
                    <a
                      href={`/category/${c.slug}`}
                      className="underline-offset-8 hover:underline"
                    >
                      {c.name}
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
        {nav.length > 0 && (
          <nav
            aria-label="קטגוריות (נייד)"
            className="border-t border-neutral-100 md:hidden"
          >
            <ul className="flex [scrollbar-width:none] gap-5 overflow-x-auto px-4 py-2 text-sm whitespace-nowrap">
              {nav.map((c) => (
                <li key={c.slug}>
                  <a href={`/category/${c.slug}`}>{c.name}</a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 p-4 md:py-8"
      >
        {children}
      </main>
      <footer className="mt-16 flex flex-col items-center gap-2 bg-[var(--surface)] p-8 text-center text-[var(--on-surface)]">
        <p>© {store.name}</p>
        <nav aria-label="מידע משפטי">
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <li>
              <a href="/accessibility" className="underline underline-offset-4">
                הצהרת נגישות
              </a>
            </li>
            <li>
              <a href="/privacy" className="underline underline-offset-4">
                מדיניות פרטיות
              </a>
            </li>
            <li>
              <a href="/returns" className="underline underline-offset-4">
                ביטול עסקה והחזרות
              </a>
            </li>
          </ul>
        </nav>
        {(store.marketing.metaPixelId || store.marketing.googleTagId) && (
          <ConsentSettingsLink />
        )}
      </footer>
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
