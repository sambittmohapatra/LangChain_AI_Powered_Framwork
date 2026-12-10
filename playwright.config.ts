import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.BASEURL;

if (!baseURL) {
  throw new Error("BASEURL must be set in the .env file.");
}

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers : 2,
  reporter:[ ["html"],["json", { outputFile: "test-results/execution.json" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    trace: "retain-on-failure",
  },
});
