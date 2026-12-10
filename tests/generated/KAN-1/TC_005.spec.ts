import { test } from "@playwright/test";
import { SignupPage } from "../../pages/KAN-1-SignupPage.page.js";

test("Attempt registration with valid name and empty email field", async ({
  page,
}) => {
  const signupPage = new SignupPage(page);

  await signupPage.navigate();
  await signupPage.signup("John Doe", "");
  await signupPage.assertEmailValidationError();
});