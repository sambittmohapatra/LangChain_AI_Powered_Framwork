import { test } from "@playwright/test";
import { SignupPage } from "../../pages/KAN-1-SignupPage.page.js";

test("Attempt registration with an invalid email format", async ({ page }) => {
  const signupPage = new SignupPage(page);

  await signupPage.navigate();
  await signupPage.signup("John Doe", "invalid-email-format");
  await signupPage.assertEmailValidationError();
});