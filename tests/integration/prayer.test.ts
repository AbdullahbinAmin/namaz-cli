import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { cli, json, type Handler } from '../helpers/runtime.js';

interface PrayerJson {
  date: { gregorian: string; hijri: unknown };
  location: Record<string, unknown>;
  timezone: string;
  madhab: string;
  method: { id: string };
  highLatitudeRule: string;
  times: Record<string, { time: string; iso: string } | null>;
  next: { prayer: string; date: string; remainingSeconds: number } | null;
}

async function report(argv: string, options: Parameters<typeof cli>[1] = {}) {
  const result = await cli(`${argv} --json`.trim(), options);
  expect(result.stderr).toBe('');
  expect(result.code).toBe(0);
  return JSON.parse(result.stdout) as PrayerJson;
}

const geojs: Handler = (url) => {
  expect(url.href).toBe('https://get.geojs.io/v1/ip/geo.json');
  return json({
    city: 'Lahore',
    country_code: 'PK',
    latitude: '31.558',
    longitude: '74.3507',
    timezone: 'Asia/Karachi',
  });
};

const place = (name: string, country: string, extra: object = {}) => ({
  name,
  country_code: country,
  latitude: 10,
  longitude: 20,
  timezone: 'UTC',
  feature_code: 'PPL',
  ...extra,
});

describe('1.0.0 commands', () => {
  it('hanafi keeps Hanafi Asr with the Karachi method', async () => {
    const data = await report('hanafi', { fetch: geojs });
    expect([data.madhab, data.method.id]).toEqual(['hanafi', 'Karachi']);
    // Values printed by the published 1.0.0 for Lahore on this date, within one minute.
    expect(data.times.fajr?.time).toBe('05:32');
    expect(data.times.asr?.time).toBe('15:27');
    expect(data.times.isha?.time).toBe('18:31');
  });

  it('shafi keeps Shafi Asr with the ISNA method', async () => {
    const data = await report('shafi', { fetch: geojs });
    expect([data.madhab, data.method.id]).toEqual(['shafi', 'ISNA']);
    expect(data.times.fajr?.time).toBe('05:47');
    expect(data.times.asr?.time).toBe('14:46');
    expect(data.times.isha?.time).toBe('18:17');
  });

  it('honours an explicit method but not a contradictory madhab', async () => {
    expect((await report('shafi --city Lahore --method MWL')).method.id).toBe('MWL');
    const conflict = await cli('hanafi --city Lahore --madhab shafi');
    expect(conflict.code).toBe(2);
    expect(conflict.stderr).toContain('cannot be combined');
  });
});

describe('prayer commands', () => {
  it('defaults to today with Hanafi Asr and the Karachi method', async () => {
    const data = await report('--city Lahore');
    expect(data).toMatchObject({
      date: { gregorian: '2026-12-23', hijri: { year: 1448, month: 7, day: 14 } },
      madhab: 'hanafi',
      method: { id: 'Karachi' },
      highLatitudeRule: 'angle',
      next: { prayer: 'dhuhr', date: '2026-12-23' },
    });
    expect(await report('today --city Lahore')).toEqual(data);
    expect(await report('prayer --city Lahore')).toEqual(data);
  });

  it('keeps madhab and method independent', async () => {
    const data = await report('--city Lahore --madhab shafi');
    expect([data.madhab, data.method.id]).toEqual(['shafi', 'Karachi']);
  });

  it("uses the location's own date, not the computer's", async () => {
    const now = '2026-12-23T13:00:00Z';
    expect((await report('--city Auckland', { now })).date.gregorian).toBe('2026-12-24');
    expect((await report('--city Chicago', { now })).date.gregorian).toBe('2026-12-23');
    expect((await report('tomorrow --city Auckland', { now })).date.gregorian).toBe('2026-12-25');
  });

  it('shows no next prayer for other dates', async () => {
    expect((await report('--city Lahore --date 2027-01-01')).next).toBeNull();
    expect((await report('--city Lahore --date 2026-12-23')).next).not.toBeNull();
  });

  it('finds the timezone of coordinates offline', async () => {
    const data = await report('--latitude 31.5204 --longitude 74.3587');
    expect(data.timezone).toBe('Asia/Karachi');
    expect((await report('--latitude -33.8 --longitude 151.2')).timezone).toBe('Australia/Sydney');
  });

  it('accepts coordinates at the limits', async () => {
    expect((await cli('--latitude 90 --longitude 180')).code).toBe(0);
    expect((await cli('--latitude -90 --longitude -180')).code).toBe(0);
  });

  it('prints the next prayer', async () => {
    const { stdout, code } = await cli('next --city Lahore', { now: '2026-12-23T17:30:00Z' });
    expect(code).toBe(0);
    expect(stdout).toMatch(/Next prayer\s+Fajr/);
    expect(stdout).toMatch(/05:32 AM \(tomorrow\)/);
    expect(stdout).toMatch(/Remaining\s+7h 02m/);
  });

  it.each([
    ['--date 2026-02-30', 'Invalid date'],
    ['tomorrow --date 2026-01-01', '--date cannot be combined'],
    ['--latitude 91 --longitude 0', 'Invalid latitude'],
    ['--latitude 10', 'must be given together'],
    ['--country Pakistan', 'Add a city'],
    ['--city Lahore --country Atlantis', 'Unknown country'],
    ['--timezone Nowhere', 'Invalid timezone'],
    ['--method guess', 'Choose one of'],
    ['--lang fr', 'Choose one of: en, ur'],
    ['--bogus', 'unknown option'],
    ['bogus', 'Unknown command "bogus"'],
  ])('rejects "%s" with exit code 2', async (argv, message) => {
    const { code, stdout, stderr } = await cli(argv);
    expect(stderr).toContain(message);
    expect(stdout).toBe('');
    expect(code).toBe(2);
  });
});

