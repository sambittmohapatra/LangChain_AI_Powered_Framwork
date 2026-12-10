import { test } from '@playwright/test';
import { AutomationExercisePage } from '../../pages/KAN-2-Pages.page.js';

test.skip('Attempt registration with an already registered email address', async ({ page }) => {
  const automationPage = new AutomationExercisePage(page);
  const existingEmail = process.env.TEST_USER_EMAIL;

  if (!existingEmail) {
    throw new Error("Set TEST_USER_EMAIL in .env to an existing account email.");
  }

  await automationPage.navigateToHome();
  await automationPage.clickSignupLogin();
  await automationPage.enterSignupDetails('John Doe', existingEmail);
  await automationPage.clickSignup();
  await automationPage.verifyEmailAlreadyExistsError();
});