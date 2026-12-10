import { test } from '@playwright/test';
import { AutomationExercisePage } from '../../pages/KAN-2-Pages.page.js';

test('TC_005: Attempt registration with blank mandatory fields in the Enter Account Information form', async ({ page }) => {
  const automationPage = new AutomationExercisePage(page);

  await automationPage.navigateToHome();
  await automationPage.clickSignupLogin();
  await automationPage.enterSignupDetails('John Doe', `johndoe_${Date.now()}@example.com`);
  await automationPage.clickSignup();
  await automationPage.verifyEnterAccountInformationVisible();
  await automationPage.clickCreateAccount();
  await automationPage.verifyValidationErrorsForBlankFields();
});