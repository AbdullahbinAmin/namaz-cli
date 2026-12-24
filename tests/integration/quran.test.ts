import { describe, expect, it, vi } from 'vitest';
import { fakeQuranEnc, PLACEHOLDER } from '../helpers/quranenc.js';
import { cli, json, type Handler } from '../helpers/runtime.js';

const online = { fetch: fakeQuranEnc() };
const paths = (requests: readonly URL[]) => requests.map((url) => url.pathname).sort();

describe('quran command', () => {
  it.each(['quran 2:255', 'quran 2 255'])('looks up "%s"', async (argv) => {
    const { code, stdout, requests } = await cli(argv, online);
    expect(code).toBe(0);
    expect(stdout).toContain('Surah 2 • Ayah 255');
    expect(paths(requests)).toEqual([
      '/api/v1/translation/aya/urdu_luqman/2/255',
      '/api/v1/translations/updates',
    ]);
  });

  it('prints text byte for byte, with the source line underneath', async () => {
    const { stdout } = await cli('quran 1:1 --footnotes', { ...online, columns: 40 });
    const { arabic, translation, footnotes } = PLACEHOLDER;
    expect(stdout).toContain(`\n${arabic}\n`);
    expect(stdout).toContain(`\n${translation}\n`);
    expect(stdout).toContain(`\n${footnotes}\n`);
    expect(
      stdout.endsWith(
        '\nDr. Muhammad Luqman As-Salafi, version 6.5.4. Text taken from QuranEnc.com\n',
      ),
    ).toBe(true);
  });

  it('uses another translator with its own version', async () => {
    const { stdout, requests } = await cli('quran 112:1 --translator junagarhi', online);
    expect(paths(requests)[0]).toContain('urdu_junagarhi');
    expect(stdout).toContain('Muhammad Junagarhi, version 9.8.7. Text taken from QuranEnc.com');
  });

  it('shows footnotes only on request, and mentions them on a terminal', async () => {
    const { stdout, stderr } = await cli('quran 1:1 --no-color', { ...online, columns: 80 });
    expect(stdout).not.toContain(PLACEHOLDER.footnotes);
    expect(stderr).toContain('--footnotes');
  });

  it.each([null, ''])('says so when there are no footnotes (%j)', async (footnotes) => {
    const fetch = fakeQuranEnc({ footnotes });
    const { stdout } = await cli('quran 1:1 --footnotes', { fetch });
    expect(stdout).toContain('no footnotes for this verse');
  });

  it('prints exact text and attribution as JSON', async () => {
    const { stdout, stderr } = await cli('quran 1:1 --json --footnotes', online);
    expect(stderr).toBe('');
    expect(JSON.parse(stdout)).toEqual({
      schemaVersion: 1,
      surah: 1,
      ayah: 1,
      arabicText: PLACEHOLDER.arabic,
      translation: PLACEHOLDER.translation,
      hasFootnotes: true,
      footnotes: PLACEHOLDER.footnotes,
      language: 'ur',
      translator: { id: 'luqman', key: 'urdu_luqman', name: 'Dr. Muhammad Luqman As-Salafi' },
      version: '6.5.4',
      source: { name: 'QuranEnc.com', url: 'https://quranenc.com/en/browse/urdu_luqman' },
      attribution: 'Dr. Muhammad Luqman As-Salafi, version 6.5.4. Text taken from QuranEnc.com',
    });
    const short = await cli('quran 1:1 --json', online);
    expect(JSON.parse(short.stdout)).not.toHaveProperty('footnotes');
  });

  it.each([null, 5, 'latest', '1.0\u001b[2J'])(
    'shows the verse but no version when the version is %j',
    async (version) => {
      const { code, stdout, stderr } = await cli('quran 1:1 --json', {
        fetch: fakeQuranEnc({ version }),
      });
      expect(code).toBe(0);
      expect(stderr).toContain('could not be verified');
      expect(JSON.parse(stdout)).toMatchObject({
        version: null,
        attribution:
          'Dr. Muhammad Luqman As-Salafi, version not verified. Text taken from QuranEnc.com',
      });
    },
  );

  it('lists translators without a request', async () => {
    const { stdout, requests } = await cli('quran --translators');
    expect(stdout).toContain('luqman (default)');
    expect(stdout).toContain('Muhammad Junagarhi');
    expect(requests).toHaveLength(0);
    const list = JSON.parse((await cli('quran --translators --json')).stdout) as object;
    expect(list).toHaveProperty('translators.length', 2);
  });

  it('does not change translator with the interface language', async () => {
    const { requests, stdout } = await cli('quran 1:1 --lang ur', online);
    expect(paths(requests)[0]).toContain('urdu_luqman');
    expect(stdout).toContain('Text taken from QuranEnc.com');
    const saved = await cli('quran 1:1 --lang ur', {
      ...online,
      env: { NAMAZ_TRANSLATOR: 'junagarhi' },
    });
    expect(paths(saved.requests)[0]).toContain('urdu_junagarhi');
  });

  it.each([
    ['quran', 'Give a surah and ayah'],
    ['quran 0:1', 'Invalid surah 0'],
    ['quran 115:1', 'Invalid surah 115'],
    ['quran 1:8', 'Surah 1 has 7 verses'],
    ['quran 1:0', 'Surah 1 has 7 verses'],
    ['quran 2:1.5', 'Examples:'],
    ['quran 2:-5', 'Examples:'],
    ['quran -1:5', 'Examples:'],
    ['quran 2', 'Examples:'],
    ['quran 2:255:1', 'Examples:'],
    ['quran 1 2 3', 'Examples:'],
    ['quran two:five', 'Examples:'],
    ['quran 1:1 --translator someone', 'junagarhi, luqman'],
  ])('rejects "%s" without a request', async (argv, message) => {
    const { code, stdout, stderr, requests } = await cli(argv);
    expect(stderr).toContain(message);
    expect([code, stdout, requests.length]).toEqual([2, '', 0]);
  });

  it.each<[string, Handler, number, string]>([
    ['404', () => json('', { status: 404 }), 4, 'no entry for 1:1'],
    ['429', () => json('', { status: 429 }), 3, 'too many requests'],
    ['500', () => json('', { status: 500 }), 3, 'HTTP 500'],
    ['HTML', () => new Response('<html>'), 3, 'not in the expected format'],
    [
      'offline',
      () => {
        throw new TypeError('fetch failed');
      },
      3,
      'needs internet access',
    ],
  ])('reports %s and never tries the other translator', async (_name, fetch, exit, message) => {
    const { code, stdout, stderr, requests } = await cli('quran 1:1', { fetch });
    expect(stderr).toContain(message);
    expect([code, stdout]).toEqual([exit, '']);
    expect(requests.some((url) => url.href.includes('junagarhi'))).toBe(false);
  });

  it('reports a timeout', async () => {
    // Expire every request timer immediately instead of waiting for the real one.
    const timer = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort());
    const { code, stdout, stderr } = await cli('quran 1:1', {
      fetch: (_url, init) => {
        init?.signal?.throwIfAborted();
        throw new Error('the request should have been aborted');
      },
    });
    timer.mockRestore();
    expect(stderr).toContain('the request timed out');
    expect([code, stdout]).toEqual([3, '']);
  });

  const valid = { sura: '1', aya: '1', arabic_text: 'x', translation: 'y', footnotes: null };
  it.each([
    ['no result', {}],
    ['a list', { result: [] }],
    ['another verse', { result: { ...valid, aya: '2' } }],
    ['empty Arabic text', { result: { ...valid, arabic_text: ' ' } }],
    ['a missing translation', { result: { ...valid, translation: undefined } }],
    ['footnotes of the wrong type', { result: { ...valid, footnotes: 5 } }],
    ['missing footnotes', { result: { ...valid, footnotes: undefined } }],
  ])('rejects a response with %s', async (_name, body) => {
    const { code, stdout } = await cli('quran 1:1', { fetch: fakeQuranEnc({ body }) });
    expect([code, stdout]).toEqual([3, '']);
  });

  it('rejects text with terminal control characters instead of cleaning it', async () => {
    for (const field of ['arabic_text', 'translation', 'footnotes']) {
      const body = { result: { ...valid, [field]: 'a\u001b]0;title\u0007b' } };
      const { code, stdout, stderr } = await cli('quran 1:1', { fetch: fakeQuranEnc({ body }) });
      expect([code, stdout]).toEqual([3, '']);
      expect(stderr).toContain('control characters');
    }
  });

  it('is never contacted by prayer commands', async () => {
    for (const argv of ['hanafi', 'shafi', 'next', 'today', 'tomorrow', '']) {
      const { code, requests } = await cli(`${argv} --city Lahore`.trim());
      expect([code, requests.length]).toEqual([0, 0]);
    }
  });

  it('cancels cleanly', async () => {
    const { code, stderr } = await cli('quran 1:1', {
      signal: AbortSignal.abort(),
      fetch: () => {
        throw new DOMException('aborted', 'AbortError');
      },
    });
    expect(code).toBe(130);
    expect(stderr).toContain('Cancelled');
  });
});
