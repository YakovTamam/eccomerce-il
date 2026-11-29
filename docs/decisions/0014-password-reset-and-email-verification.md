# 0014 — Password reset and e-mail verification

## Decision

- Better Auth's built-in flows: `sendResetPassword` (link valid 1 hour, single use, all sessions revoked on
  reset) and `emailVerification` (sent on sign-up, link valid 24 hours, auto sign-in after verifying).
- Verification is **soft**: sign-in works without it (no lock-out if a mail is delayed), a banner with a
  "resend" button (3 per hour) shows across the dashboard, and an unverified account cannot connect a payment
  terminal (where money goes must be tied to a reachable owner).
- "Forgot password" answers the same for unknown addresses (no account enumeration). Auth mails never throw
  back into the auth flow; failures are logged.
- Dev/e2e: the console mail provider keeps the last 100 messages in memory, readable at `/api/dev/mail`
  (404 in production). E2E tests follow the real links from there.

## Consequences

- Production needs a real mail provider (`RESEND_API_KEY` + a verified `EMAIL_FROM` domain), otherwise
  nobody can reset a password or verify.
