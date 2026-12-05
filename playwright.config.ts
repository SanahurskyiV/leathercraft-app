import { defineConfig, devices } from "@playwright/test";

// e2e runs against the static build in out/ (run `npm run build` first).
const PORT = 4173;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx serve out -l ${PORT}`,
    url: `http://localhost:${PORT}/ua/`,
    reuseExistingServer: !process.env.CI,
  },
});
