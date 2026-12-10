import { test } from "@playwright/test";
import { SignupPage } from "../../pages/KAN-1-SignupPage.page.js";

test("Successful user registration with valid name and email address", async ({
  page,
}) => {
  const signupPage = new SignupPage(page);
  const uniqueEmail = `johndoe_${Date.now()}@example.com`;

  await signupPage.navigate();
  await signupPage.signup("John Doe", uniqueEmail);
  await signupPage.assertAccountInformationPage();
});