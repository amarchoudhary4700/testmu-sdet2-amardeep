import { expect, type Locator } from '@playwright/test';
import type { APIResponse } from '@playwright/test';

/**
 * customAssertions — reusable assertion helpers that extend Playwright's expect.
 *
 * These live here rather than inline in tests so the assertion intent
 * is readable and consistent across the suite.
 */

/**
 * Assert API response time is within an acceptable threshold.
 *
 * Usage:
 *   const { response, durationMs } = await timedRequest(() => apiClient.rawRequest(...));
 *   assertResponseTime(durationMs, 500);
 */
export function assertResponseTime(
  durationMs: number,
  maxMs: number,
  label = 'API call'
): void {
  expect(
    durationMs,
    `${label} took ${durationMs}ms — expected under ${maxMs}ms`
  ).toBeLessThanOrEqual(maxMs);
}

/**
 * Assert API response has the expected status code.
 * More readable than checking res.status() inline.
 */
export async function assertStatus(
  res: APIResponse,
  expectedStatus: number
): Promise<void> {
  expect(
    res.status(),
    `Expected HTTP ${expectedStatus}, got ${res.status()}\nURL: ${res.url()}`
  ).toBe(expectedStatus);
}

/**
 * Assert response body contains expected fields (shallow check).
 * For full schema validation use validateSchema from schemaValidator.ts.
 */
export async function assertBodyContains(
  res: APIResponse,
  expected: Record<string, unknown>
): Promise<void> {
  const body = await res.json();
  for (const [key, value] of Object.entries(expected)) {
    expect(body[key], `Response body field '${key}'`).toEqual(value);
  }
}

/**
 * Assert that a locator has an aria-invalid attribute (form validation state).
 */
export async function assertFieldInvalid(locator: Locator, fieldName = 'field'): Promise<void> {
  await expect(
    locator,
    `Expected ${fieldName} to have aria-invalid="true"`
  ).toHaveAttribute('aria-invalid', 'true');
}

/**
 * Wrap a request in a timer and return both the result and duration.
 *
 * Usage:
 *   const { result, durationMs } = await timed(() => apiClient.suites.get(id));
 *   assertResponseTime(durationMs, 500);
 */
export async function timed<T>(fn: () => Promise<T>): Promise<{ result: T; durationMs: number }> {
  const t0 = performance.now();
  const result = await fn();
  const durationMs = Math.round(performance.now() - t0);
  return { result, durationMs };
}
