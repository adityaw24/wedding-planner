import { defineConfig } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  // GitHub's runners are several times slower than a laptop.
  timeout: process.env.CI ? 120_000 : 45_000,
  expect: { timeout: process.env.CI ? 15_000 : 5_000 },
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: { baseURL, channel: "chrome", locale: "id-ID", screenshot: "only-on-failure" },
  // Runs the production build against its own database, never the one in .env.local.
  webServer: [{ command: "bun e2e/mail-server.ts", url: "http://127.0.0.1:3126" }, {
    command: "bun scripts/local-storage.ts", url: "http://127.0.0.1:3128", env: { STORAGE_PORT: "3128", STORAGE_FOLDER: "test-results/.storage" },
  }, {
    command: "node .output/server/index.mjs",
    url: `${baseURL}/masuk`,
    reuseExistingServer: false,
    env: {
      PORT: String(port),
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:54330/planner_test",
      BETTER_AUTH_URL: baseURL,
      ALLOW_LOCAL_INVITATION: "true",
      CRON_SECRET: "test-only-cron-secret",
      STORAGE_ENDPOINT: "http://127.0.0.1:3128",
      STORAGE_ACCESS_KEY_ID: "test",
      STORAGE_SECRET_ACCESS_KEY: "test",
      // The fake mail server above, with a self-signed certificate.
      SMTP_HOST: "127.0.0.1",
      SMTP_PORT: "3125",
      SMTP_USER: "test",
      SMTP_PASS: "test",
      SMTP_FROM: "planner@example.com",
      NODE_TLS_REJECT_UNAUTHORIZED: "0",
      BETTER_AUTH_SECRET: "test-only-secret-that-is-not-used-anywhere-else",
    },
  }],
});
