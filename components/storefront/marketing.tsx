"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { CONSENT_COOKIE } from "@/lib/marketing/attribution";

/**
 * Marketing consent + pixels. Nothing from Meta/Google loads, and no event is sent, before the
 * shopper allows it. Declining is as easy as accepting, and the choice can be changed from the footer.
 */
type Pixels = { metaPixelId: string | null; googleTagId: string | null };
type Fbq = ((...a: unknown[]) => void) & {
  callMethod?: (...a: unknown[]) => void;
  queue?: unknown[];
  loaded?: boolean;
  version?: string;
  push?: unknown;
};
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
    dataLayer?: unknown[];
    gtag?: (...a: unknown[]) => void;
  }
}

const CHANGE = "mkt-consent-change";
const readConsent = () =>
  typeof document === "undefined"
    ? null
    : (document.cookie.match(
        new RegExp(`(?:^|; )${CONSENT_COOKIE}=(granted|denied)`),
      )?.[1] ?? null);
const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGE, cb);
  return () => window.removeEventListener(CHANGE, cb);
};
function setConsent(v: "granted" | "denied") {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${CONSENT_COOKIE}=${v}; Max-Age=${180 * 86_400}; Path=/; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(CHANGE));
}
export function reopenConsent() {
  document.cookie = `${CONSENT_COOKIE}=; Max-Age=0; Path=/`;
  window.dispatchEvent(new Event(CHANGE));
}

function loadScript(src: string) {
  if (document.querySelector(`script[src="${src}"]`)) return;
  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  document.head.appendChild(s);
}

function startMeta(id: string) {
  if (window.fbq) return;
  const f: Fbq = function (...args: unknown[]) {
    if (f.callMethod) f.callMethod(...args);
    else f.queue!.push(args);
  } as Fbq;
  f.push = f;
  f.loaded = true;
  f.version = "2.0";
  f.queue = [];
  window.fbq = window._fbq = f;
  loadScript("https://connect.facebook.net/en_US/fbevents.js");
  f("init", id);
}
function startGoogle(id: string) {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function (...args: unknown[]) {
    // gtag.js expects the Arguments object itself
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
    void args;
  };
  window.gtag("js", new Date());
  window.gtag("config", id, { send_page_view: false });
  loadScript(
    `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`,
  );
}

export type TrackEvent =
  | { name: "ViewContent"; id: string; value: number; title: string }
  | { name: "AddToCart"; id: string; value: number; qty: number }
  | { name: "InitiateCheckout"; value: number; items: number }
  | { name: "Purchase"; orderId: string; value: number; ids: string[] };

/** Sends to whichever pixels are running (i.e. only after consent). value is in shekels. */
export function track(e: TrackEvent) {
  const fbq = window.fbq;
  const gtag = window.gtag;
  const currency = "ILS";
  if (e.name === "ViewContent") {
    fbq?.("track", "ViewContent", {
      content_ids: [e.id],
      content_type: "product",
      value: e.value,
      currency,
    });
    gtag?.("event", "view_item", {
      currency,
      value: e.value,
      items: [{ item_id: e.id, item_name: e.title }],
    });
  } else if (e.name === "AddToCart") {
    fbq?.("track", "AddToCart", {
      content_ids: [e.id],
      content_type: "product",
      value: e.value,
      currency,
    });
    gtag?.("event", "add_to_cart", {
      currency,
      value: e.value,
      items: [{ item_id: e.id, quantity: e.qty }],
    });
  } else if (e.name === "InitiateCheckout") {
    fbq?.("track", "InitiateCheckout", {
      value: e.value,
      currency,
      num_items: e.items,
    });
    gtag?.("event", "begin_checkout", { currency, value: e.value });
  } else {
    // eventID = order id: Meta de-duplicates this with the server-side (CAPI) Purchase
    fbq?.(
      "track",
      "Purchase",
      { value: e.value, currency, content_ids: e.ids, content_type: "product" },
      { eventID: e.orderId },
    );
    gtag?.("event", "purchase", {
      transaction_id: e.orderId,
      value: e.value,
      currency,
    });
  }
}

/** Fires one event when mounted (only if the pixels are running). */
export function TrackOnMount({ event }: { event: TrackEvent }) {
  const consent = useSyncExternalStore(subscribe, readConsent, () => null);
  const key = JSON.stringify(event);
  useEffect(() => {
    if (consent !== "granted") return;
    // let the pixels initialise first
    const t = setTimeout(() => {
      if (event.name === "Purchase") {
        const k = `tracked:${event.orderId}`;
        try {
          if (sessionStorage.getItem(k)) return;
          sessionStorage.setItem(k, "1");
        } catch {}
      }
      track(event);
    }, 50);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [consent, key]);
  return null;
}

export function MarketingConsent({
  pixels,
  storeName,
}: {
  pixels: Pixels;
  storeName: string;
}) {
  const consent = useSyncExternalStore(subscribe, readConsent, () => "unknown");
  const pathname = usePathname();
  const enabled = !!(pixels.metaPixelId || pixels.googleTagId);

  useEffect(() => {
    if (!enabled || consent !== "granted") return;
    if (pixels.metaPixelId) startMeta(pixels.metaPixelId);
    if (pixels.googleTagId) startGoogle(pixels.googleTagId);
  }, [enabled, consent, pixels.metaPixelId, pixels.googleTagId]);

  useEffect(() => {
    if (!enabled || consent !== "granted") return;
    window.fbq?.("track", "PageView");
    window.gtag?.("event", "page_view", { page_path: pathname });
  }, [enabled, consent, pathname]);

  if (!enabled || consent !== null) return null;
  return (
    <section
      role="region"
      aria-label="הסכמה לעוגיות שיווק"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-neutral-300 bg-white p-4 text-neutral-900 shadow-lg"
    >
      <div className="mx-auto flex max-w-4xl flex-col gap-3 md:flex-row md:items-center">
        <p className="flex-1">
          {storeName} רוצה להשתמש בעוגיות של Meta ו-Google כדי למדוד את הצלחת
          הפרסום. הן ייטענו רק אם תאשרו, ואפשר לשנות את הבחירה בכל רגע בתחתית
          האתר.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setConsent("granted")}
            className="rounded-[var(--radius)] bg-[var(--brand)] px-5 py-3 font-semibold text-[var(--on-brand)]"
          >
            אישור
          </button>
          <button
            type="button"
            onClick={() => setConsent("denied")}
            className="rounded-[var(--radius)] border border-neutral-700 px-5 py-3 font-semibold"
          >
            לא, תודה
          </button>
        </div>
      </div>
    </section>
  );
}

export function ConsentSettingsLink() {
  return (
    <button
      type="button"
      onClick={reopenConsent}
      className="underline underline-offset-4"
    >
      הגדרות עוגיות
    </button>
  );
}
