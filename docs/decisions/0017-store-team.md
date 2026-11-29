# 0017 — Store team: invitations and roles

## Decision

- Roles: **owner** (everything, incl. the team and ownership), **admin** (everything except changing
  owners/admins; invites staff), **staff** (orders, products, chats; no payments, team or legal settings).
  A store always keeps at least one owner; anyone may leave.
- Invitations by e-mail (`store_invitations`, RLS): random 32-byte token, only its SHA-256 is stored,
  valid 7 days, single use, one live invitation per address (a new one replaces the old link), revocable.
- The link opens `/invite/<token>`; the invitee signs in or signs up **with the invited address** and
  clicks to join. Accepting proves the address, so the account is marked e-mail-verified.
- Every change is audited: team.invite, team.join, team.role_change, team.remove, team.leave, team.invite_revoke.
- The token lookup is the one platform-level read (by hash, before a store context exists), like membership checks.
