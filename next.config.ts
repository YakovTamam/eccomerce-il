import { readdirSync } from "node:fs";
import type { NextConfig } from "next";
import {
  demoSiteHeaders,
  securityHeaders,
  tryOnHeaders,
} from "./lib/security/headers";

// Our own site only (Next does not group the host pattern, so it is grouped here): stores and the dashboard never match.
const PLATFORM_HOST = {
  type: "host" as const,
  value: "(?:(?:www\\.)?xn--4dbklvp7aj\\.xn--4dbrk0ce|localhost)",
};

const APP_HOST = {
  type: "host" as const,
  value: "app\\.(?:xn--4dbklvp7aj\\.xn--4dbrk0ce|localhost)",
};

/** Demo sites with a route, and so a function, of their own: app/_dashboard/admin/demos/view/<id>. */
const HEAVY_DEMOS = ["the-house", "kaluy", "tzatz"];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders(),
      },
      // Later rules win: the camera opens on this one page only (ADR 0040).
      {
        source: "/the-safe",
        has: [PLATFORM_HOST],
        headers: tryOnHeaders(),
      },
      // Concept pages stay open to anyone with the link, but out of search results:
      // they show other companies' brands, or shops that do not exist.
      ...["/the-safe", "/the-cover", "/darom", "/shaot"].map((source) => ({
        source,
        has: [PLATFORM_HOST],
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      })),
      {
        source: "/demo/:site/:file(.*\\.html)",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/admin/demos/view/:path*",
        has: [APP_HOST],
        headers: demoSiteHeaders(),
      },
      {
        source: "/demo/the-safe/ar/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      // The two big tracker files, packed ahead of time: the browser unpacks them itself.
      {
        source: "/demo/the-safe/ar/:file(.*\\.br)",
        headers: [
          { key: "Content-Encoding", value: "br" },
          { key: "Content-Type", value: "application/octet-stream" },
        ],
      },
      // The car concept: small packed 3D files, named by content in the query (ADR 0041).
      {
        source: "/demo/the-cover/cars/:file*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000" }],
      },
      {
        source: "/demo/the-cover/cars/:file(.*\\.br)",
        headers: [
          { key: "Content-Encoding", value: "br" },
          { key: "Content-Type", value: "application/octet-stream" },
        ],
      },
    ];
  },
  // The "shutter & rail" store concept: a self-contained static page, on the platform host only
  // (store and app hosts are rewritten by proxy.ts before this matches).
  async rewrites() {
    return [
      { source: "/darom", destination: "/demo/darom/index.html" },
      { source: "/shaot", destination: "/demo/shaot/index.html" },
      { source: "/the-safe", destination: "/demo/the-safe/index.html" },
      { source: "/the-cover", destination: "/demo/the-cover/index.html" },
    ];
  },
  // The watch concept was first shared as /kasefet. Platform host only: a store may own that path.
  async redirects() {
    return [
      {
        source: "/kasefet",
        has: [PLATFORM_HOST],
        destination: "/the-safe",
        permanent: false,
      },
    ];
  },
  // Dev: <slug>.localhost / app.localhost hosts (MVP_SPEC §4).
  allowedDevOrigins: ["*.localhost", "app.localhost", "localhost"],
  partialPrefetching: true,
  // Runtime file reads: the admin "צוות AI" page reads ops/ markdown, /admin/marketing imports ops/marketing/calendar JSON;
  // OG/apple icons read the bundled Heebo TTFs.
  // Only the demo routes carry private/demos. A function holds 250 MB, so each heavy site has a route of its own.
  outputFileTracingIncludes: {
    "/**/admin/demos/view/\\[...path\\]": readdirSync("private/demos")
      .filter((id) => !HEAVY_DEMOS.includes(id))
      .map((id) => `./private/demos/${id}/**/*`),
    ...Object.fromEntries(
      HEAVY_DEMOS.map((id) => [
        `/**/admin/demos/view/${id}/**`,
        [`./private/demos/${id}/**/*`],
      ]),
    ),
    "/**": [
      "./ops/**/*.md",
      "./ops/marketing/calendar/*.json",
      "./assets/fonts/*.ttf",
    ],
  },
  // Reel videos and pictures are never read at runtime; without this the "צוות AI" function weighed 430 MB.
  outputFileTracingExcludes: {
    "/**": ["./ops/marketing/visuals/**/*"],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
