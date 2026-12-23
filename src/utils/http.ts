import type { MessageKey } from '../locales/index.js';
import type { Runtime } from '../types.js';
import { VERSION } from '../version.js';
import { AppError } from './errors.js';

const MAX_RETRY_AFTER_MS = 5_000;

type FailureReason = Extract<MessageKey, `reason.${string}`>;

/** A failed request. Services turn this into an AppError that says what was being fetched. */
export class HttpError extends Error {
  override readonly name = 'HttpError';

  constructor(
    readonly reason: FailureReason,
    readonly status: number | null = null,
    readonly retryAfterMs: number | null = null,
  ) {
    super(status === null ? reason : `${reason} (HTTP ${status})`);
  }

  toAppError(key: MessageKey, params: Record<string, string | number> = {}): AppError {
    const reason =
      this.status === null
        ? { key: this.reason }
        : { key: this.reason, params: { status: this.status } };
    return new AppError('network', key, params, reason);
  }
}

export interface RequestOptions {
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly debug?: (message: string) => void;
}

function parseRetryAfter(header: string | null): number | null {
  return header !== null && /^\d+$/.test(header) ? Number(header) * 1000 : null;
}

function errorForStatus(response: Response): HttpError {
  const { status } = response;
  if (status === 429) {
    return new HttpError(
      'reason.rateLimited',
      status,
      parseRetryAfter(response.headers.get('retry-after')),
    );
  }
  return new HttpError(status >= 500 ? 'reason.server' : 'reason.status', status);
}

async function requestOnce(runtime: Runtime, url: URL, timeoutMs: number): Promise<unknown> {
  const timeout = AbortSignal.timeout(timeoutMs);
  let body: string;
  try {
    const response = await runtime.fetch(url, {
      headers: { accept: 'application/json', 'user-agent': `namaz-cli/${VERSION}` },
      signal: AbortSignal.any([runtime.signal, timeout]),
    });
    if (!response.ok) throw errorForStatus(response);
    // Never accept content that a redirect downgraded to plain HTTP.
    if (response.url.startsWith('http:')) throw new HttpError('reason.malformed');
    body = await response.text();
  } catch (error) {
    if (error instanceof HttpError) throw error;
    if (runtime.signal.aborted) throw new AppError('aborted', 'error.aborted');
    throw new HttpError(timeout.aborted ? 'reason.timeout' : 'reason.offline');
  }
  try {
    return JSON.parse(body) as unknown;
  } catch {
    throw new HttpError('reason.malformed');
  }
}

/** Delay before the next attempt, or null when retrying would not help. */
function retryDelay(error: HttpError, attempt: number): number | null {
  const backoff = 300 * 3 ** attempt;
  if (error.reason === 'reason.rateLimited') {
    const wait = error.retryAfterMs ?? backoff;
    return wait <= MAX_RETRY_AFTER_MS ? wait : null;
  }
  const transient: FailureReason[] = ['reason.offline', 'reason.timeout', 'reason.server'];
  return transient.includes(error.reason) ? backoff : null;
}

/** GETs JSON over HTTPS with a timeout and a few retries for transient failures. */
export async function fetchJson(
  runtime: Runtime,
  url: URL,
  { timeoutMs = 8_000, retries = 2, debug }: RequestOptions = {},
): Promise<unknown> {
  if (url.protocol !== 'https:') throw new Error('Refusing a request that is not HTTPS');
  // Query strings can hold a place name, so they are left out of debug output.
  const label = `${url.host}${url.pathname}`;
  for (let attempt = 0; ; attempt++) {
    const started = performance.now();
    try {
      const result = await requestOnce(runtime, url, timeoutMs);
      debug?.(`GET ${label}: ok in ${Math.round(performance.now() - started)} ms`);
      return result;
    } catch (error) {
      if (!(error instanceof HttpError)) throw error;
      debug?.(`GET ${label}: ${error.message}`);
      const delay = attempt < retries ? retryDelay(error, attempt) : null;
      if (delay === null) throw error;
      await runtime.sleep(delay);
    }
  }
}
