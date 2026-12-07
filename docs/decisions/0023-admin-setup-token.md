# 0023 — First platform admin via a one-time setup token

Status: accepted

## Context

The founder had to run SQL (`update users set platform_role = 'admin'`) to become platform admin.
An email allow-list would be the most convenient fix but is unsafe: anyone can register an admin's
address first, and email verification isn't reliable while no mail provider is configured
(auth mails fall back to the console).

## Decision

`/claim-admin` on the app host. It is offered only while (a) `ADMIN_SETUP_TOKEN` (≥ 16 chars, set
in Vercel) is configured and (b) no admin exists. A signed-in user who presents the token (constant-time
compare, rate-limited 5/hour/IP) becomes admin through one atomic `UPDATE … WHERE NOT EXISTS (admin)`.
Afterwards the page returns 404 for everyone. `pnpm admin:grant` stays for later admins/revocation.

## Consequences

- No SQL for the founder: sign up → open `/claim-admin` → paste the token.
- Whoever can read the Vercel env can become the first admin — same trust level as owning the deployment.
- Remove `ADMIN_SETUP_TOKEN` after the claim if desired; the page is already closed once an admin exists.
