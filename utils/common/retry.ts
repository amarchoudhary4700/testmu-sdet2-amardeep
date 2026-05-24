/**
 * retry — generic retry wrapper for async operations.
 *
 * Used in ApiClient for transient network failures (429, 5xx).
 * Also exported for test-level retries on unstable assertions.
 */

interface RetryOptions {
  /** Max number of attempts (default: 3) */
  attempts?: number;
  /** Base delay in ms between retries — doubles each time (default: 500) */
  delayMs?: number;
  /** HTTP status codes that should trigger a retry (for APIResponse-returning fns) */
  retryOn?: number[];
  /** Custom condition: retry if fn returns true for the error */
  retryIf?: (err: Error) => boolean;
}

export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const { attempts = 3, delayMs = 500, retryOn = [], retryIf } = options;

  let lastError: Error = new Error('retry: no attempts made');

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const result = await fn();

      // If result is an APIResponse-like object, check status
      if (retryOn.length > 0 && isApiResponse(result)) {
        if (retryOn.includes(result.status())) {
          lastError = new Error(`[retry] HTTP ${result.status()} — attempt ${attempt}/${attempts}`);
          await sleep(delayMs * attempt);
          continue;
        }
      }

      return result;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Check custom retry condition
      if (retryIf && !retryIf(lastError)) {
        throw lastError;
      }

      if (attempt < attempts) {
        console.warn(`[retry] attempt ${attempt}/${attempts} failed: ${lastError.message}`);
        await sleep(delayMs * attempt); // exponential backoff
      }
    }
  }

  throw lastError;
}

/**
 * retryAssertion — retries a Playwright assertion block until it passes or times out.
 * Useful for assertions on eventually-consistent state.
 *
 * Usage:
 *   await retryAssertion(async () => {
 *     await expect(page.getByTestId('status')).toHaveText('active');
 *   }, { attempts: 5, delayMs: 1000 });
 */
export async function retryAssertion(
  assertionFn: () => Promise<void>,
  options: Pick<RetryOptions, 'attempts' | 'delayMs'> = {}
): Promise<void> {
  await retry(assertionFn, {
    ...options,
    retryIf: (err) => err.message.includes('expect'),
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Duck-typing check for Playwright APIResponse
function isApiResponse(val: unknown): val is { status: () => number } {
  return typeof val === 'object' && val !== null && typeof (val as any).status === 'function';
}
