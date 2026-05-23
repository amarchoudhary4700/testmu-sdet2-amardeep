import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

/**
 * Multi-project Playwright config.
 *
 * Projects:
 *  - "api"     → headless request context only, fast, no browser
 *  - "ui"      → chromium, uses saved auth storageState
 *  - "e2e"     → chromium, hybrid flows (API setup → UI verify)
 *  - "smoke"   → subset via grep tag, runs on every PR
 */
export default defineConfig({
  testDir: './tests',
  outputDir: './reports/test-results',

  /* Fail fast on CI, run all locally */
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,

  /* Reporters */
  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['line'],
    // Uncomment when Allure is wired in:
    // ['allure-playwright'],
  ],

  /* Global test settings */
  use: {
    baseURL: process.env.BASE_URL ?? 'https://staging.testmu.ai',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  projects: [
    /* ─── Auth setup (runs once, saves storageState) ─── */
    {
      name: 'auth-setup',
      testMatch: '**/fixtures/auth.setup.ts',
    },

    /* ─── API tests: headless, no browser ─── */
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: process.env.API_BASE_URL ?? 'https://api.staging.testmu.ai',
      },
    },

    /* ─── UI tests: chromium + saved auth ─── */
    {
      name: 'ui',
      testDir: './tests/ui',
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'fixtures/.auth/user.json',
      },
    },

    /* ─── E2E hybrid: API setup → UI verify ─── */
    {
      name: 'e2e',
      testDir: './tests/e2e',
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: 'fixtures/.auth/user.json',
      },
    },
  ],

  /* Global setup / teardown hooks */
  // globalSetup: './fixtures/global.setup.ts',
  // globalTeardown: './fixtures/global.teardown.ts',
});
