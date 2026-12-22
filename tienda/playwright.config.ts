import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: "http://localhost:3700",
    trace: "retain-on-failure",
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : undefined,
  },
  projects: [
    { name: "celular", use: { ...devices["Pixel 7"] } },
    { name: "compu", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: { command: "npm run start", url: "http://localhost:3700", reuseExistingServer: true, timeout: 120_000 },
});
