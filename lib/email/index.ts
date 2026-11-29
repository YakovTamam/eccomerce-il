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
        from: this.from,
        to: [msg.to],
        subject: msg.subject,
        text: msg.text,
        html: msg.html,
      }),
    });
    if (!res.ok) throw new Error(`Resend HTTP ${res.status}`);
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
