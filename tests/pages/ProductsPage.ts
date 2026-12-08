import { expect, type Locator, type Page } from "@playwright/test";

export class ProductsPage {
  readonly title: Locator;
  readonly menuButton: Locator;
  readonly logoutButton: Locator;

  constructor(private readonly page: Page) {
    this.title = page.locator(".title");
    this.menuButton = page.getByRole("button", { name: "Open Menu" });
    this.logoutButton = page.getByRole("button", { name: "Logout" });
  }

  async expectLoaded(): Promise<void> {
    await expect(this.title).toHaveText("Products");
  }

  async logout(): Promise<void> {
    await this.menuButton.click();
    await this.logoutButton.click();
  }
}
