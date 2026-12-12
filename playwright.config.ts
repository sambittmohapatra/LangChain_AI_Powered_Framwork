
import "dotenv/config";
import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.BASEURL;
const issueKey = process.env.JIRA_ISSUE_KEY;

if (!baseURL) {
  throw new Error("BASEURL must be set in the .env file.");
}

const jsonReportPath = issueKey
  ? `test-results/${issueKey}-execution.json`
  : "test-results/execution.json";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 3,
  timeout: 30_000,

  reporter: [
    ["html"],
    ["json", { outputFile: jsonReportPath }]
  ],

  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    trace: "retain-on-failure",
  },
});
