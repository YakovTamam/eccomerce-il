import { z } from "zod";

/** settings.ai — how the ordering agent talks (untrusted JSON: re-validated on every read). */
export const aiSettingsSchema = z.object({
  tone: z.string().trim().max(300).default(""),
  hours: z.string().trim().max(300).default(""),
  policies: z.string().trim().max(1500).default(""),
});
export type AiSettings = z.infer<typeof aiSettingsSchema>;

export function readAiSettings(settings: unknown): AiSettings {
  const raw = (settings as { ai?: unknown } | null)?.ai;
  const r = aiSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : aiSettingsSchema.parse({});
}
