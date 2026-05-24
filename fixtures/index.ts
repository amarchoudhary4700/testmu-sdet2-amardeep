import { test as base, request, type APIRequestContext } from '@playwright/test';
import { ApiClient } from '../utils/api/ApiClient';
import { LoginPage } from '../pages/LoginPage';
import { DashboardPage } from '../pages/DashboardPage';
import type { UserRecord, CreateUserPayload } from '../types/user.types';

type TestFixtures = {
  apiClient: ApiClient;
  testUser: UserRecord;
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
};

export const test = base.extend<TestFixtures>({
  /**
   * apiClient — typed API wrapper, fresh context per worker.
   * Disposed automatically after each test.
   */
  apiClient: async ({}, use) => {
    const ctx: APIRequestContext = await request.newContext({
      baseURL: process.env.API_BASE_URL ?? 'https://api.staging.testmu.ai',
      extraHTTPHeaders: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.API_KEY ?? ''}`,
      },
    });
    await use(new ApiClient(ctx));
    await ctx.dispose();
  },

  /**
   * testUser — unique user created via API before each test, deleted after.
   * Gives every test a clean, isolated user identity.
   */
  testUser: async ({ apiClient }, use) => {
    const payload: CreateUserPayload = {
      email: `qa+${Date.now()}@testmu-qa.dev`,
      role: 'member',
      name: 'QA Test User',
    };
    const user = await apiClient.users.create(payload);
    await use(user);
    await apiClient.users.delete(user.id).catch((err) =>
      console.warn(`[fixture:testUser] cleanup failed for ${user.id}: ${err.message}`)
    );
  },

  /**
   * loginPage — pre-navigated LoginPage instance.
   */
  loginPage: async ({ page }, use) => {
    const lp = new LoginPage(page);
    await lp.goto();
    await use(lp);
  },

  /**
   * dashboardPage — LoginPage navigated to dashboard, returns DashboardPage.
   * Uses saved storageState (see auth.setup.ts) so no live login required.
   */
  dashboardPage: async ({ page }, use) => {
    const dp = new DashboardPage(page);
    await dp.goto();
    await use(dp);
  },
});

export { expect } from '@playwright/test';
