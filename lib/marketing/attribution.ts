import { z } from "zod";

/**
 * Where a shopper came from, kept in a first-party cookie and copied onto the order at checkout.
 * Only campaign parameters and the referring host — no ad click ids, no personal data — so it does not
 * depend on marketing consent. (Click ids/_fbp are handled by the pixels themselves, after consent.)
 * Model: last non-direct touch within 30 days.
 */
export const ATTRIBUTION_COOKIE = "att";
export const CONSENT_COOKIE = "mkt_consent";
export const ATTRIBUTION_MAX_AGE = 30 * 86_400;

const field = z
  .string()
  .transform((s) =>
    s
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .trim()
      .slice(0, 100),
  )
  .pipe(z.string().min(1));

export const attributionSchema = z.object({
  source: field,
  medium: field,
  campaign: field.optional(),
  content: field.optional(),
  term: field.optional(),
  referrer: field.optional(),
  landing: z.string().max(300).optional(),
  at: z.string().datetime(),
});
export type Attribution = z.infer<typeof attributionSchema>;

/** What is stored on the order (adds consent and, only with consent, Meta browser ids for CAPI). */
export const orderAttributionSchema = attributionSchema
  .partial({ source: true, medium: true, at: true })
  .extend({
    consent: z.boolean(),
    fbp: z.string().max(200).optional(),
    fbc: z.string().max(300).optional(),
  });
export type OrderAttribution = z.infer<typeof orderAttributionSchema>;

/** Known referrers → [source, medium]. Matched on the registrable host suffix. */
const KNOWN: [string, string, string][] = [
  ["google.", "google", "organic"],
  ["bing.com", "bing", "organic"],
  ["duckduckgo.com", "duckduckgo", "organic"],
  ["yahoo.com", "yahoo", "organic"],
  ["facebook.com", "facebook", "social"],
  ["fb.com", "facebook", "social"],
  ["fb.me", "facebook", "social"],
  ["instagram.com", "instagram", "social"],
  ["t.co", "twitter", "social"],
  ["twitter.com", "twitter", "social"],
  ["x.com", "twitter", "social"],
  ["linkedin.com", "linkedin", "social"],
  ["lnkd.in", "linkedin", "social"],
  ["tiktok.com", "tiktok", "social"],
  ["pinterest.com", "pinterest", "social"],
  ["youtube.com", "youtube", "social"],
  ["whatsapp.com", "whatsapp", "social"],
  ["wa.me", "whatsapp", "social"],
];
const known = (host: string) =>
  KNOWN.find(([d]) =>
    d.endsWith(".")
      ? host.startsWith(d) || host.includes(`.${d}`)
      : host === d || host.endsWith(`.${d}`),
  );

const hostOf = (u: string | null) => {
  if (!u) return null;
  try {
    return new URL(u).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
};

/**
 * Attribution for one storefront request, or null for "direct / internal" (which never overwrites
 * an existing touch). `ownHost` = the store host being visited.
 */
export function captureAttribution(
  url: URL,
  referrer: string | null,
  ownHost: string,
  now = new Date(),
): Attribution | null {
  const q = url.searchParams;
  const landing = url.pathname.slice(0, 300);
  const at = now.toISOString();
  const pick = (k: string) => q.get(k) ?? undefined;

  if (q.get("utm_source")) {
    const r = attributionSchema.safeParse({
      source: q.get("utm_source")!.toLowerCase(),
      medium: (q.get("utm_medium") ?? "unknown").toLowerCase(),
      campaign: pick("utm_campaign"),
      content: pick("utm_content"),
      term: pick("utm_term"),
      referrer: hostOf(referrer) ?? undefined,
      landing,
      at,
    });
    return r.success ? r.data : null;
  }
  // Click ids without UTM tags: we know the platform, not the campaign.
  if (q.get("gclid") || q.get("gbraid") || q.get("wbraid"))
    return { source: "google", medium: "cpc", landing, at };
  if (q.get("fbclid"))
    return { source: "facebook", medium: "paid_or_social", landing, at };

  const ref = hostOf(referrer);
  const own = ownHost
    .toLowerCase()
    .replace(/:\d+$/, "")
    .replace(/^www\./, "");
  if (!ref || ref === own) return null;
  const k = known(ref);
  if (k) return { source: k[1], medium: k[2], referrer: ref, landing, at };
  return { source: ref, medium: "referral", referrer: ref, landing, at };
}

export function encodeAttribution(a: Attribution) {
  return Buffer.from(JSON.stringify(a), "utf8").toString("base64url");
}

/** Cookie values are client-controlled: decode defensively and re-validate. */
export function decodeAttribution(
  raw: string | undefined | null,
): Attribution | null {
  if (!raw || raw.length > 2000) return null;
  try {
    const r = attributionSchema.safeParse(
      JSON.parse(Buffer.from(raw, "base64url").toString("utf8")),
    );
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}

/** Builds the attribution saved on an order. Meta browser ids only when the shopper consented. */
export function orderAttribution(input: {
  cookie: string | undefined;
  consent: string | undefined;
  fbp: string | undefined;
  fbc: string | undefined;
}): OrderAttribution {
  const a = decodeAttribution(input.cookie);
  const consent = input.consent === "granted";
  const clean = (v: string | undefined, max: number) =>
    v && /^fb\.\d\.\d+\.[\w.-]+$/.test(v) && v.length <= max ? v : undefined;
  return orderAttributionSchema.parse({
    ...(a ?? {}),
    consent,
    ...(consent
      ? { fbp: clean(input.fbp, 200), fbc: clean(input.fbc, 300) }
      : {}),
  });
}

/** "source / medium" label for reports. */
export const channelLabel = (a: { source?: string; medium?: string } | null) =>
  a?.source ? `${a.source} / ${a.medium ?? "unknown"}` : "(ישיר)";

/** A UTM-tagged link to a path of the store. */
export function campaignUrl(
  base: string,
  path: string,
  utm: {
    source: string;
    medium: string;
    campaign: string;
    content?: string;
    term?: string;
  },
) {
  if (!path.startsWith("/") || path.startsWith("//"))
    throw new Error("path must start with /");
  const u = new URL(path, base);
  const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, "_");
  u.searchParams.set("utm_source", norm(utm.source));
  u.searchParams.set("utm_medium", norm(utm.medium));
  u.searchParams.set("utm_campaign", norm(utm.campaign));
  if (utm.content) u.searchParams.set("utm_content", norm(utm.content));
  if (utm.term) u.searchParams.set("utm_term", utm.term.trim());
  return u.toString();
}
