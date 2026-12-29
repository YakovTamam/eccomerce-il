import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Hard rule: UI/route code never touches the platform (RLS-bypassing) connection directly.
  {
    files: ["app/**/*.{ts,tsx}", "components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@/lib/db/client",
              message:
                "Use withStore() for tenant data or lib/tenancy helpers for platform lookups (ADR 0002).",
            },
          ],
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "test-results/**",
    // Third-party hand tracker, served as is (ADR 0040)
    "public/demo/the-safe/ar/**",
    // Bundled demo sites, served as is (ADR 0042)
    "private/demos/**",
  ]),
]);

export default eslintConfig;
