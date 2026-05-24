import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { UserRecord, CreateUserPayload } from '../../types/user.types';
import type { TestSuite, CreateTestSuitePayload, UpdateTestSuitePayload } from '../../types/suite.types';
import type { TestRun } from '../../types/run.types';
import { retry } from '../common/retry';
import { logger } from '../common/logger';

/**
 * ApiClient — typed wrappers around Playwright's request context.
 *
 * Design decisions:
 * - Namespaced by resource: apiClient.users, apiClient.suites, apiClient.runs
 * - All methods return typed entities — callers never touch raw APIResponse
 * - Failed requests throw readable errors with status + body included
 * - Retries on 429 (rate limit) and 5xx via the retry utility
 */
export class ApiClient {
  constructor(private readonly req: APIRequestContext) {}

  // ─── Users ───────────────────────────────────────────────────────────────

  users = {
    create: (payload: CreateUserPayload): Promise<UserRecord> =>
      this._post('/v1/users', payload),

    get: (id: string): Promise<UserRecord> =>
      this._get(`/v1/users/${id}`),

    list: (): Promise<UserRecord[]> =>
      this._get('/v1/users'),

    update: (id: string, payload: Partial<CreateUserPayload>): Promise<UserRecord> =>
      this._patch(`/v1/users/${id}`, payload),

    delete: (id: string): Promise<void> =>
      this._delete(`/v1/users/${id}`),
  };

  // ─── Suites ──────────────────────────────────────────────────────────────

  suites = {
    create: (payload: CreateTestSuitePayload): Promise<TestSuite> =>
      this._post('/v1/suites', payload),

    get: (id: string): Promise<TestSuite> =>
      this._get(`/v1/suites/${id}`),

    list: (projectId?: string): Promise<TestSuite[]> =>
      this._get('/v1/suites', projectId ? { projectId } : undefined),

    update: (id: string, payload: UpdateTestSuitePayload): Promise<TestSuite> =>
      this._patch(`/v1/suites/${id}`, payload),

    delete: (id: string): Promise<void> =>
      this._delete(`/v1/suites/${id}`),
  };

  // ─── Runs ─────────────────────────────────────────────────────────────────

  runs = {
    get: (id: string): Promise<TestRun> =>
      this._get(`/v1/runs/${id}`),

    list: (suiteId: string): Promise<TestRun[]> =>
      this._get(`/v1/runs`, { suiteId }),
  };

  // ─── Auth ─────────────────────────────────────────────────────────────────

  auth = {
    login: (email: string, password: string): Promise<{ token: string }> =>
      this._post('/v1/auth/login', { email, password }),

    logout: (): Promise<void> =>
      this._post('/v1/auth/logout', {}),

    /** Returns the raw response so callers can check 4xx status codes */
    loginRaw: (email: string, password: string): Promise<APIResponse> =>
      this.req.post('/v1/auth/login', { data: { email, password } }),
  };

  // ─── Private HTTP helpers ─────────────────────────────────────────────────

  private async _get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const res = await retry(() =>
      this.req.get(path, { params }),
      { retryOn: [429, 500, 502, 503] }
    );
    await this._assertOk(res, `GET ${path}`);
    return res.json();
  }

  private async _post<T>(path: string, data: unknown): Promise<T> {
    const t0 = Date.now();
    const res = await this.req.post(path, { data });
    logger.apiCall('POST', path, res.status(), Date.now() - t0);
    await this._assertOk(res, `POST ${path}`);
    return res.json();
  }

  private async _patch<T>(path: string, data: unknown): Promise<T> {
    const res = await this.req.patch(path, { data });
    await this._assertOk(res, `PATCH ${path}`);
    return res.json();
  }

  private async _delete(path: string): Promise<void> {
    const res = await this.req.delete(path);
    await this._assertOk(res, `DELETE ${path}`);
  }

  private async _assertOk(res: APIResponse, label: string): Promise<void> {
    if (!res.ok()) {
      const body = await res.text().catch(() => '[unreadable]');
      throw new Error(
        `[ApiClient] ${label} → HTTP ${res.status()} ${res.statusText()}\nURL: ${res.url()}\nBody: ${body}`
      );
    }
  }

  /** Expose raw response for tests that need to assert 4xx/5xx directly */
  async rawRequest(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    data?: unknown
  ): Promise<APIResponse> {
    switch (method) {
      case 'GET': return this.req.get(path);
      case 'POST': return this.req.post(path, { data });
      case 'PATCH': return this.req.patch(path, { data });
      case 'DELETE': return this.req.delete(path);
    }
  }
}
