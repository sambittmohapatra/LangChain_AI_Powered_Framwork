import { expect, test } from "@playwright/test";
import { LoginPage } from "./pages/LoginPage.js";
import { ProductsPage } from "./pages/ProductsPage.js";

test("logs in with valid credentials @sanity", async ({ page }) => {
  const loginPage = new LoginPage(page);
  const productsPage = new ProductsPage(page);
  await loginPage.goto();
  await loginPage.login("standard_user", "secret_sauce");

  await expect(page).toHaveURL(/inventory\.html$/);
  await productsPage.expectLoaded();
});

test("rejects an invalid username and password", async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login("invalid_user", "invalid_password");

  await loginPage.expectError(
    "Epic sadface: Username and password do not match any user in this service"
  );
});

test("requires a username", async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login("", "secret_sauce");

  await loginPage.expectError("Epic sadface: Username is required");
});

test("requires a password", async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login("standard_user", "");

  await loginPage.expectError("Epic sadface: Password is required");
});

test("logs out from the inventory page", async ({ page }) => {
  const loginPage = new LoginPage(page);
  const productsPage = new ProductsPage(page);
  await loginPage.goto();
  await loginPage.login("standard_user", "secret_sauce");
  await expect(page).toHaveURL(/inventory\.html$/);

  await productsPage.logout();

  await expect(page).toHaveURL(/\/$/);
  await expect(loginPage.loginButton).toBeVisible();
});
