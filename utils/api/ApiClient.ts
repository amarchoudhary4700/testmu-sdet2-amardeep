import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { UserRecord, CreateUserPayload } from '../../types/user.types';
import type { TestSuite, CreateTestSuitePayload } from '../../types/suite.types';

/**
 * ApiClient — typed wrappers around Playwright's request context.
 *
 * Why not axios or fetch?
 * → Playwright's request context shares the same auth session as the browser.
 *   One token, one place. No duplication.
 *
 * Structure: one namespace per resource (users, suites, runs).
 * Each method returns a typed entity, never a raw response.
 */
export class ApiClient {
  constructor(private readonly req: APIRequestContext) {}

  users = {
    create: async (payload: CreateUserPayload): Promise<UserRecord> => {
      const res = await this.req.post('/v1/users', { data: payload });
      await assertOk(res, 'users.create');
      return res.json();
    },

    get: async (id: string): Promise<UserRecord> => {
      const res = await this.req.get(`/v1/users/${id}`);
      await assertOk(res, 'users.get');
      return res.json();
    },

    delete: async (id: string): Promise<void> => {
      const res = await this.req.delete(`/v1/users/${id}`);
      await assertOk(res, 'users.delete');
    },
  };

  suites = {
    create: async (payload: CreateTestSuitePayload): Promise<TestSuite> => {
      const res = await this.req.post('/v1/suites', { data: payload });
      await assertOk(res, 'suites.create');
      return res.json();
    },

    delete: async (id: string): Promise<void> => {
      const res = await this.req.delete(`/v1/suites/${id}`);
      await assertOk(res, 'suites.delete');
    },
  };
}

/**
 * Throw a readable error if the API returns a non-2xx response.
 * Includes the response body so failures are debuggable immediately.
 */
async function assertOk(res: APIResponse, label: string): Promise<void> {
  if (!res.ok()) {
    const body = await res.text().catch(() => '[unreadable body]');
    throw new Error(
      `[ApiClient:${label}] HTTP ${res.status()} — ${res.url()}\n${body}`
    );
  }
}
