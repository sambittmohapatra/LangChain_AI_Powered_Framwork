import { test } from "@playwright/test";
import { SignupPage } from "../../pages/KAN-1-SignupPage.page.js";

test.describe("Attempt registration with empty required fields", () => {
  test("should display validation errors when required fields are empty", async ({
    page,
  }) => {
    const signupPage = new SignupPage(page);

    await signupPage.navigate();
    await signupPage.signup("", "");
    await signupPage.assertRequiredFieldsInvalid();
  });
});