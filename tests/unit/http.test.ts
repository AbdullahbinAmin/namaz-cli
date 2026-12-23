import { describe, expect, it } from 'vitest';
import { fetchJson } from '../../src/utils/http.js';
import { createHarness, json, type Handler } from '../helpers/runtime.js';

const URL_UNDER_TEST = new URL('https://example.test/data?city=Secretville');

function setup(handler: Handler, signal?: AbortSignal) {
  return createHarness({ fetch: handler, ...(signal && { signal }) });
}

/** Never answers, but honours the abort signal the way fetch does. */
const hang: Handler = (_url, init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => {
      reject(new DOMException('aborted', 'AbortError'));
    });
  });

describe('fetchJson', () => {
  it('identifies itself without personal details', async () => {
    let headers: Headers | undefined;
    const { runtime } = setup((_url, init) => {
      headers = new Headers(init?.headers);
      return json({ ok: true });
    });
    await expect(fetchJson(runtime, URL_UNDER_TEST)).resolves.toEqual({ ok: true });
    expect(headers?.get('user-agent')).toMatch(/^namaz-cli\/\d+\.\d+\.\d+/);
  });

  it('refuses plain HTTP', async () => {
    const { runtime, requests } = setup(() => json({}));
    await expect(fetchJson(runtime, new URL('http://example.test'))).rejects.toThrow('HTTPS');
    expect(requests).toHaveLength(0);
  });

  it('rejects a response that was redirected to plain HTTP', async () => {
    const { runtime } = setup(() => {
      const response = json({});
      Object.defineProperty(response, 'url', { value: 'http://example.test/data' });
      return response;
    });
    await expect(fetchJson(runtime, URL_UNDER_TEST)).rejects.toMatchObject({
      reason: 'reason.malformed',
    });
  });

  it('retries transient failures with increasing delays', async () => {
    let calls = 0;
    const { runtime, delays } = setup(() => {
      calls += 1;
      if (calls === 1) throw new TypeError('fetch failed');
      return calls === 2 ? json('', { status: 503 }) : json('done');
    });
    await expect(fetchJson(runtime, URL_UNDER_TEST)).resolves.toBe('done');
    expect(delays).toEqual([300, 900]);
  });

  it.each([
    [404, 'reason.status', 1],
    [400, 'reason.status', 1],
    [500, 'reason.server', 3],
    [429, 'reason.rateLimited', 3],
  ])('reports HTTP %i after the right number of attempts', async (status, reason, attempts) => {
    const { runtime, requests } = setup(() => json('', { status }));
    await expect(fetchJson(runtime, URL_UNDER_TEST)).rejects.toMatchObject({ reason, status });
    expect(requests).toHaveLength(attempts);
  });

  it('honours a short Retry-After and gives up on a long one', async () => {
    const short = setup(() => json('', { status: 429, headers: { 'retry-after': '2' } }));
    await expect(fetchJson(short.runtime, URL_UNDER_TEST)).rejects.toThrow();
    expect(short.delays).toEqual([2000, 2000]);

    const long = setup(() => json('', { status: 429, headers: { 'retry-after': '3600' } }));
    await expect(fetchJson(long.runtime, URL_UNDER_TEST)).rejects.toThrow();
    expect(long.requests).toHaveLength(1);
  });

  it('does not retry a malformed body', async () => {
    const { runtime, requests } = setup(() => new Response('<html>'));
    await expect(fetchJson(runtime, URL_UNDER_TEST)).rejects.toMatchObject({
      reason: 'reason.malformed',
    });
    expect(requests).toHaveLength(1);
  });

  it('times out', async () => {
    const { runtime } = setup(hang);
    await expect(
      fetchJson(runtime, URL_UNDER_TEST, { timeoutMs: 20, retries: 0 }),
    ).rejects.toMatchObject({ reason: 'reason.timeout' });
  });

  it('stops at once when the user cancels', async () => {
    const controller = new AbortController();
    const { runtime, requests } = setup(hang, controller.signal);
    const pending = fetchJson(runtime, URL_UNDER_TEST);
    controller.abort();
    await expect(pending).rejects.toMatchObject({ kind: 'aborted' });
    expect(requests).toHaveLength(1);
  });

  it('keeps query strings out of debug output', async () => {
    const lines: string[] = [];
    const { runtime } = setup(() => json({}));
    await fetchJson(runtime, URL_UNDER_TEST, { debug: (line) => lines.push(line) });
    expect(lines.join()).toContain('example.test/data');
    expect(lines.join()).not.toContain('Secretville');
  });
});
