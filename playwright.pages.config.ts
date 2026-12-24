import { defineConfig } from "@playwright/test";
import config from "./playwright.config";

// Serve the same relative dist at a project path, never the working directory.
const baseURL = "http://127.0.0.1:4173/curriculum-for-alexandra.github.io/";
export default defineConfig(config, {
  workers: 1,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  use: { baseURL },
  webServer: {
    command: "npm run preview:pages",
    url: baseURL,
    reuseExistingServer: false,
  },
});
