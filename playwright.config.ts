import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers : 2,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "https://www.saucedemo.com",
    trace: "retain-on-failure",
  },
});
