import { z } from "zod";

/** settings.ai — how the ordering agent talks (untrusted JSON: re-validated on every read). */
export const aiSettingsSchema = z.object({
  tone: z.string().trim().max(300).default(""),
  hours: z.string().trim().max(300).default(""),
  policies: z.string().trim().max(1500).default(""),
  /** Accept voice notes: they are transcribed and handled like typed messages (ADR 0034). */
  voiceNotes: z.boolean().default(true),
});
export type AiSettings = z.infer<typeof aiSettingsSchema>;

export function readAiSettings(settings: unknown): AiSettings {
  const raw = (settings as { ai?: unknown } | null)?.ai;
  const r = aiSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : aiSettingsSchema.parse({});
}
