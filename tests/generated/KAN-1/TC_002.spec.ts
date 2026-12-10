import { test } from "@playwright/test";
import { SignupPage } from "../../pages/KAN-1-SignupPage.page.js";

test.describe("Attempt registration with an already registered email address", () => {
  test("should prevent registration and show error when email already exists", async ({
    page,
  }) => {
    const signupPage = new SignupPage(page);

    await signupPage.navigate();
    await signupPage.signup("Jane Doe", "existinguser@example.com");
    await signupPage.assertErrorMessageDisplayed("Email Address already exist!");
  });
});