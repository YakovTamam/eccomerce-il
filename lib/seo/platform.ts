import type { MetadataRoute } from "next";
import { DEFAULT_ROOT_DOMAIN } from "@/lib/tenancy/resolve-host";

type Env = Record<string, string | undefined>;

export const SITE_NAME = "איקומרס.ישראל";
export const SITE_TAGLINE = "החנות שמנהלים בשיחה";

/** Absolute origin of the marketing site: the apex root domain (Punycode). www serves the same pages; canonical points here. */
export function platformOrigin(env: Env = process.env): string {
  if (env.NODE_ENV !== "production") return "http://localhost:3000";
  return `https://${env.ROOT_DOMAIN || DEFAULT_ROOT_DOMAIN}`;
}

export const PLATFORM_PATHS = ["/", "/accessibility", "/privacy"] as const;

export function platformSitemap(env: Env = process.env): MetadataRoute.Sitemap {
  const origin = platformOrigin(env);
  return PLATFORM_PATHS.map((p) => ({
    url: p === "/" ? origin : `${origin}${p}`,
    changeFrequency: p === "/" ? "weekly" : "yearly",
    priority: p === "/" ? 1 : 0.3,
  }));
}

export function platformRobots(env: Env = process.env): MetadataRoute.Robots {
  const origin = platformOrigin(env);
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${origin}/sitemap.xml`,
    host: origin,
  };
}

/** Organization + WebSite + FAQPage for the landing page. */
export function platformJsonLd(
  faq: readonly (readonly [string, string])[],
  env: Env = process.env,
) {
  const origin = platformOrigin(env);
  return [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${origin}/#org`,
      name: SITE_NAME,
      url: origin,
      logo: `${origin}/logo.svg`,
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: SITE_NAME,
      url: origin,
      inLanguage: "he-IL",
      publisher: { "@id": `${origin}/#org` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map(([q, a]) => ({
        "@type": "Question",
        name: q,
        acceptedAnswer: { "@type": "Answer", text: a },
      })),
    },
  ];
}

/** JSON for a <script type="application/ld+json">: `<` escaped so content can't close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Satori (next/og) lays text out left-to-right with no bidi support.
 * Hebrew needs no shaping, so reversing a single-direction line renders it correctly.
 */
export function rtlLine(s: string): string {
  return [...s].reverse().join("");
}
