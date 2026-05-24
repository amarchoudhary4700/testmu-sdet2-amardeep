import { defineConfig, devices } from '@playwright/test';
import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '.env.local') });

const AUTH_FILE = path.join(__dirname, 'fixtures/.auth/user.json');

/**
 * Multi-project configuration.
 *
 * Projects:
 *  auth-setup     → runs once, saves storageState, no browser tests
 *  api            → headless API tests, no browser, fastest
 *  ui             → chromium, authenticated via storageState
 *  e2e            → chromium, hybrid API+UI flows
 *  cross-browser  → smoke tests on chromium + firefox (tagged @cross-browser)
 */
export default defineConfig({
  testDir: './tests',
  outputDir: './reports/test-results',

  fullyParallel: true,
  forbidOnly: !!process.env.CI,

  // 1 retry on CI for transient network blips; 0 locally to see real failures fast
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,

  reporter: [
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['junit', { outputFile: 'reports/junit.xml' }], // Jenkins-friendly
    ['line'],
    // ['allure-playwright'],  ← uncomment once allure-playwright is installed
  ],

  use: {
    baseURL: process.env.BASE_URL ?? 'https://www.testmuai.com/',
    trace: 'retain-on-failure',          // trace viewer on failure
    screenshot: 'only-on-failure',       // screenshot on failure
    video: 'retain-on-failure',          // video on failure
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  projects: [
    // ── Auth setup — runs once before UI/E2E ───────────────────────────────
    {
      name: 'auth-setup',
      testMatch: '**/fixtures/auth.setup.ts',
    },

    // ── API tests — no browser, fast ──────────────────────────────────────
    {
      name: 'api',
      testDir: './tests/api',
      use: {
        baseURL: process.env.API_BASE_URL ?? 'https://api.staging.testmu.ai',
      },
    },

    // ── UI tests — chromium + saved auth ──────────────────────────────────
    {
      name: 'ui',
      testDir: './tests/ui',
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_FILE,
      },
    },

    // ── E2E hybrid flows ───────────────────────────────────────────────────
    {
      name: 'e2e',
      testDir: './tests/e2e',
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_FILE,
      },
    },

    // ── Cross-browser: same smoke tests on chromium AND firefox ───────────
    {
      name: 'chromium-smoke',
      testDir: './tests/ui',
      grep: /@cross-browser/,
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_FILE,
      },
    },
    {
      name: 'firefox-smoke',
      testDir: './tests/ui',
      grep: /@cross-browser/,
      dependencies: ['auth-setup'],
      use: {
        ...devices['Desktop Firefox'],
        storageState: AUTH_FILE,
      },
    },
  ],
});
