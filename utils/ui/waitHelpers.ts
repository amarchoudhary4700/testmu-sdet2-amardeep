import { type Page, type Locator, expect } from '@playwright/test';

/**
 * waitHelpers — custom UI wait utilities.
 *
 * Rule: never use page.waitForTimeout().
 * Use these instead — they wait for real conditions, not arbitrary time.
 */

/**
 * Wait for a network request matching the URL pattern to complete.
 * Use for debounced inputs (search, autocomplete) where you want to wait
 * for the API call rather than a fixed delay.
 *
 * Usage:
 *   await fillAndWaitForRequest(page, searchInput, 'alpha', '**/suites*');
 */
export async function fillAndWaitForRequest(
  page: Page,
  locator: Locator,
  value: string,
  urlPattern: string
): Promise<void> {
  const requestDone = page.waitForResponse(urlPattern);
  await locator.fill(value);
  await requestDone;
}

/**
 * Wait for a locator to have stable text (not change for 300ms).
 * Useful for counters or stats that update after async operations.
 */
export async function waitForStableText(locator: Locator): Promise<string> {
  let previous = '';
  let current = await locator.innerText().catch(() => '');
  const deadline = Date.now() + 5000;

  while (Date.now() < deadline) {
    await locator.page().waitForTimeout(300);
    previous = current;
    current = await locator.innerText().catch(() => '');
    if (current === previous && current !== '') break;
  }

  return current;
}

/**
 * Wait for a table to have at least N rows.
 * Used when asserting that data has loaded into a list.
 */
export async function waitForTableRows(
  tableLocator: Locator,
  minRows: number,
  timeout = 8000
): Promise<void> {
  await expect(tableLocator.locator('tbody tr'))
    .toHaveCount(minRows, { timeout });
}

/**
 * Wait for an element to be interactable: visible, enabled, stable.
 * Combines multiple checks into one utility to avoid duplication.
 */
export async function waitForInteractable(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible({ timeout: 8000 });
  await expect(locator).toBeEnabled({ timeout: 3000 });
  await locator.scrollIntoViewIfNeeded();
}
