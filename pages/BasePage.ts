import { type Page, type Locator, expect } from '@playwright/test';

/**
 * BasePage — the foundation every Page Object extends.
 *
 * Responsibilities:
 * - Holds the Playwright `page` reference
 * - Provides shared utilities: navigate, waitForLoad, waitForToast
 * - Defines the contract every page must implement (url getter)
 *
 * Rules:
 * - No assertions live here — only navigation and wait utilities
 * - No raw selectors leak out — locators are always properties, never inline strings
 * - Every method returns `this` where chaining makes sense
 */
export abstract class BasePage {
  protected readonly page: Page;

  // Shared UI elements present on every authenticated page
  readonly pageLoader: Locator;
  readonly toast: Locator;
  readonly toastMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageLoader = page.getByTestId('page-loader');
    this.toast = page.getByTestId('toast-notification');
    this.toastMessage = page.getByTestId('toast-message');
  }

  /** The route this page lives at — subclasses must define this */
  abstract get url(): string;

  /** Navigate to this page and wait for it to be ready */
  async goto(): Promise<this> {
    await this.page.goto(this.url);
    await this.waitForPageLoad();
    return this;
  }

  /**
   * Wait for the page to finish loading.
   * Waits for network idle AND the loader to disappear.
   * Override in subclasses that have custom loading signals.
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
    // If a loader is present, wait for it to disappear
    const loaderVisible = await this.pageLoader.isVisible().catch(() => false);
    if (loaderVisible) {
      await expect(this.pageLoader).toBeHidden({ timeout: 15_000 });
    }
  }

  /**
   * Wait for a toast notification and return its text.
   * Useful for asserting success/error messages after actions.
   */
  async waitForToast(expectedText?: string): Promise<string> {
    await expect(this.toast).toBeVisible({ timeout: 5_000 });
    const text = await this.toastMessage.innerText();
    if (expectedText) {
      expect(text).toContain(expectedText);
    }
    return text;
  }

  /** Assert current URL matches the page's expected URL */
  async assertOnPage(): Promise<void> {
    await expect(this.page).toHaveURL(new RegExp(this.url));
  }

  /** Scroll element into view before interacting — avoids flakiness on long pages */
  async scrollTo(locator: Locator): Promise<void> {
    await locator.scrollIntoViewIfNeeded();
  }

  /** Get current page title */
  async getTitle(): Promise<string> {
    return this.page.title();
  }
}
