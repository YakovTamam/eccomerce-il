import { defineConfig } from "@playwright/test";

export default defineConfig({
  timeout: 90_000, // long end-to-end journeys (sign-up → build → publish → storefront)
  expect: { timeout: 15_000 },
  testDir: "tests/e2e",
  // CI runs the 3D concept sites on a machine of their own, one at a time: it has no graphics card,
  // so two of them side by side (or one next to a shop journey) run out of time.
  testMatch: process.env.E2E_PART === "3d" ? "*-concept.spec.ts" : undefined,
  testIgnore: process.env.E2E_PART === "shop" ? "*-concept.spec.ts" : undefined,
  use: {
    baseURL: "http://localhost:3000",
    launchOptions: {
      executablePath: process.env.PW_CHROMIUM_PATH || undefined,
    },
  },
  retries: process.env.CI ? 1 : 0,
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 180_000, // first dev compile on a cold CI machine
  },
});
