import { Page, Locator } from '@playwright/test';

export class AutomationExercisePages {
  readonly page: Page;
  readonly signupLoginMenuLink: Locator;
  readonly signupNameInput: Locator;
  readonly signupEmailInput: Locator;
  readonly signupButton: Locator;
  readonly signupErrorEmailExists: Locator;
  readonly enterAccountInformationHeader: Locator;

  constructor(page: Page) {
    this.page = page;
    this.signupLoginMenuLink = page.getByRole('link', { name: 'Signup / Login' });
    this.signupNameInput = page.getByPlaceholder('Name');
    this.signupEmailInput = page.locator('form').filter({ hasText: 'Signup' }).getByPlaceholder('Email Address');
    this.signupButton = page.getByRole('button', { name: 'Signup' });
    this.signupErrorEmailExists = page.getByText('Email Address already exist!');
    this.enterAccountInformationHeader = page.getByText('Enter Account Information');
  }

  async navigateToSignupLoginPage(): Promise<void> {
    await this.page.goto('/login', { waitUntil: 'commit' });
    await this.signupLoginMenuLink.waitFor({ state: 'visible' });
    await this.signupLoginMenuLink.click();
    await this.signupNameInput.waitFor({ state: 'visible' });
  }

  async enterSignupName(name: string): Promise<void> {
    await this.signupNameInput.fill(name);
  }

  async enterSignupEmail(email: string): Promise<void> {
    await this.signupEmailInput.fill(email);
  }

  async clickSignupButton(): Promise<void> {
    await this.signupButton.click();
  }

  async registerUser(name: string, email: string): Promise<void> {
    await this.enterSignupName(name);
    await this.enterSignupEmail(email);
    await this.clickSignupButton();
  }
}