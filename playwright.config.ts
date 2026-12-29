import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  retries: process.env.CI ? 1 : 0,
  use: { baseURL: "http://127.0.0.1:4186", trace: "retain-on-failure" },
  webServer: {
    command: "pnpm exec vite preview --host 127.0.0.1 --port 4186 --strictPort",
    url: "http://127.0.0.1:4186",
    reuseExistingServer: !process.env.CI,
  },
});
