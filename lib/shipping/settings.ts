import { z } from "zod";

export const shippingSettingsSchema = z.object({
  pickupEnabled: z.boolean().default(true),
  pickupAddress: z.string().trim().max(200).default(""),
  deliveryEnabled: z.boolean().default(true),
  flatRateAgorot: z.number().int().min(0).max(1_000_000).default(3000),
  freeOverAgorot: z
    .number()
    .int()
    .min(0)
    .max(100_000_000)
    .nullable()
    .default(25000),
  /**
   * Shipping by weight (heavy goods): ascending tiers "up to X grams → price". When set they replace the flat
   * rate; an order heavier than the last tier can't be delivered (pickup only / contact the store).
   */
  weightTiers: z
    .array(
      z.object({
        maxGrams: z.number().int().min(1).max(100_000_000),
        priceAgorot: z.number().int().min(0).max(10_000_000),
      }),
    )
    .max(10)
    .default([])
    .transform((t) => [...t].sort((a, b) => a.maxGrams - b.maxGrams)),
});
export type ShippingSettings = z.infer<typeof shippingSettingsSchema>;

/** settings.shipping is untrusted JSON: re-validate on every read, fall back to defaults. */
export function readShipping(settings: unknown): ShippingSettings {
  const raw = (settings as { shipping?: unknown } | null)?.shipping;
  const r = shippingSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : shippingSettingsSchema.parse({});
}

/** Shipping text for people and the chat agent, e.g. "עד 30 ק״ג: ₪49 · עד 500 ק״ג: ₪250". */
export function describeWeightTiers(
  s: ShippingSettings,
  money: (a: number) => string,
): string {
  return s.weightTiers
    .map(
      (t) =>
        `עד ${(t.maxGrams / 1000).toLocaleString("he-IL")} ק״ג: ${money(t.priceAgorot)}`,
    )
    .join(" · ");
}
