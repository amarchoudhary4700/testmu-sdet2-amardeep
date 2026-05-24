import { type Page, type Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  // Locators — all defined here, never inline in tests
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorBanner: Locator;
  readonly errorMessage: Locator;
  readonly forgotPasswordLink: Locator;
  readonly rememberMeCheckbox: Locator;
  readonly passwordToggle: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.getByTestId('login-email');
    this.passwordInput = page.getByTestId('login-password');
    this.submitButton = page.getByTestId('login-submit');
    this.errorBanner = page.getByTestId('login-error-banner');
    this.errorMessage = page.getByTestId('login-error-message');
    this.forgotPasswordLink = page.getByTestId('forgot-password-link');
    this.rememberMeCheckbox = page.getByTestId('remember-me');
    this.passwordToggle = page.getByTestId('password-visibility-toggle');
  }

  get url(): string {
    return '/login';
  }

  /** Fill credentials and submit */
  async login(email: string, password: string): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  /** Login and assert redirect to dashboard */
  async loginExpectSuccess(email: string, password: string): Promise<void> {
    await this.login(email, password);
    await this.page.waitForURL('**/dashboard', { timeout: 10_000 });
  }

  /** Login and assert error state */
  async loginExpectError(email: string, password: string): Promise<string> {
    await this.login(email, password);
    await expect(this.errorBanner).toBeVisible({ timeout: 5_000 });
    return this.errorMessage.innerText();
  }

  /** Toggle password visibility and return current input type */
  async togglePasswordVisibility(): Promise<string> {
    await this.passwordToggle.click();
    return this.passwordInput.getAttribute('type') as Promise<string>;
  }

  async assertEmailValidationError(): Promise<void> {
    await expect(this.page.getByTestId('email-validation-error')).toBeVisible();
  }

  async assertPasswordValidationError(): Promise<void> {
    await expect(this.page.getByTestId('password-validation-error')).toBeVisible();
  }
}
