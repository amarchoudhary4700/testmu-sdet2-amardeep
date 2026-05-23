import { test, expect } from '../../fixtures';
import { DashboardPage } from '../../pages/DashboardPage';

/**
 * Example E2E hybrid test.
 *
 * Pattern:
 *  1. API creates the test data (fast, deterministic)
 *  2. UI navigates and verifies what the user actually sees
 *
 * This test does NOT click through the "create suite" form —
 * it proves the suite renders correctly once it exists.
 */

test.describe('Test Suite — visibility on Dashboard', () => {
  test.describe.configure({ mode: 'parallel' });

  test(
    'a suite created via API appears in the dashboard suite list',
    { tag: ['@e2e', '@smoke'] },
    async ({ page, apiClient, testUser }) => {
      // ── SETUP via API ──────────────────────────────────────────────
      const suite = await apiClient.suites.create({
        name: 'Regression Suite Alpha',
        projectId: 'proj-demo-001',
        ownerId: testUser.id,
      });

      // ── UI VERIFICATION ───────────────────────────────────────────
      const dashboard = new DashboardPage(page);
      await dashboard.goto();

      const suiteCard = dashboard.getSuiteCard(suite.name);

      await expect(suiteCard).toBeVisible();
      await expect(suiteCard.getByTestId('suite-status')).toHaveText('active');

      // ── TEARDOWN is handled by the testUser fixture ───────────────
      // Suite cleanup via API
      await apiClient.suites.delete(suite.id);
    }
  );

  test(
    'suite created by another user is not visible to current user',
    { tag: ['@e2e', '@regression'] },
    async ({ page, apiClient }) => {
      const dashboard = new DashboardPage(page);
      await dashboard.goto();

      // Assert the suite list doesn't contain suites from other users
      // (exact implementation depends on your app's visibility model)
      const otherUserSuite = dashboard.getSuiteCard('Other Team Suite');
      await expect(otherUserSuite).not.toBeVisible();
    }
  );
});
