import { test } from "@playwright/test";
import { SignupPage } from "../../pages/KAN-1-SignupPage.page.js";

test.describe("TC_004 Attempt registration with empty name field and valid email", () => {
  test("should prevent registration and show validation error for empty name", async ({
    page,
  }) => {
    const signupPage = new SignupPage(page);
    const uniqueEmail = `valid_${Date.now()}@example.com`;

    await signupPage.navigate();
    await signupPage.signup("", uniqueEmail);
    await signupPage.assertNameValidationError();
  });
});