describe('location', () => {
  it('uses bundled cities offline and respects the country', async () => {
    expect((await report('--city hyderabad')).location.countryCode).toBe('PK');
    expect((await report('--city Hyderabad --country India')).timezone).toBe('Asia/Kolkata');
    expect((await report('--city لاہور')).location.city).toBe('Lahore');
  });

  it('labels automatic location as approximate', async () => {
    const { stdout } = await cli('', { fetch: geojs });
    expect(stdout).toContain('Lahore, Pakistan (approximate, from IP address)');
  });

  it('never falls back to a default city when detection fails', async () => {
    const { code, stdout, stderr } = await cli('hanafi', {
      fetch: () => {
        throw new TypeError('fetch failed');
      },
    });
    expect(code).toBe(3);
    expect(stdout).toBe('');
    expect(stderr).toContain('could not be detected (no connection)');
    expect(stderr).toContain('--city');
  });

  it.each([{}, [], { latitude: 'nil' }, { latitude: '1', longitude: '1', timezone: 'X' }])(
    'rejects a malformed IP location: %j',
    async (body) => {
      const { code, stderr } = await cli('', { fetch: () => json(body) });
      expect(code).toBe(3);
      expect(stderr).toContain('not in the expected format');
    },
  );

  it('sends only the city name to the geocoder', async () => {
    const { requests, stdout } = await cli('--city Tarbela --country PK', {
      fetch: () => json({ results: [place('Tarbela', 'PK', { admin1: 'Khyber' })] }),
    });
    expect(stdout).toContain('Tarbela, Khyber, Pakistan');
    expect(Object.fromEntries(requests[0]?.searchParams ?? [])).toEqual({
      name: 'Tarbela',
      count: '10',
      language: 'en',
      countryCode: 'PK',
    });
  });

  it('says which place it chose when a name is ambiguous', async () => {
    const { stderr, code } = await cli('--city Santiago', {
      fetch: () => json({ results: [place('Santiago', 'CL'), place('Santiago', 'PH')] }),
    });
    expect(code).toBe(0);
    expect(stderr).toContain('Using Santiago, Chile');
  });

  it('ignores results that are not populated places', async () => {
    const { code, stderr } = await cli('--city Nowhere', {
      fetch: () => json({ results: [place('Nowhere', 'US', { feature_code: 'AIRP' }), null, 5] }),
    });
    expect(code).toBe(4);
    expect(stderr).toContain('Could not find "Nowhere"');
  });

  it('requires an exact match for names in other scripts', async () => {
    const { code, requests } = await cli('--city شہر', {
      fetch: () => json({ results: [place('شہرستان', 'IR')] }),
    });
    expect(code).toBe(4);
    expect(requests.map((url) => url.searchParams.get('language'))).toEqual(['ur', 'ar']);
  });

  it('explains how to continue when the geocoder is unreachable', async () => {
    const { code, stderr } = await cli('--city Tarbela', {
      fetch: () => json('', { status: 503 }),
    });
    expect(code).toBe(3);
    expect(stderr).toContain('HTTP 503');
    expect(stderr).toContain('--latitude');
  });

  it('rejects malformed geocoder responses', async () => {
    for (const body of [[], { results: 'x' }]) {
      expect((await cli('--city Tarbela', { fetch: () => json(body) })).code).toBe(3);
    }
  });
});

