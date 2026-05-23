import { type Page, type Locator, expect } from '@playwright/test';

/**
 * LoginPage — Page Object for the /login route.
 *
 * Rules for all page objects in this framework:
 * 1. Locators are defined as class properties — one place to update when selectors change
 * 2. No assertions inside page objects — return data, let tests assert
 * 3. Exception: navigation assertions (waitForURL) are OK — they confirm the action completed
 * 4. Prefer getByRole / getByLabel over CSS selectors — resilient to DOM restructuring
 */
export class LoginPage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;

  constructor(private readonly page: Page) {
    this.emailInput = page.getByLabel('Email');
    this.passwordInput = page.getByLabel('Password');
    this.submitButton = page.getByRole('button', { name: 'Sign in' });
    this.errorMessage = page.getByTestId('login-error');
  }

  async goto(): Promise<void> {
    await this.page.goto('/login');
    await expect(this.submitButton).toBeVisible();
  }

  async loginWith(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async loginAndExpectSuccess(email: string, password: string): Promise<void> {
    await this.loginWith(email, password);
    await this.page.waitForURL('**/dashboard');
  }

  async getErrorMessage(): Promise<string> {
    await expect(this.errorMessage).toBeVisible();
    return this.errorMessage.innerText();
  }
}
