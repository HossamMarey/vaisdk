/** The browser tests, run against the built app: `pnpm test:browser`. */
import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  // Not `*.test.ts`, which would make `pnpm test` run them.
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  // Most tests wait on a replay in real time. With a worker for every other
  // core, a big machine slows each page enough to time them out. Only one of
  // these suites runs on a machine at once (DECISIONS.md).
  workers: process.env.CI ? 2 : 4,
  // A Scripted answer takes up to 20 seconds to replay.
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    // Unset until the server has started. The workers that run the tests read
    // this file after that.
    baseURL: `http://localhost:${process.env.WEB_SERVER_PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  // Port 0 is any free one, so several worktrees can run these at once.
  webServer: [
    {
      command: "pnpm exec next start --port 0",
      env: { SHOW_PLACEHOLDER_MASCOT: "" },
      wait: { stdout: /Local:\s+http:\/\/localhost:(?<web_server_port>\d+)/ },
    },
    // The same build with the placeholder Mascot, which is hidden until its art
    // is ready. The Mascot's specs run against it.
    {
      command: "pnpm exec next start --port 0",
      env: { SHOW_PLACEHOLDER_MASCOT: "1" },
      wait: {
        stdout: /Local:\s+http:\/\/localhost:(?<mascot_server_port>\d+)/,
      },
    },
    // The same build, told it's on Vercel, which is where visits are counted.
    {
      command: "pnpm exec next start --port 0",
      env: { VERCEL: "1" },
      wait: {
        stdout: /Local:\s+http:\/\/localhost:(?<vercel_server_port>\d+)/,
      },
    },
  ],
});
