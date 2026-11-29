export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Display name for the sender (e.g. the store's name); the address is always EMAIL_FROM's. */
  fromName?: string;
  replyTo?: string;
  /** Marketing mail: one-click unsubscribe (RFC 8058) for Gmail/Yahoo bulk-sender rules. */
  unsubscribeUrl?: string;
};
export interface EmailProvider {
  send(msg: EmailMessage): Promise<void>;
}
