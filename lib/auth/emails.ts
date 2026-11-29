import { getEmailProvider } from "@/lib/email";
import type { EmailMessage } from "@/lib/email/provider";
import { log } from "@/lib/log";

/**
 * Auth mails never throw back into Better Auth: a mail outage must not break sign-up, and
 * "forgot password" must answer the same whether or not the address exists.
 */
export async function sendAuthEmail(kind: string, msg: EmailMessage) {
  try {
    await getEmailProvider().send(msg);
  } catch (e) {
    log.error("auth.email_failed", e, { kind });
  }
}
