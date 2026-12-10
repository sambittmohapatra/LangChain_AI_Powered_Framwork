import { expect, type Locator, type Page } from "@playwright/test";

export class SignupPage {
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly signupButton: Locator;

  constructor(private readonly page: Page) {
    this.nameInput = page.locator('input[data-qa="signup-name"]');
    this.emailInput = page.locator('input[data-qa="signup-email"]');
    this.signupButton = page.locator('button[data-qa="signup-button"]');
  }

  async goto(): Promise<void> {
    await this.page.goto("https://automationexercise.com/login", {
      waitUntil: "commit",
    });
    await this.nameInput.waitFor({ state: "visible" });
  }

  async signup(name: string, email: string): Promise<void> {
    await this.nameInput.fill(name);
    await this.emailInput.fill(email);
    await this.signupButton.click({ force: true });
  }

  async expectAccountInformationPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/signup$/);
  }
}