import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PORT ?? 4310);

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  reporter: "list",
  use: {
    ...devices["Pixel 7"],
    baseURL: `http://127.0.0.1:${PORT}/magic-todolist/`,
    video: { mode: "on", size: { width: 412, height: 839 } },
    screenshot: "only-on-failure",
    launchOptions: { slowMo: 120 },
  },
  webServer: {
    command: "node scripts/build.ts && node scripts/serve.ts",
    url: `http://127.0.0.1:${PORT}/magic-todolist/`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
