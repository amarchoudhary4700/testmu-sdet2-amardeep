/**
 * logger — structured test-run logging.
 *
 * Output goes to stdout (captured by Playwright's reporter).
 * Prefixed with [testmu] so log lines are grepped easily.
 */

const PREFIX = '[testmu]';

export const logger = {
  info: (msg: string, data?: unknown): void => {
    console.log(`${PREFIX} INFO  ${msg}`, data !== undefined ? JSON.stringify(data) : '');
  },

  warn: (msg: string, data?: unknown): void => {
    console.warn(`${PREFIX} WARN  ${msg}`, data !== undefined ? JSON.stringify(data) : '');
  },

  error: (msg: string, data?: unknown): void => {
    console.error(`${PREFIX} ERROR ${msg}`, data !== undefined ? JSON.stringify(data) : '');
  },

  apiCall: (method: string, path: string, status: number, durationMs: number): void => {
    const level = status >= 400 ? 'WARN ' : 'INFO ';
    console.log(`${PREFIX} ${level} API ${method} ${path} → ${status} (${durationMs}ms)`);
  },

  step: (description: string): void => {
    console.log(`${PREFIX} STEP  ── ${description}`);
  },
};
