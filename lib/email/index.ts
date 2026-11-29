import type { EmailMessage, EmailProvider } from "./provider";

/** Outside production, the last messages are kept in memory for the dev mailbox (/api/dev/mail) and e2e tests. */
const devBox = ((
  globalThis as { __devMailbox?: EmailMessage[] }
).__devMailbox ??= []);

export function devMailbox(to?: string): EmailMessage[] {
  const all = [...devBox].reverse();
  return to ? all.filter((m) => m.to.toLowerCase() === to.toLowerCase()) : all;
}

/** Dev/default: no real mail leaves the system. */
export class ConsoleEmailProvider implements EmailProvider {
  sent: EmailMessage[] = [];
  async send(msg: EmailMessage) {
    this.sent.push(msg);
    if (process.env.NODE_ENV !== "production") {
      devBox.push(msg);
      if (devBox.length > 100) devBox.shift();
    }
    console.info(`[email:console] to=${msg.to} subject=${msg.subject}`);
  }
}

/** "Name <a@b>" or "a@b" → "a@b". */
export function addressOf(from: string) {
  return /<([^>]+)>/.exec(from)?.[1]?.trim() ?? from.trim();
}

/** Display names can't carry quotes, angle brackets or line breaks into the header. */
export function senderHeader(from: string, name?: string) {
  const clean = name
    ?.replace(/["<>\r\n\\]/g, "")
    .trim()
    .slice(0, 60);
  return clean ? `"${clean}" <${addressOf(from)}>` : from;
}

export class ResendEmailProvider implements EmailProvider {
  constructor(
    private apiKey: string,
    private from: string,
    private f: typeof fetch = fetch,
  ) {}
  async send(msg: EmailMessage) {
    const res = await this.f("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${this.apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from: senderHeader(this.from, msg.fromName),
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
        ...(msg.replyTo ? { reply_to: msg.replyTo } : {}),
        ...(msg.unsubscribeUrl
          ? {
              headers: {
                "List-Unsubscribe": `<${msg.unsubscribeUrl}>`,
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            }
          : {}),
      }),
    });
    if (!res.ok) {
      // Resend explains the problem (unverified domain, bad key…) in the body; no secrets in it.
      const why = (await res.text().catch(() => "")).slice(0, 300);
      throw new Error(`Resend HTTP ${res.status}: ${why}`);
    }
  }
}

export function getEmailProvider(
  env: Record<string, string | undefined> = process.env,
): EmailProvider {
  if (env.RESEND_API_KEY)
    return new ResendEmailProvider(
      env.RESEND_API_KEY,
      env.EMAIL_FROM ?? "onboarding@resend.dev",
    );
  return new ConsoleEmailProvider();
}
