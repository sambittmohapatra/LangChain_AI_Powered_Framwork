import { test, expect } from '@playwright/test';
import { AutomationExercisePages } from '../../pages/KAN-1-Pages.page.js';

test('Attempt registration with an already registered email address', async ({ page }) => {
  const automationExercisePages = new AutomationExercisePages(page);

  await automationExercisePages.navigateToSignupLoginPage();
  await automationExercisePages.registerUser('Jane Doe', 'existinguser@example.com');

  await expect(automationExercisePages.signupErrorEmailExists).toBeVisible();
});