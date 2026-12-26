import { NextResponse, type NextRequest } from "next/server";
import { getRootDomains, resolveHost } from "@/lib/tenancy/resolve-host";
import {
  ATTRIBUTION_COOKIE,
  ATTRIBUTION_MAX_AGE,
  captureAttribution,
  encodeAttribution,
} from "@/lib/marketing/attribution";

// Paths that must never be rewritten: Next internals, API routes, well-known, static files.
// The public/ asset folders are listed too: on app.* and store hosts a rewrite would send
// /landing/x.webp to /_dashboard/landing/x.webp, a 404 (the sign-up page lost its store screenshots).
const PASSTHROUGH =
  /^\/(?:_next\/|api\/|uploads\/|\.well-known\/|favicon\.ico$|(?:landing|brand|demo|templates|marketing)\/|logo\.svg$)/;
// Internal route trees reachable only through our rewrites, never directly.
const INTERNAL = /^\/(?:_store|_dashboard|_preview)(?:\/|$)/;

/** Every request gets an id (forwarded to handlers and returned to the client) for log correlation. */
function withRequestId(req: NextRequest) {
  const id = crypto.randomUUID();
  const headers = new Headers(req.headers);
  headers.set("x-request-id", id);
  return { id, headers };
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const rid = withRequestId(req);
  const tag = <T extends NextResponse>(res: T) => {
    res.headers.set("x-request-id", rid.id);
    return res;
  };
  const host =
    req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";

  if (INTERNAL.test(pathname))
    return new NextResponse("Not found", { status: 404 });
  if (PASSTHROUGH.test(pathname))
    return tag(NextResponse.next({ request: { headers: rid.headers } }));

  const target = resolveHost(host, getRootDomains());
  const rewrite = (prefix: string) => {
    const url = req.nextUrl.clone();
    url.pathname = `${prefix}${pathname === "/" ? "" : pathname}`;
    return tag(
      NextResponse.rewrite(url, { request: { headers: rid.headers } }),
    );
  };
  // Storefront: remember the last non-direct marketing touch (first-party, campaign data only).
  const storefront = (prefix: string) => {
    const res = rewrite(prefix);
    if (req.method !== "GET") return res;
    const touch = captureAttribution(
      req.nextUrl,
      req.headers.get("referer"),
      host,
    );
    if (touch)
      res.cookies.set(ATTRIBUTION_COOKIE, encodeAttribution(touch), {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        maxAge: ATTRIBUTION_MAX_AGE,
        path: "/",
      });
    return res;
  };

  switch (target.kind) {
    case "platform":
      return tag(NextResponse.next({ request: { headers: rid.headers } }));
    case "app":
      return rewrite("/_dashboard");
    case "store":
      return storefront(`/_store/${target.slug}`);
    case "custom":
      return storefront(`/_store/${encodeURIComponent(target.hostname)}`);
    case "notfound":
      return new NextResponse("Not found", { status: 404 });
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image).*)"],
};
