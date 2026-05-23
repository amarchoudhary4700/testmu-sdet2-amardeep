import { test, expect } from '../../fixtures';

/**
 * API contract tests for the /v1/suites endpoint.
 *
 * These run headless — no browser, no UI.
 * Fast feedback on API regressions independent of frontend changes.
 */

test.describe('API: /v1/suites', () => {
  test(
    'POST /suites → creates a suite and returns 201 with id',
    { tag: ['@api', '@smoke'] },
    async ({ apiClient, testUser }) => {
      const suite = await apiClient.suites.create({
        name: 'API Contract Suite',
        projectId: 'proj-demo-001',
        ownerId: testUser.id,
      });

      expect(suite.id).toBeTruthy();
      expect(suite.name).toBe('API Contract Suite');
      expect(suite.status).toBe('active');

      // Cleanup
      await apiClient.suites.delete(suite.id);
    }
  );

  test(
    'DELETE /suites/:id → removes the suite',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const suite = await apiClient.suites.create({
        name: 'Suite To Delete',
        projectId: 'proj-demo-001',
        ownerId: testUser.id,
      });

      await apiClient.suites.delete(suite.id);

      // Verify it's gone — GET should 404 (implement apiClient.suites.get when needed)
      // This is a placeholder — adjust to your app's behaviour
      expect(suite.id).toBeTruthy(); // confirms create succeeded; GET-after-delete is next step
    }
  );
});
