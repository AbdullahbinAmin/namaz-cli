import { describe, expect, it } from 'vitest';
import { CITIES } from '../../src/constants/cities.js';
import { VERSE_COUNTS } from '../../src/constants/quran.js';
import { en } from '../../src/locales/en.js';
import { createTranslator } from '../../src/locales/index.js';
import { ur } from '../../src/locales/ur.js';
import { createTheme, shouldUseColor } from '../../src/ui/theme.js';
import { countryName, findCountryCode } from '../../src/utils/country.js';
import {
  addDays,
  formatHijri,
  formatIsoDate,
  formatTime,
  isTimezone,
  parseIsoDate,
  toHijri,
} from '../../src/utils/date.js';
import { hasUnsafeControls, normalizeName, stripControls } from '../../src/utils/text.js';

describe('dates', () => {
  it('accepts real dates and rejects impossible ones', () => {
    expect(parseIsoDate('2028-02-29')).toEqual({ year: 2028, month: 2, day: 29 });
    for (const value of ['2026-02-29', '2026-13-01', '2026-00-10', '26-1-1', '1899-12-31', 'x']) {
      expect(parseIsoDate(value), value).toBeNull();
    }
  });

  it('adds days across months and years', () => {
    expect(formatIsoDate(addDays({ year: 2026, month: 12, day: 31 }, 1))).toBe('2027-01-01');
    expect(formatIsoDate(addDays({ year: 2028, month: 3, day: 1 }, -1))).toBe('2028-02-29');
  });

  it.each([
    ['2026-12-25T00:05:00Z', '12:05 AM', '00:05'],
    ['2026-12-25T12:00:00Z', '12:00 PM', '12:00'],
    ['2026-12-25T23:59:00Z', '11:59 PM', '23:59'],
  ])('formats %s', (instant, twelve, twentyFour) => {
    expect(formatTime(new Date(instant), 'UTC', '12h')).toBe(twelve);
    expect(formatTime(new Date(instant), 'UTC', '24h')).toBe(twentyFour);
  });

  it('only accepts IANA timezones', () => {
    expect(isTimezone('Asia/Karachi')).toBe(true);
    expect(isTimezone('+05:00')).toBe(false);
    expect(isTimezone('Mars/Base')).toBe(false);
  });

  it('converts to the Umm al-Qura calendar', () => {
    // 1 Ramadan 1446 was announced and published as 1 March 2025.
    expect(toHijri({ year: 2025, month: 3, day: 1 })).toEqual({ year: 1446, month: 9, day: 1 });
    expect(formatHijri({ year: 2025, month: 3, day: 1 }, 'en-GB')).toBe('1 Ramadan 1446');
    expect(formatHijri({ year: 2090, month: 1, day: 1 }, 'en-GB')).toBeNull();
  });
});

describe('text', () => {
  it('detects terminal control characters without flagging normal text', () => {
    expect(hasUnsafeControls('line one\nline two\r\n\ttab \u200c\u200d')).toBe(false);
    for (const value of ['\u001b[31m', 'a\rb', '\u0007', '\u009b2J', '\u007f', '\u0000']) {
      expect(hasUnsafeControls(value), JSON.stringify(value)).toBe(true);
    }
    expect(stripControls('La\u001bhore')).toBe('Lahore');
  });

  it('normalizes names for comparison', () => {
    expect(normalizeName('  ZÜRICH ')).toBe('zurich');
    expect(normalizeName('İstanbul')).toBe('istanbul');
    expect(normalizeName('Washington, D.C.')).toBe('washington d c');
  });
});

describe('countries', () => {
  it.each([
    ['Pakistan', 'PK'],
    ['UK', 'GB'],
    ['uk', 'GB'],
    ['United Kingdom', 'GB'],
    ['Turkey', 'TR'],
    ['Türkiye', 'TR'],
    ['Saudi Arabia', 'SA'],
    ['USA', 'US'],
    ['پاکستان', 'PK'],
    ['pk', 'PK'],
    ['Atlantis', null],
    ['zz', null],
  ])('resolves %s', (name, code) => {
    expect(findCountryCode(name)).toBe(code);
  });

  it('names countries in the interface language', () => {
    expect(countryName('PK', 'en')).toBe('Pakistan');
    expect(countryName('PK', 'ur')).toBe('پاکستان');
  });
});

describe('constants', () => {
  it('has 114 surahs and 6236 verses', () => {
    expect(VERSE_COUNTS).toHaveLength(114);
    expect(VERSE_COUNTS.reduce((sum, count) => sum + count)).toBe(6236);
  });

  it('has valid coordinates, countries and timezones for every bundled city', () => {
    for (const [name, code, latitude, longitude, timezone] of CITIES) {
      expect(findCountryCode(code), name).toBe(code);
      expect(Math.abs(latitude), name).toBeLessThanOrEqual(90);
      expect(Math.abs(longitude), name).toBeLessThanOrEqual(180);
      expect(isTimezone(timezone), name).toBe(true);
    }
  });
});

describe('locales', () => {
  it('uses the same placeholders in every language', () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [key, message] of Object.entries(en)) {
      expect(placeholders(ur[key as keyof typeof en]), key).toEqual(placeholders(message));
    }
  });

  it('leaves unknown placeholders visible', () => {
    expect(createTranslator('en').t('error.country')).toContain('{value}');
  });
});

describe('color', () => {
  const tty = { isTTY: true, write: () => true };
  const pipe = { write: () => true };

  it.each([
    ['a terminal', {}, tty, false, true],
    ['a pipe', {}, pipe, false, false],
    ['--no-color', {}, tty, true, false],
    ['NO_COLOR', { NO_COLOR: '1' }, tty, false, false],
    ['NO_COLOR over FORCE_COLOR', { NO_COLOR: '1', FORCE_COLOR: '1' }, tty, false, false],
    ['FORCE_COLOR on a pipe', { FORCE_COLOR: '1' }, pipe, false, true],
    ['FORCE_COLOR=0', { FORCE_COLOR: '0' }, tty, false, false],
    ['a dumb terminal', { TERM: 'dumb' }, tty, false, false],
  ])('handles %s', (_name, env, stream, flag, expected) => {
    expect(shouldUseColor(env, stream, flag)).toBe(expected);
  });

  it('adds escape codes only when enabled', () => {
    expect(createTheme(true).red('x')).toBe('\u001b[31mx\u001b[39m');
    expect(createTheme(false).red('x')).toBe('x');
  });
});