describe('output', () => {
  it('draws a box only on wide terminals', async () => {
    const wide = await cli('--city Lahore', { columns: 80 });
    expect(wide.stdout).toContain('╭');
    expect(wide.stdout).toContain('\u001b[');
    const narrow = await cli('--city Lahore --no-color', { columns: 30 });
    expect(narrow.stdout).not.toContain('╭');
    expect(narrow.stdout).not.toContain('\u001b[');
    expect(narrow.stdout).toContain('Fajr: 05:32 AM');
  });

  it('is plain text when piped', async () => {
    const { stdout } = await cli('--city Lahore');
    expect(stdout).not.toContain('\u001b[');
    expect(stdout).toMatch(/Dhuhr\s+12:03 PM {2}\(next\)/);
  });

  it('supports Urdu without boxes', async () => {
    const { stdout } = await cli('--city Lahore --lang ur', {
      columns: 100,
      env: { NO_COLOR: '1' },
    });
    expect(stdout).toContain('فجر: 05:32 AM');
    expect(stdout).toContain('Lahore, پاکستان');
    expect(stdout).not.toContain('╭');
    expect((await cli('--date x --lang ur')).stderr).toContain('خرابی');
  });

  it('explains unavailable times', async () => {
    const { stdout } = await cli('--latitude 69.649 --longitude 18.956 --date 2026-06-21');
    expect(stdout).toMatch(/Sunrise\s+unavailable/);
    expect(stdout).toContain('does not rise or set');
  });

  it('shows coordinates when there is no place name', async () => {
    const { stdout } = await cli('--latitude 31.5 --longitude 74.3 --format 24h');
    expect(stdout).toContain('31.5, 74.3');
    expect(stdout).toMatch(/Isha\s+18:32/);
  });

  it('keeps debug output on stderr and free of saved values', async () => {
    const { stdout, stderr } = await cli('--debug --json', { env: { NAMAZ_CITY: 'Lahore' } });
    expect(() => JSON.parse(stdout) as unknown).not.toThrow();
    expect(stderr).toContain('settings from environment: city');
    expect(stderr).not.toContain('Lahore');
  });

  it('shows a stack trace only in debug mode, without the home directory', async () => {
    const options = {
      env: { NAMAZ_CITY: 'Lahore' },
      now: 'not a date',
    };
    const normal = await cli('', options);
    expect(normal.code).toBe(1);
    expect(normal.stderr).toContain('--debug');
    expect(normal.stderr).not.toContain('    at ');
    expect((await cli('--debug', options)).stderr).toContain('    at ');
  });

  it('prints help and version without network access', async () => {
    const help = await cli('--help');
    expect([help.code, help.stderr]).toEqual([0, '']);
    expect(help.stdout).toContain('Examples:');
    expect((await cli('--version')).stdout).toMatch(/^\d+\.\d+\.\d+/);
  });
});

describe('configuration precedence', () => {
  it('prefers flags, then environment, then saved settings, then defaults', async () => {
    const configDir = mkdtempSync(path.join(tmpdir(), 'namaz-cli-test-'));
    writeFileSync(
      path.join(configDir, 'config.json'),
      '{"city":"Karachi","method":"MWL","madhab":"shafi"}',
    );
    const saved = await report('', { configDir });
    expect([saved.location.city, saved.method.id, saved.madhab]).toEqual([
      'Karachi',
      'MWL',
      'shafi',
    ]);
    const env = { NAMAZ_METHOD: 'ISNA', NAMAZ_CITY: 'London' };
    const fromEnv = await report('', { configDir, env });
    expect([fromEnv.location.city, fromEnv.method.id]).toEqual(['London', 'ISNA']);
    const fromFlag = await report('--method Egyptian', { configDir, env });
    expect(fromFlag.method.id).toBe('Egyptian');
    // A saved method also applies to the original commands.
    expect((await report('hanafi', { configDir })).method.id).toBe('MWL');
  });
});
