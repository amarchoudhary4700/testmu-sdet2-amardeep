import { test as setup, expect } from '@playwright/test';
import path from 'path';

const authFile = path.join(__dirname, '.auth/user.json');

/**
 * Auth setup — runs once before UI/E2E projects.
 * Logs in via the UI once, saves storageState (cookies + localStorage).
 * All downstream tests reuse this session — no login per test.
 */
setup('authenticate', async ({ page }) => {
  await page.goto('/login');

  await page.getByLabel('Email').fill(process.env.ADMIN_EMAIL ?? '');
  await page.getByLabel('Password').fill(process.env.ADMIN_PASSWORD ?? '');
  await page.getByRole('button', { name: 'Sign in' }).click();

  // Wait for post-login state — adjust selector to match your app
  await expect(page.getByTestId('dashboard-header')).toBeVisible();

  // Save session to disk — reused by all UI/E2E tests
  await page.context().storageState({ path: authFile });
});
