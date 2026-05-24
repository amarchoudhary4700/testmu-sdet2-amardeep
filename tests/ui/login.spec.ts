import { test, expect } from '../../fixtures';
import { LoginPage } from '../../pages/LoginPage';
import loginData from '../../test-data/users/login.json';

/**
 * Login flow tests.
 *
 * Coverage:
 * - Successful login redirects to dashboard          (@smoke)
 * - Invalid credentials show error message           (@regression)
 * - Form validation fires before submission          (@regression)
 * - Password visibility toggle                       (@regression)
 * - Logout clears session and redirects to login     (@smoke)
 * - Data-driven: parameterised over invalid creds    (@regression)
 * - Cross-browser: smoke test runs on chromium + firefox (@cross-browser)
 */

test.describe('Login — authentication flows', () => {

  // ─── Happy path ────────────────────────────────────────────────────────────

  test(
    'valid credentials redirect to dashboard',
    { tag: ['@smoke', '@ui'] },
    async ({ loginPage }) => {
      await loginPage.loginExpectSuccess(
        process.env.ADMIN_EMAIL ?? '',
        process.env.ADMIN_PASSWORD ?? ''
      );
      await expect(loginPage.page).toHaveURL(/dashboard/);
    }
  );

  test(
    'logged-in user sees their email in the user menu',
    { tag: ['@smoke', '@ui'] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.loginExpectSuccess(
        process.env.ADMIN_EMAIL ?? '',
        process.env.ADMIN_PASSWORD ?? ''
      );
      await page.getByTestId('user-menu-trigger').click();
      await expect(page.getByTestId('user-menu-email')).toContainText(
        process.env.ADMIN_EMAIL ?? ''
      );
    }
  );

  test(
    'logout clears session and returns to login page',
    { tag: ['@smoke', '@ui'] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();
      await loginPage.loginExpectSuccess(
        process.env.ADMIN_EMAIL ?? '',
        process.env.ADMIN_PASSWORD ?? ''
      );

      // Logout
      await page.getByTestId('user-menu-trigger').click();
      await page.getByTestId('logout-button').click();

      await expect(page).toHaveURL(/login/);

      // Attempt to navigate back — should redirect to login
      await page.goto('/dashboard');
      await expect(page).toHaveURL(/login/);
    }
  );

  // ─── Error states ──────────────────────────────────────────────────────────

  // Data-driven: parameterised over invalid credential sets from JSON
  for (const { id, email, password, expectedError } of loginData.invalidCredentials) {
    test(
      `invalid credentials — ${id}`,
      { tag: ['@regression', '@ui'] },
      async ({ loginPage }) => {
        const errorText = await loginPage.loginExpectError(email, password);
        expect(errorText).toContain(expectedError);
      }
    );
  }

  // ─── Form validation ───────────────────────────────────────────────────────

  for (const { id, email, password, expectedFieldError, expectedMessage } of loginData.validationCases) {
    test(
      `form validation — ${id}`,
      { tag: ['@regression', '@ui'] },
      async ({ loginPage }) => {
        await loginPage.emailInput.fill(email);
        await loginPage.passwordInput.fill(password);
        await loginPage.submitButton.click();

        const errorLocator = loginPage.page.getByTestId(`${expectedFieldError}-validation-error`);
        await expect(errorLocator).toBeVisible();
        await expect(errorLocator).toContainText(expectedMessage);
      }
    );
  }

  // ─── UI behaviour ─────────────────────────────────────────────────────────

  test(
    'password visibility toggle switches input type',
    { tag: ['@regression', '@ui'] },
    async ({ loginPage }) => {
      await loginPage.passwordInput.fill('SomePassword123');

      // Default: hidden
      await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');

      // Toggle: revealed
      const typeAfterToggle = await loginPage.togglePasswordVisibility();
      expect(typeAfterToggle).toBe('text');

      // Toggle back: hidden
      await loginPage.togglePasswordVisibility();
      await expect(loginPage.passwordInput).toHaveAttribute('type', 'password');
    }
  );

  test(
    'submit button is disabled while login request is in flight',
    { tag: ['@regression', '@ui'] },
    async ({ loginPage, page }) => {
      await loginPage.emailInput.fill(process.env.ADMIN_EMAIL ?? '');
      await loginPage.passwordInput.fill(process.env.ADMIN_PASSWORD ?? '');

      // Slow down the network response to observe loading state
      await page.route('**/v1/auth/login', async (route) => {
        await new Promise((r) => setTimeout(r, 800));
        await route.continue();
      });

      await loginPage.submitButton.click();
      await expect(loginPage.submitButton).toBeDisabled();
    }
  );

});

// ─── Cross-browser smoke ──────────────────────────────────────────────────────
// This describe block is picked up by the 'cross-browser' project in playwright.config.ts
// which runs it on both chromium and firefox.

test.describe('Login — cross-browser smoke', () => {
  test(
    'login page renders correctly and is interactive',
    { tag: ['@cross-browser', '@smoke'] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.submitButton).toBeVisible();
      await expect(loginPage.submitButton).toBeEnabled();
      await expect(loginPage.forgotPasswordLink).toBeVisible();

      // Verify page title
      await expect(page).toHaveTitle(/TestMu/);
    }
  );
});
