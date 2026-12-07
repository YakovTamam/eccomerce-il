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
  // The admin "צוות AI" page reads the repo's ops/ markdown at runtime.
  outputFileTracingIncludes: { "/**": ["./ops/**/*.md"] },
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
