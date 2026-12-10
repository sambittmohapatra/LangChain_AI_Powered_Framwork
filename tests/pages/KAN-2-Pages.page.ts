import { Page, Locator, expect } from '@playwright/test';

export class AutomationExercisePage {
  readonly page: Page;
  readonly signupLoginButton: Locator;
  readonly newUserSignupHeader: Locator;
  readonly signupNameInput: Locator;
  readonly signupEmailInput: Locator;
  readonly signupButton: Locator;
  readonly enterAccountInfoForm: Locator;
  readonly titleMrRadio: Locator;
  readonly passwordInput: Locator;
  readonly daysDropdown: Locator;
  readonly monthsDropdown: Locator;
  readonly yearsDropdown: Locator;
  readonly newsletterCheckbox: Locator;
  readonly optinCheckbox: Locator;
  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly companyInput: Locator;
  readonly address1Input: Locator;
  readonly address2Input: Locator;
  readonly countryDropdown: Locator;
  readonly stateInput: Locator;
  readonly cityInput: Locator;
  readonly zipcodeInput: Locator;
  readonly mobileNumberInput: Locator;
  readonly createAccountButton: Locator;
  readonly accountCreatedHeader: Locator;
  readonly continueButton: Locator;
  readonly loggedInAsUser: Locator;
  readonly signupEmailError: Locator;

  constructor(page: Page) {
    this.page = page;
    this.signupLoginButton = page.locator('a[href="/login"]');
    this.newUserSignupHeader = page.locator('.signup-form h2');
    this.signupNameInput = page.locator('input[data-qa="signup-name"]');
    this.signupEmailInput = page.locator('input[data-qa="signup-email"]');
    this.signupButton = page.locator('button[data-qa="signup-button"]');
    this.enterAccountInfoForm = page.locator('b:text("Enter Account Information")');
    this.titleMrRadio = page.locator('#id_gender1');
    this.passwordInput = page.locator('#password');
    this.daysDropdown = page.locator('#days');
    this.monthsDropdown = page.locator('#months');
    this.yearsDropdown = page.locator('#years');
    this.newsletterCheckbox = page.locator('#newsletter');
    this.optinCheckbox = page.locator('#optin');
    this.firstNameInput = page.locator('#first_name');
    this.lastNameInput = page.locator('#last_name');
    this.companyInput = page.locator('#company');
    this.address1Input = page.locator('#address1');
    this.address2Input = page.locator('#address2');
    this.countryDropdown = page.locator('#country');
    this.stateInput = page.locator('#state');
    this.cityInput = page.locator('#city');
    this.zipcodeInput = page.locator('#zipcode');
    this.mobileNumberInput = page.locator('#mobile_number');
    this.createAccountButton = page.locator('button[data-qa="create-account"]');
    this.accountCreatedHeader = page.locator('b:text("Account Created!")');
    this.continueButton = page.locator('a[data-qa="continue-button"]');
    this.loggedInAsUser = page.locator('a:has-text("Logged in as")');
    this.signupEmailError = page.locator('form[action="/signup"] p');
  }

  async navigateToHome() {
    await this.page.goto('/', { waitUntil: 'commit' });
    await this.signupLoginButton.waitFor({ state: 'visible' });
  }

  async clickSignupLogin() {
    await this.signupLoginButton.click();
  }

  async verifyNewUserSignupVisible() {
    await expect(this.newUserSignupHeader).toBeVisible();
  }

  async enterSignupDetails(name: string, email: string) {
    await this.signupNameInput.fill(name);
    await this.signupEmailInput.fill(email);
  }

  async clickSignup() {
    await this.signupButton.click();
  }

  async verifyEnterAccountInformationVisible() {
    await expect(this.enterAccountInfoForm).toBeVisible();
  }

  async fillAccountInformation(password: string) {
    await this.titleMrRadio.check();
    await this.passwordInput.fill(password);
    await this.daysDropdown.selectOption('1');
    await this.monthsDropdown.selectOption('1');
    await this.yearsDropdown.selectOption('1990');
  }

  async selectOptionalCheckboxes() {
    await this.newsletterCheckbox.check();
    await this.optinCheckbox.check();
  }

  async fillAddressDetails(firstName: string, lastName: string, company: string, address1: string, address2: string, country: string, state: string, city: string, zipcode: string, mobileNumber: string) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.companyInput.fill(company);
    await this.address1Input.fill(address1);
    await this.address2Input.fill(address2);
    await this.countryDropdown.selectOption(country);
    await this.stateInput.fill(state);
    await this.cityInput.fill(city);
    await this.zipcodeInput.fill(zipcode);
    await this.mobileNumberInput.fill(mobileNumber);
  }

  async fillRequiredAddressDetails(
    firstName: string,
    lastName: string,
    address1: string,
    country: string,
    state: string,
    city: string,
    zipcode: string,
    mobileNumber: string
  ) {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.address1Input.fill(address1);
    await this.countryDropdown.selectOption(country);
    await this.stateInput.fill(state);
    await this.cityInput.fill(city);
    await this.zipcodeInput.fill(zipcode);
    await this.mobileNumberInput.fill(mobileNumber);
  }

  async clickCreateAccount() {
    await this.createAccountButton.click();
  }

  async verifyAccountCreatedVisible() {
    await expect(this.accountCreatedHeader).toBeVisible();
  }

  async clickContinue() {
    await this.continueButton.click();
  }

  async verifyLoggedInAs(username: string) {
    await expect(this.loggedInAsUser).toContainText(username);
  }

  async verifyEmailAlreadyExistsError() {
    await expect(this.signupEmailError).toBeVisible();
  }

  async verifyEmailFormatValidationError() {
    const validationMessage = await this.signupEmailInput.evaluate(
      (input: HTMLInputElement) => input.validationMessage
    );

    expect(validationMessage).toBeTruthy();
  }

  async verifyValidationErrorsForBlankFields() {
    await expect(this.enterAccountInfoForm).toBeVisible();
    await expect(this.accountCreatedHeader).toHaveCount(0);
  }
}