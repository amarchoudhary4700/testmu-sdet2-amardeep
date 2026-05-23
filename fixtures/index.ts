import { test as base, request, APIRequestContext } from '@playwright/test';
import { ApiClient } from '../utils/api/ApiClient';
import type { UserRecord } from '../types/user.types';

/**
 * Extended fixture set shared across all tests.
 *
 * Fixtures provided:
 *  - apiClient    → typed wrapper around Playwright's request context
 *  - testUser     → a seeded user created via API for this test
 *  - authedPage   → a page that's already authenticated (via storageState)
 */

type TestFixtures = {
  apiClient: ApiClient;
  testUser: UserRecord;
};

export const test = base.extend<TestFixtures>({
  /**
   * apiClient — reusable typed API wrapper.
   * Creates a fresh request context per test worker.
   */
  apiClient: async ({}, use) => {
    const requestContext: APIRequestContext = await request.newContext({
      baseURL: process.env.API_BASE_URL ?? 'https://api.staging.testmu.ai',
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.API_KEY ?? ''}`,
      },
    });

    const client = new ApiClient(requestContext);
    await use(client);

    await requestContext.dispose();
  },

  /**
   * testUser — creates a fresh user via API before each test,
   * cleans up after. Tests get isolated state.
   */
  testUser: async ({ apiClient }, use) => {
    const user = await apiClient.users.create({
      email: `test+${Date.now()}@testmu-qa.dev`,
      role: 'member',
    });

    await use(user);

    // Teardown: remove the user so tests don't accumulate state
    await apiClient.users.delete(user.id).catch(() => {
      // Best-effort cleanup — log but don't fail the test
      console.warn(`[fixture] Failed to clean up test user ${user.id}`);
    });
  },
});

export { expect } from '@playwright/test';
