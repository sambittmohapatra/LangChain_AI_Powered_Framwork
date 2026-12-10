import { expect, type Locator, type Page } from "@playwright/test";

export class SignupPage {
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly signupButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.nameInput = page.locator('input[data-qa="signup-name"]');
    this.emailInput = page.locator('input[data-qa="signup-email"]');
    this.signupButton = page.locator('button[data-qa="signup-button"]');
    this.errorMessage = page.locator('form[action="/signup"] p');
  }

  async navigate(): Promise<void> {
    await this.page.goto("/login", { waitUntil: "commit" });
    await this.nameInput.waitFor({ state: "visible" });
  }

  async signup(name: string, email: string): Promise<void> {
    await this.nameInput.fill(name);
    await this.emailInput.fill(email);
    await this.signupButton.click({ force: true });
  }

  async assertAccountInformationPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/signup$/);
  }

  async assertErrorMessageDisplayed(message: string): Promise<void> {
    await expect(this.errorMessage).toBeVisible();
    await expect(this.errorMessage).toHaveText(message);
  }

  async assertRequiredFieldsInvalid(): Promise<void> {
    const nameIsInvalid = await this.nameInput.evaluate(
      (element: HTMLInputElement) => !element.checkValidity()
    );
    const emailIsInvalid = await this.emailInput.evaluate(
      (element: HTMLInputElement) => !element.checkValidity()
    );

    expect(nameIsInvalid).toBeTruthy();
    expect(emailIsInvalid).toBeTruthy();
  }

  async assertNameValidationError(): Promise<void> {
    const message = await this.nameInput.evaluate(
      (element: HTMLInputElement) => element.validationMessage
    );

    expect(message).toBeTruthy();
  }

  async assertEmailValidationError(): Promise<void> {
    const message = await this.emailInput.evaluate(
      (element: HTMLInputElement) => element.validationMessage
    );

    expect(message).toBeTruthy();
  }
}
