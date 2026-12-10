import { test } from "@playwright/test";
import { AutomationExercisePage } from "../../pages/KAN-2-Pages.page.js";

test("Successful user registration with mandatory fields only", async ({ page }) => {
  const automationPage = new AutomationExercisePage(page);

  const uniqueEmail = `janedoe+${Date.now()}@example.com`;

  await automationPage.navigateToHome();
  await automationPage.clickSignupLogin();
  await automationPage.enterSignupDetails("Jane Doe", uniqueEmail);
  await automationPage.clickSignup();

  await automationPage.verifyEnterAccountInformationVisible();
  await automationPage.fillAccountInformation("Password123");
  await automationPage.fillRequiredAddressDetails(
    "Jane",
    "Doe",
    "123 Main St",
    "United States",
    "California",
    "Los Angeles",
    "90001",
    "1234567890"
  );

  await automationPage.clickCreateAccount();
  await automationPage.verifyAccountCreatedVisible();
  await automationPage.clickContinue();
  await automationPage.verifyLoggedInAs("Jane Doe");
});