import type { NextConfig } from "next";
import { securityHeaders } from "./lib/security/headers";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders(),
      },
    ];
  },
  // Dev: <slug>.localhost / app.localhost hosts (MVP_SPEC §4).
  allowedDevOrigins: ["*.localhost", "app.localhost", "localhost"],
  partialPrefetching: true,
  // Runtime file reads: the admin "צוות AI" page reads ops/ markdown, /admin/marketing imports ops/marketing/calendar JSON;
  // OG/apple icons read the bundled Heebo TTFs.
  outputFileTracingIncludes: {
    "/**": [
      "./ops/**/*.md",
      "./ops/marketing/calendar/*.json",
      "./assets/fonts/*.ttf",
    ],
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
