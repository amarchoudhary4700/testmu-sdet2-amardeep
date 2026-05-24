import { test, expect } from '../../fixtures';
import { DashboardPage } from '../../pages/DashboardPage';
import { SuitePage } from '../../pages/SuitePage';

/**
 * Integration (E2E) tests — API setup → UI verification.
 *
 * These are the "trust-the-full-stack" tests.
 * They exercise the real flow a user would experience:
 * data created via the backend, verified through the browser.
 *
 * Coverage:
 * - Suite created via API → visible in dashboard list         (@e2e, @smoke)
 * - Suite deleted via API → removed from dashboard list       (@e2e, @regression)
 * - Suite status updated via API → badge reflects in UI       (@e2e, @regression)
 * - Full create-in-UI → verify-via-API flow (reversed)        (@e2e, @regression)
 */

test.describe('E2E — API ↔ UI state consistency', () => {

  test(
    'suite created via API appears on the dashboard',
    { tag: ['@e2e', '@smoke'] },
    async ({ page, apiClient, testUser }) => {
      // ── Step 1: Create via API ─────────────────────────────────────
      const suite = await apiClient.suites.create({
        name: `E2E Integration Suite ${Date.now()}`,
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      // ── Step 2: Navigate to dashboard in browser ───────────────────
      const dashboard = new DashboardPage(page);
      await dashboard.goto();

      // ── Step 3: Assert it renders ──────────────────────────────────
      await dashboard.assertSuiteVisible(suite.name);

      const statusText = await dashboard.getSuiteStatus(suite.name);
      expect(statusText).toBe('active');

      // ── Teardown ───────────────────────────────────────────────────
      await apiClient.suites.delete(suite.id);
    }
  );

  test(
    'suite deleted via API disappears from the UI after refresh',
    { tag: ['@e2e', '@regression'] },
    async ({ page, apiClient, testUser }) => {
      const suite = await apiClient.suites.create({
        name: `Suite For Deletion Test ${Date.now()}`,
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const dashboard = new DashboardPage(page);
      await dashboard.goto();
      await dashboard.assertSuiteVisible(suite.name);

      // Delete via API (simulates another user or background process)
      await apiClient.suites.delete(suite.id);

      // Reload the page — suite should no longer appear
      await page.reload();
      await dashboard.waitForPageLoad();
      await dashboard.assertSuiteNotVisible(suite.name);
    }
  );

  test(
    'suite status updated via API → status badge reflects in UI',
    { tag: ['@e2e', '@regression'] },
    async ({ page, apiClient, testUser }) => {
      const suite = await apiClient.suites.create({
        name: `Status Sync Suite ${Date.now()}`,
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      // Verify initial status in UI
      const dashboard = new DashboardPage(page);
      await dashboard.goto();
      const initialStatus = await dashboard.getSuiteStatus(suite.name);
      expect(initialStatus).toBe('active');

      // Archive via API
      await apiClient.suites.update(suite.id, { status: 'archived' });

      // Reload and verify the UI reflects the new status
      await page.reload();
      await dashboard.waitForPageLoad();
      const updatedStatus = await dashboard.getSuiteStatus(suite.name);
      expect(updatedStatus).toBe('archived');

      // Cleanup
      await apiClient.suites.delete(suite.id);
    }
  );

  test(
    'suite created via UI → verifiable via API (reversed flow)',
    { tag: ['@e2e', '@regression'] },
    async ({ page, apiClient }) => {
      const suiteName = `UI Created Suite ${Date.now()}`;

      // ── Step 1: Create via UI ──────────────────────────────────────
      const suitePage = new SuitePage(page);
      await suitePage.goto();
      await suitePage.createSuite({ name: suiteName });
      await suitePage.waitForToast('Suite created');

      // ── Step 2: Verify it exists in the API ───────────────────────
      const suites = await apiClient.suites.list('proj-001');
      const created = suites.find((s) => s.name === suiteName);

      expect(created, `Suite '${suiteName}' not found via API after UI creation`).toBeDefined();
      expect(created!.status).toBe('active');

      // ── Teardown ───────────────────────────────────────────────────
      await apiClient.suites.delete(created!.id);
    }
  );

});
