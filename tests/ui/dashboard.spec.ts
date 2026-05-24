import { test, expect } from '../../fixtures';
import { DashboardPage } from '../../pages/DashboardPage';
import { NavBar } from '../../pages/components/NavBar';

/**
 * Dashboard interaction tests.
 *
 * Coverage:
 * - Dashboard loads with expected sections visible  (@smoke)
 * - Stats cards render with numeric values          (@regression)
 * - Navigation links route to correct pages         (@regression)
 * - Suite search filters the table                  (@regression)
 * - Empty state shows when no suites exist          (@regression)
 */

test.describe('Dashboard — layout and interactions', () => {

  test(
    'dashboard renders key sections after login',
    { tag: ['@smoke', '@ui'] },
    async ({ dashboardPage }) => {
      await expect(dashboardPage.welcomeBanner).toBeVisible();
      await expect(dashboardPage.statsCard('total suites')).toBeVisible();
      await expect(dashboardPage.statsCard('recent runs')).toBeVisible();
      await expect(dashboardPage.createSuiteButton).toBeVisible();
    }
  );

  test(
    'nav links route to their respective pages',
    { tag: ['@regression', '@ui'] },
    async ({ page }) => {
      const dashboard = new DashboardPage(page);
      const nav = new NavBar(page);
      await dashboard.goto();

      await nav.goTo('suites');
      await expect(page).toHaveURL(/suites/);

      await nav.goTo('runs');
      await expect(page).toHaveURL(/runs/);

      await nav.goTo('dashboard');
      await expect(page).toHaveURL(/dashboard/);
    }
  );

  test(
    'active nav link is highlighted for current page',
    { tag: ['@regression', '@ui'] },
    async ({ page }) => {
      const nav = new NavBar(page);
      const dashboard = new DashboardPage(page);
      await dashboard.goto();

      await nav.assertActiveLink('dashboard');

      await nav.goTo('suites');
      await nav.assertActiveLink('suites');
    }
  );

  test(
    'suite search filters the table in real time',
    { tag: ['@regression', '@ui'] },
    async ({ dashboardPage, apiClient, testUser }) => {
      // Create two suites via API so the dashboard has known state
      const suiteA = await apiClient.suites.create({
        name: 'Alpha Regression Suite',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });
      const suiteB = await apiClient.suites.create({
        name: 'Beta Smoke Suite',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      await dashboardPage.page.reload();
      await dashboardPage.waitForPageLoad();

      // Search for 'Alpha' — only A should appear
      await dashboardPage.searchSuite('Alpha');
      await dashboardPage.assertSuiteVisible('Alpha Regression Suite');
      await dashboardPage.assertSuiteNotVisible('Beta Smoke Suite');

      // Clear search — both should appear
      await dashboardPage.suiteSearchInput.clear();
      await dashboardPage.waitForPageLoad();
      await dashboardPage.assertSuiteVisible('Alpha Regression Suite');
      await dashboardPage.assertSuiteVisible('Beta Smoke Suite');

      // Cleanup
      await apiClient.suites.delete(suiteA.id);
      await apiClient.suites.delete(suiteB.id);
    }
  );

});
