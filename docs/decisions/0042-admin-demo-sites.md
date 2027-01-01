# 0042: Demo sites inside the admin panel

Date: 2026-12-29. Status: accepted (founder request).

## Decision

- `/admin/demos` lists every concept site and the example stores that exist on the platform. Platform admins only.
- Private sites live in `private/demos/<id>`, outside `public/`. One route, `/admin/demos/view/[...path]`, serves them after `requirePlatformAdmin()`. Paths are validated with Zod and limited to listed sites.
- They are self-contained (own fonts and libraries) and get a tighter CSP: own origin only, plus WebAssembly and `blob:` for 3D models.
- Sites already public (`/the-cover`, `/the-safe`, `/shaot`, `/darom`) stay public and are only linked.
- Platform admins see a shortcut on the dashboard home page.

## Security fix found on the way

Admin pages were guarded in the layout only. Next renders a page alongside its layout, so signed-out visitors were redirected, but the HTML already held the page's content (store names, owners' e-mails). Every admin page now calls the guard itself, first. `tests/unit/admin-guard.test.ts` enforces it and `tests/e2e/admin-demos.spec.ts` checks the raw HTML.

## Consequences

- To add a site: put its folder in `private/demos`, add a `cover.jpg` and one entry in `lib/admin/demos.ts`.
- `ops/marketing/visuals` is excluded from function bundles; "צוות AI" went from 430 MB to 84 MB.
- 2027-01-01: a function on Vercel holds 250 MB. Each heavy site (`HEAVY_DEMOS` in `next.config.ts`: The-House, Kaluy) has a route of its own under `view/<id>/`, so the shared function went from 163 MB of sites to about 68 MB. A unit test fails before the shared one fills up. To move another site: add its id there and copy its route file.
