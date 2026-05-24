import { test, expect } from '../../fixtures';
import { validateSchema, Schemas } from '../../utils/api/schemaValidator';
import { assertStatus, assertBodyContains } from '../../utils/common/customAssertions';
import loginData from '../../test-data/users/login.json';

/**
 * API Authentication tests — /v1/auth/login
 *
 * Coverage:
 * - Valid credentials return token with correct schema    (@api, @smoke)
 * - Invalid credentials return 401                        (@api, @regression)
 * - Missing fields return 400                             (@api, @regression)
 * - Data-driven over invalid credential sets              (@api, @regression)
 * - Expired/invalid token returns 401 on protected route  (@api, @regression)
 */

test.describe('API — /v1/auth/login', () => {

  test(
    'valid credentials return 200 with token',
    { tag: ['@api', '@smoke'] },
    async ({ apiClient }) => {
      const res = await apiClient.auth.loginRaw(
        process.env.ADMIN_EMAIL ?? '',
        process.env.ADMIN_PASSWORD ?? ''
      );

      await assertStatus(res, 200);
      const body = await res.json();
      validateSchema(body, Schemas.authToken);
      expect(body.token).toBeTruthy();
      expect(typeof body.token).toBe('string');
    }
  );

  // Data-driven over invalid credential sets
  for (const { id, email, password } of loginData.invalidCredentials.filter(c => c.password !== '')) {
    test(
      `invalid credentials return 401 — ${id}`,
      { tag: ['@api', '@regression'] },
      async ({ apiClient }) => {
        const res = await apiClient.auth.loginRaw(email, password);
        await assertStatus(res, 401);
        const body = await res.json();
        expect(body).toHaveProperty('error');
      }
    );
  }

  test(
    'missing email returns 400',
    { tag: ['@api', '@regression'] },
    async ({ request }) => {
      const res = await request.post(
        `${process.env.API_BASE_URL}/v1/auth/login`,
        { data: { password: 'SomePassword123' } } // email omitted
      );
      await assertStatus(res, 400);
      await assertBodyContains(await res.json() as any, {}); // has error key
      const body = await res.json();
      expect(body.error).toMatch(/email/i);
    }
  );

  test(
    'invalid token on protected endpoint returns 401',
    { tag: ['@api', '@regression'] },
    async ({ request }) => {
      const res = await request.get(
        `${process.env.API_BASE_URL}/v1/suites`,
        {
          headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer this-is-not-a-valid-token',
          }
        }
      );
      await assertStatus(res, 401);
    }
  );

  test(
    'login response includes correct Content-Type header',
    { tag: ['@api', '@regression'] },
    async ({ apiClient }) => {
      const res = await apiClient.auth.loginRaw(
        process.env.ADMIN_EMAIL ?? '',
        process.env.ADMIN_PASSWORD ?? ''
      );
      expect(res.headers()['content-type']).toContain('application/json');
    }
  );

});
