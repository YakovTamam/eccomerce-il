/**
 * Security headers for every response (spec §11). The CSP allows only our own origin plus the ad pixels
 * stores may enable (they load only after consent). Scripts need 'unsafe-inline' because Next.js inlines
 * its RSC payload and a nonce-based CSP would force every page to render dynamically (no static/cached
 * storefront); everything else is locked down: no plugins, no <base> hijacking, no framing.
 * `form-action` is left open on purpose: the OAuth consent screen redirects to the client's callback.
 */
export function securityHeaders(prod = process.env.NODE_ENV === "production") {
  const pixelScripts =
    "https://connect.facebook.net https://www.googletagmanager.com";
  const pixelConnect =
    "https://*.facebook.com https://*.facebook.net https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.google.com https://*.doubleclick.net";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline' ${pixelScripts}${prod ? "" : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${pixelConnect}${prod ? "" : " ws: wss:"}`,
    "frame-src 'self' https://*.facebook.com https://*.doubleclick.net https://www.googletagmanager.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    ...(prod ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    { key: "X-Frame-Options", value: "DENY" }, // older browsers; CSP frame-ancestors covers the rest
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
    ...(prod
      ? [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
        ]
      : []),
  ];
}

/**
 * Only for the watch concept page (/the-safe), where a visitor can see a watch on their own wrist (ADR 0040).
 * It may open the camera and run its self-hosted hand tracker (WebAssembly). In return it is stricter than
 * the rest of the site: it can talk only to our own origin, so a camera picture has nowhere to go.
 */
export function tryOnHeaders(prod = process.env.NODE_ENV === "production") {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "form-action 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    ...(prod ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  return [
    { key: "Content-Security-Policy", value: csp },
    {
      key: "Permissions-Policy",
      value:
        "camera=(self), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
  ];
}

/**
 * Only for the private demo sites inside the admin panel (ADR 0042): self-contained pages that talk to our
 * own origin alone. The 3D ones unpack their models with WebAssembly and read textures from blob: URLs.
 */
export function demoSiteHeaders(prod = process.env.NODE_ENV === "production") {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self' blob:",
    "form-action 'self'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    ...(prod ? ["upgrade-insecure-requests"] : []),
  ].join("; ");
  return [{ key: "Content-Security-Policy", value: csp }];
}
