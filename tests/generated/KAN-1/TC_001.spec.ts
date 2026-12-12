import { test, expect } from '@playwright/test';
import { AutomationExercisePages } from '../../pages/KAN-1-Pages.page.js';

test.describe('TC_001 Successful user registration', () => {
  test('Successful user registration with valid name and email', async ({ page }) => {
    const automationExercisePages = new AutomationExercisePages(page);
    const uniqueEmail = `johndoe_${Date.now()}@example.com`;

    await automationExercisePages.navigateToSignupLoginPage();
    await automationExercisePages.registerUser('John Doe', uniqueEmail);

    await expect(automationExercisePages.enterAccountInformationHeader).toBeVisible();
  });
});