import { z } from "zod";

/** settings.notifications (untrusted JSON: re-validated on read). */
export const notificationSettingsSchema = z.object({
  newOrderEmail: z.boolean().default(true),
  /** Telegram message to owners/admins who linked their Telegram (assistant page). */
  newOrderTelegram: z.boolean().default(true),
});
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;

export function readNotifications(settings: unknown): NotificationSettings {
  const raw = (settings as { notifications?: unknown } | null)?.notifications;
  const r = notificationSettingsSchema.safeParse(raw ?? {});
  return r.success ? r.data : notificationSettingsSchema.parse({});
}
