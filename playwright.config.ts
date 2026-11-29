import { defineConfig } from "@playwright/test";

export default defineConfig({
  timeout: 90_000, // long end-to-end journeys (sign-up → build → publish → storefront)
  expect: { timeout: 15_000 },
  testDir: "tests/e2e",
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
