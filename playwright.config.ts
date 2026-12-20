import { defineConfig, devices } from "@playwright/test";
import { loadEnvFile } from "node:process";

try {
  loadEnvFile(".env");
} catch {}
const E2E_DB = process.env.E2E_DATABASE_URL ?? "";

const PORT = 3100;

/**
 * End-to-end tests: binubuksan ang totoong app sa browser.
 * Gumagamit ng hiwalay na database (E2E_DATABASE_URL sa .env, buburahin ang laman nito) at production build.
 * Patakbuhin: npm run test:e2e  (ihinto muna ang `npm run dev`, pareho silang gumagamit ng .next)
 */
export default defineConfig({
  testDir: "tests/e2e",
  // Iisang database: sunod-sunod ang tests para hindi magbanggaan
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "off",
    locale: "en-PH",
    timezoneId: "Asia/Manila",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/e2e-prepare.mjs && npx next build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    timeout: 300_000,
    reuseExistingServer: false,
    stdout: "ignore",
    stderr: "pipe",
    env: {
      E2E_DATABASE_URL: E2E_DB,
      DATABASE_URL: E2E_DB,
      DIRECT_URL: E2E_DB,
      SESSION_SECRET: process.env.SESSION_SECRET ?? "e2e-test-secret-hindi-para-sa-production-0123456789",
    },
  },
});
