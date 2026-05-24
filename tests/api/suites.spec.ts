import { test, expect } from '../../fixtures';
import { validateSchema, Schemas } from '../../utils/api/schemaValidator';
import { assertResponseTime, assertStatus, timed } from '../../utils/common/customAssertions';

/**
 * API tests — /v1/suites CRUD + error handling
 *
 * Coverage:
 * - POST creates a suite and returns correct schema      (@api, @smoke)
 * - GET retrieves a created suite                        (@api, @regression)
 * - PATCH updates suite fields                           (@api, @regression)
 * - DELETE removes the suite                             (@api, @regression)
 * - GET after DELETE returns 404                         (@api, @regression)
 * - POST with missing required fields returns 400        (@api, @regression)
 * - Unauthenticated request returns 401                  (@api, @regression)
 * - Response time is within threshold                    (@api, @regression)
 * - Schema validation on all responses                   (@api, @regression)
 */

test.describe('API — /v1/suites CRUD', () => {

  test(
    'POST /suites → creates suite, returns 201, valid schema',
    { tag: ['@api', '@smoke'] },
    async ({ apiClient, testUser }) => {
      const { result: suite, durationMs } = await timed(() =>
        apiClient.suites.create({
          name: 'API CRUD Test Suite',
          projectId: 'proj-001',
          ownerId: testUser.id,
        })
      );

      validateSchema(suite as Record<string, unknown>, Schemas.suite);
      expect(suite.name).toBe('API CRUD Test Suite');
      expect(suite.status).toBe('active');
      assertResponseTime(durationMs, 1000, 'POST /suites');

      // Cleanup
      await apiClient.suites.delete(suite.id);
    }
  );

  test(
    'GET /suites/:id → retrieves created suite',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const created = await apiClient.suites.create({
        name: 'Suite for GET test',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const { result: fetched, durationMs } = await timed(() =>
        apiClient.suites.get(created.id)
      );

      expect(fetched.id).toBe(created.id);
      expect(fetched.name).toBe(created.name);
      validateSchema(fetched as Record<string, unknown>, Schemas.suite);
      assertResponseTime(durationMs, 500, 'GET /suites/:id');

      await apiClient.suites.delete(created.id);
    }
  );

  test(
    'PATCH /suites/:id → updates name and reflects in subsequent GET',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const created = await apiClient.suites.create({
        name: 'Original Name',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const updated = await apiClient.suites.update(created.id, {
        name: 'Updated Name',
      });

      expect(updated.name).toBe('Updated Name');
      expect(updated.id).toBe(created.id);

      // Verify persistence with a fresh GET
      const fetched = await apiClient.suites.get(created.id);
      expect(fetched.name).toBe('Updated Name');

      await apiClient.suites.delete(created.id);
    }
  );

  test(
    'DELETE /suites/:id → subsequent GET returns 404',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const created = await apiClient.suites.create({
        name: 'Suite to delete',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      await apiClient.suites.delete(created.id);

      const res = await apiClient.rawRequest('GET', `/v1/suites/${created.id}`);
      await assertStatus(res, 404);
    }
  );

  test(
    'GET /suites → returns list and each item matches schema',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const created = await apiClient.suites.create({
        name: 'List endpoint test',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const suites = await apiClient.suites.list('proj-001');
      expect(Array.isArray(suites)).toBe(true);

      for (const suite of suites) {
        validateSchema(suite as Record<string, unknown>, Schemas.suite);
      }

      await apiClient.suites.delete(created.id);
    }
  );

});

test.describe('API — error handling', () => {

  test(
    'POST /suites with missing name → 400 with error message',
    { tag: ['@api', '@regression'] },
    async ({ apiClient }) => {
      const res = await apiClient.rawRequest('POST', '/v1/suites', {
        projectId: 'proj-001',
        // name intentionally omitted
      });

      await assertStatus(res, 400);
      const body = await res.json();
      expect(body).toHaveProperty('error');
      expect(body.error).toMatch(/name/i); // error mentions the missing field
    }
  );

  test(
    'GET /suites/:id with non-existent id → 404',
    { tag: ['@api', '@regression'] },
    async ({ apiClient }) => {
      const res = await apiClient.rawRequest('GET', '/v1/suites/does-not-exist-00000');
      await assertStatus(res, 404);
    }
  );

  test(
    'PATCH /suites/:id with invalid status enum → 422',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const created = await apiClient.suites.create({
        name: 'Enum validation test',
        projectId: 'proj-001',
        ownerId: testUser.id,
      });

      const res = await apiClient.rawRequest('PATCH', `/v1/suites/${created.id}`, {
        status: 'invalid-status-value',
      });

      await assertStatus(res, 422);

      await apiClient.suites.delete(created.id);
    }
  );

  test(
    'unauthenticated request to /suites → 401',
    { tag: ['@api', '@regression'] },
    async ({ request }) => {
      // Fire a request WITHOUT the auth header
      const res = await request.get(
        `${process.env.API_BASE_URL}/v1/suites`,
        { headers: { 'Content-Type': 'application/json' } } // No Authorization
      );
      await assertStatus(res, 401);
    }
  );

  test(
    'server error (5xx) is retried up to 3 times',
    { tag: ['@api', '@regression'] },
    async ({ page, apiClient }) => {
      // Mock a 503 response to verify retry behaviour
      let callCount = 0;
      await page.route('**/v1/suites/retry-test', (route) => {
        callCount++;
        if (callCount < 3) {
          route.fulfill({ status: 503, body: JSON.stringify({ error: 'Service unavailable' }) });
        } else {
          route.fulfill({ status: 200, body: JSON.stringify({ id: 'retry-test', name: 'ok', status: 'active', testCount: 0, ownerId: 'u1', createdAt: new Date().toISOString() }) });
        }
      });

      const suite = await apiClient.suites.get('retry-test');
      expect(suite.id).toBe('retry-test');
      expect(callCount).toBe(3);
    }
  );

});

test.describe('API — response time assertions', () => {

  test(
    'suite list endpoint responds within 800ms',
    { tag: ['@api', '@regression'] },
    async ({ apiClient }) => {
      const { durationMs } = await timed(() => apiClient.suites.list());
      assertResponseTime(durationMs, 800, 'GET /suites list');
    }
  );

  test(
    'suite create endpoint responds within 1000ms',
    { tag: ['@api', '@regression'] },
    async ({ apiClient, testUser }) => {
      const { result, durationMs } = await timed(() =>
        apiClient.suites.create({
          name: `Perf test suite ${Date.now()}`,
          projectId: 'proj-001',
          ownerId: testUser.id,
        })
      );
      assertResponseTime(durationMs, 1000, 'POST /suites');
      await apiClient.suites.delete(result.id);
    }
  );

});
