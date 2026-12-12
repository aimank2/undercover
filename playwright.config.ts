import { defineConfig } from "@playwright/test";

// Their own ports and database, so the tests never touch a running app or its data.
const BACKEND = "http://127.0.0.1:8010";
const DASHBOARD = "http://localhost:5180";

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e/test-results",
  reporter: "list",
  workers: 1,
  use: { baseURL: DASHBOARD },
  webServer: [
    {
      command: "uv run -m uvicorn backend.main:app --port 8010",
      url: `${BACKEND}/api/health`,
      env: { UNDERCOVER_DB: "e2e/test.db", UNDERCOVER_RESET: "1" },
      reuseExistingServer: false,
    },
    {
      command: "npx vite dashboard --port 5180 --strictPort",
      url: DASHBOARD,
      env: { BACKEND_URL: BACKEND },
      reuseExistingServer: false,
    },
  ],
});
