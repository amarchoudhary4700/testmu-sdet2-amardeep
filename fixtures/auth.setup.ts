import { test as setup, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

export const AUTH_FILE = path.join(__dirname, '.auth/user.json');

setup('authenticate admin user', async ({ page }) => {
  // Ensure .auth directory exists
  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });

  await page.goto();
  await page.getByText('Login').click();

  await page.getByPlaceholder('Enter your email').fill(process.env.ADMIN_EMAIL ?? '');
  await page.getByRole('button', {name: 'Continue'}).click();
  await page.getByPlaceholder('password').fill(process.env.ADMIN_PASSWORD ?? '');
  await page.getByText('Login').click();

  // Confirm we're on the dashboard before saving session
  await expect(page.locator('.top__nav__product__title h1')).toBeVisible({ timeout: 15_000 });

  await page.context().storageState({ path: AUTH_FILE });
  console.log(`[auth-setup] Session saved to ${AUTH_FILE}`);
});
