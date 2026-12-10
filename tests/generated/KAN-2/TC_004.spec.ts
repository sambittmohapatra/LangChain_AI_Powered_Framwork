import { test } from '@playwright/test';
import { AutomationExercisePage } from '../../pages/KAN-2-Pages.page.js';

test('Attempt registration with an invalid email format', async ({ page }) => {
  const automationPage = new AutomationExercisePage(page);

  await automationPage.navigateToHome();
  await automationPage.clickSignupLogin();
  await automationPage.enterSignupDetails('John Doe', 'invalid-email-format');
  await automationPage.clickSignup();
  await automationPage.verifyEmailFormatValidationError();
});