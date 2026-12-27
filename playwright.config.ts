import { defineConfig } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 45_000,
  fullyParallel: true,
  workers: 3,
  reporter: "list",
  use: { baseURL, channel: "chrome", locale: "id-ID", screenshot: "only-on-failure" },
  // Runs the production build against its own database, never the one in .env.local.
  webServer: {
    command: "node .output/server/index.mjs",
    url: `${baseURL}/masuk`,
    reuseExistingServer: false,
    env: {
      PORT: String(port),
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgres://postgres:postgres@127.0.0.1:54330/planner_test",
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "test-only-secret-that-is-not-used-anywhere-else",
    },
  },
});
