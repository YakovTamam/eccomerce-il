import { z } from "zod";
import { decryptSecret } from "@/lib/crypto/secrets";

/**
 * settings.marketing (untrusted JSON: re-validated on every read).
 * Public ids are rendered into the storefront; the Meta CAPI token is stored encrypted and never leaves the server.
 */
export const metaPixelId = z
  .string()
  .trim()
  .regex(/^\d{8,20}$/, "מזהה פיקסל של מטא הוא מספר בן 8–20 ספרות");
export const googleTagId = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^(G|AW)-[A-Z0-9]{4,20}$/, "מזהה תג של גוגל מתחיל ב-G- או AW-");

export const marketingSettingsSchema = z.object({
  metaPixelId: metaPixelId.nullable().default(null),
  googleTagId: googleTagId.nullable().default(null),
  metaCapiTokenEnc: z.string().max(2000).nullable().default(null),
});
export type MarketingSettings = z.infer<typeof marketingSettingsSchema>;

export function readMarketingRaw(settings: unknown): MarketingSettings {
  const raw = (settings as { marketing?: unknown } | null)?.marketing;
  const r = marketingSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : marketingSettingsSchema.parse({});
}

/** Safe to render in the storefront. */
export function readMarketingPublic(settings: unknown) {
  const m = readMarketingRaw(settings);
  return { metaPixelId: m.metaPixelId, googleTagId: m.googleTagId };
}
export type MarketingPublic = ReturnType<typeof readMarketingPublic>;

/** Server only. Null when not configured or not decryptable (e.g. key rotated). */
export function readCapiToken(settings: unknown): string | null {
  const enc = readMarketingRaw(settings).metaCapiTokenEnc;
  if (!enc) return null;
  try {
    return decryptSecret(enc);
  } catch {
    return null;
  }
}
