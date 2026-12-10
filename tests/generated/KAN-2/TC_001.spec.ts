import { test } from '@playwright/test';
import { AutomationExercisePage } from '../../pages/KAN-2-Pages.page.js';

test('Successful user registration with all mandatory and optional fields', async ({ page }) => {
  const automationPage = new AutomationExercisePage(page);

  const uniqueEmail = `johndoe_${Date.now()}@example.com`;

  await automationPage.navigateToHome();
  await automationPage.clickSignupLogin();
  await automationPage.verifyNewUserSignupVisible();
  await automationPage.enterSignupDetails('John Doe', uniqueEmail);
  await automationPage.clickSignup();
  await automationPage.verifyEnterAccountInformationVisible();
  await automationPage.fillAccountInformation('Password123');
  await automationPage.selectOptionalCheckboxes();
  await automationPage.fillAddressDetails(
    'John',
    'Doe',
    'Automation Corp',
    '123 Main St',
    'Apt 4B',
    'United States',
    'California',
    'Los Angeles',
    '90001',
    '1234567890'
  );
  await automationPage.clickCreateAccount();
  await automationPage.verifyAccountCreatedVisible();
  await automationPage.clickContinue();
  await automationPage.verifyLoggedInAs('John Doe');
});