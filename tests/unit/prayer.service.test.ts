import { describe, expect, it } from 'vitest';
import type { MethodId } from '../../src/constants/methods.js';
import { METHOD_IDS } from '../../src/constants/methods.js';
import {
  calculateDay,
  findNextPrayer,
  type CalculationInput,
} from '../../src/services/prayer.service.js';
import { PRAYER_NAMES, type Madhab } from '../../src/types.js';
import { calendarDateIn, formatIsoDate, formatTime, parseIsoDate } from '../../src/utils/date.js';

const PLACES = {
  Lahore: [31.5497, 74.3436, 'Asia/Karachi'],
  Karachi: [24.8607, 67.0011, 'Asia/Karachi'],
  London: [51.5085, -0.1257, 'Europe/London'],
  'New York': [40.7143, -74.006, 'America/New_York'],
  Makkah: [21.4266, 39.8256, 'Asia/Riyadh'],
  Istanbul: [41.0138, 28.9497, 'Europe/Istanbul'],
  Jakarta: [-6.2146, 106.8451, 'Asia/Jakarta'],
  Sydney: [-33.8679, 151.2073, 'Australia/Sydney'],
  Cairo: [30.06, 31.25, 'Africa/Cairo'],
  Oslo: [59.913, 10.746, 'Europe/Oslo'],
  Tromso: [69.649, 18.956, 'Europe/Oslo'],
  Apia: [-13.8333, -171.7667, 'Pacific/Apia'],
  Kiritimati: [1.8721, -157.4278, 'Pacific/Kiritimati'],
} as const;

type Place = keyof typeof PLACES;

function input(
  place: Place,
  method: MethodId,
  madhab: Madhab = 'shafi',
  overrides: Partial<CalculationInput> = {},
): CalculationInput {
  const [latitude, longitude, timezone] = PLACES[place];
  return { latitude, longitude, timezone, method, madhab, highLatitude: 'angle', ...overrides };
}

function day(calculation: CalculationInput, isoDate: string): string[] {
  const date = parseIsoDate(isoDate);
  if (!date) throw new Error('bad date');
  const times = calculateDay(calculation, date);
  return PRAYER_NAMES.map((name) => {
    const time = times[name];
    return time ? formatTime(time, calculation.timezone, '24h') : '--';
  });
}

function minutes(time: string): number {
  const [hour = NaN, minute = NaN] = time.split(':').map(Number);
  return hour * 60 + minute;
}

/** Difference on the clock face, so 23:59 and 00:01 are two minutes apart. */
function difference(a: string, b: string): number {
  const raw = Math.abs(minutes(a) - minutes(b));
  return Math.min(raw, 1440 - raw);
}

/**
 * Independent reference: api.aladhan.com, recorded on 2026-12-23. It is a separate
 * implementation, and the source that namaz-cli 1.0.0 displayed directly.
 * Columns: Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha.
 */
const REFERENCE: [Place, MethodId, Madhab, string, string][] = [
  ['Lahore', 'Karachi', 'hanafi', '2026-03-20', '04:46 06:07 12:10 16:30 18:14 19:35'],
  ['Lahore', 'Karachi', 'hanafi', '2026-06-21', '03:19 04:58 12:04 17:01 19:11 20:50'],
  ['Lahore', 'Karachi', 'hanafi', '2026-12-25', '05:33 07:00 12:03 15:28 17:06 18:32'],
  ['Lahore', 'ISNA', 'shafi', '2026-03-20', '05:00 06:07 12:10 15:36 18:14 19:21'],
  ['Lahore', 'ISNA', 'shafi', '2026-06-21', '03:38 04:58 12:04 15:44 19:11 20:31'],
  ['Lahore', 'ISNA', 'shafi', '2026-12-25', '05:47 07:00 12:03 14:47 17:06 18:18'],
  ['Karachi', 'Karachi', 'hanafi', '2026-03-20', '05:20 06:36 12:40 17:01 18:43 19:59'],
  ['Karachi', 'Karachi', 'hanafi', '2026-12-25', '05:53 07:14 12:32 16:14 17:50 19:11'],
  ['London', 'MWL', 'shafi', '2026-06-21', '02:31 04:43 13:02 17:25 21:22 23:27'],
  ['London', 'MWL', 'shafi', '2026-12-25', '06:01 08:05 12:01 13:39 15:56 17:53'],
  ['New York', 'ISNA', 'shafi', '2026-03-20', '05:44 06:59 13:03 16:28 19:08 20:24'],
  ['New York', 'ISNA', 'shafi', '2026-06-21', '03:45 05:25 12:58 16:58 20:31 22:11'],
  ['New York', 'ISNA', 'shafi', '2026-12-25', '05:56 07:18 11:56 14:16 16:34 17:56'],
  ['Makkah', 'UmmAlQura', 'shafi', '2026-03-20', '05:09 06:25 12:28 15:52 18:32 20:02'],
  ['Makkah', 'UmmAlQura', 'shafi', '2026-12-25', '05:34 06:56 12:21 15:25 17:46 19:16'],
  ['Istanbul', 'Turkey', 'shafi', '2026-06-21', '03:24 05:25 13:11 17:11 20:47 22:38'],
  ['Istanbul', 'Turkey', 'shafi', '2026-12-25', '06:48 08:20 13:09 15:27 17:48 19:15'],
  ['Jakarta', 'Singapore', 'shafi', '2026-03-20', '04:40 05:57 12:00 15:12 18:03 19:13'],
  ['Jakarta', 'Singapore', 'shafi', '2026-12-25', '04:13 05:38 11:53 15:20 18:07 19:23'],
  ['Sydney', 'MWL', 'shafi', '2026-06-21', '05:30 07:00 11:57 14:36 16:54 18:18'],
  ['Sydney', 'MWL', 'shafi', '2026-12-25', '03:58 05:43 12:55 16:40 20:07 21:45'],
  ['Cairo', 'Egyptian', 'shafi', '2026-06-21', '04:08 05:54 12:57 16:32 19:59 21:33'],
  ['Cairo', 'Egyptian', 'shafi', '2026-12-25', '05:16 06:49 11:55 14:43 17:01 18:25'],
  ['Oslo', 'MWL', 'shafi', '2026-06-21', '02:21 03:54 13:19 18:00 22:44 00:12'],
  ['Oslo', 'MWL', 'shafi', '2026-12-25', '06:34 09:20 12:17 13:09 15:15 17:52'],
];

describe('calculateDay', () => {
  it.each(REFERENCE)(
    'agrees with the reference for %s, %s, %s on %s',
    (place, method, madhab, date, expected) => {
      const actual = day(input(place, method, madhab), date);
      expected.split(' ').forEach((time, index) => {
        const label = `${PRAYER_NAMES[index] ?? ''}: ${actual[index] ?? ''} vs ${time}`;
        expect(difference(actual[index] ?? '', time), label).toBeLessThanOrEqual(2);
      });
    },
  );

  it.each(METHOD_IDS)('returns six ordered times with the %s method', (method) => {
    const times = day(input('Lahore', method), '2026-10-10').map(minutes);
    expect(times).toEqual(times.toSorted((a, b) => a - b));
    expect(new Set(times).size).toBe(6);
  });

  it('changes only Asr between Hanafi and Shafi', () => {
    const hanafi = day(input('Lahore', 'Karachi', 'hanafi'), '2026-12-25');
    const shafi = day(input('Lahore', 'Karachi', 'shafi'), '2026-12-25');
    expect(hanafi.toSpliced(3, 1)).toEqual(shafi.toSpliced(3, 1));
    expect(minutes(hanafi[3] ?? '')).toBeGreaterThan(minutes(shafi[3] ?? ''));
  });

  it('extends Isha to 120 minutes for Umm al-Qura during Ramadan', () => {
    const gap = (date: string) => {
      const times = day(input('Makkah', 'UmmAlQura'), date).map(minutes);
      return (times[5] ?? 0) - (times[4] ?? 0);
    };
    expect(gap('2026-03-01')).toBe(120);
    expect(gap('2026-04-10')).toBe(90);
  });

  it.each([
    ['London', 'MWL', '2026-03-28', '2026-03-29', 60],
    ['London', 'MWL', '2026-10-24', '2026-10-25', -60],
    ['New York', 'ISNA', '2026-03-07', '2026-03-08', 60],
    ['Sydney', 'MWL', '2026-10-03', '2026-10-04', 60],
  ] as const)('follows the clock change in %s (%s, %s to %s)', (place, method, a, b, shift) => {
    const dhuhr = (date: string) => minutes(day(input(place, method), date)[2] ?? '');
    expect(Math.abs(dhuhr(b) - dhuhr(a) - shift)).toBeLessThanOrEqual(1);
  });

  it('handles leap days', () => {
    expect(day(input('Lahore', 'Karachi'), '2028-02-29')).not.toContain('--');
  });

  it('reports times as unavailable when the sun does not rise or set', () => {
    const summer = day(input('Tromso', 'MWL'), '2026-06-21');
    expect([summer[0], summer[1], summer[4], summer[5]]).toEqual(['--', '--', '--', '--']);
    expect(summer[2]).toBe('12:47');
    const winter = day(input('Tromso', 'MWL'), '2026-12-25');
    expect([winter[1], winter[4]]).toEqual(['--', '--']);
  });

  it('applies the chosen high-latitude rule', () => {
    const fajr = (highLatitude: 'angle' | 'middle' | 'seventh') =>
      day(input('Oslo', 'MWL', 'shafi', { highLatitude }), '2026-06-21')[0];
    expect(new Set([fajr('angle'), fajr('middle'), fajr('seventh')]).size).toBe(3);
  });

  it.each(['Apia', 'Kiritimati', 'Lahore', 'New York'] as const)(
    'keeps %s on the requested calendar date',
    (place) => {
      const calculation = input(place, 'MWL');
      const times = calculateDay(calculation, { year: 2026, month: 5, day: 10 });
      for (const name of PRAYER_NAMES) {
        const time = times[name];
        expect(time && formatIsoDate(calendarDateIn(time, calculation.timezone))).toBe(
          '2026-05-10',
        );
      }
    },
  );
});

describe('findNextPrayer', () => {
  const lahore = input('Lahore', 'Karachi', 'hanafi');
  const next = (calculation: CalculationInput, now: string) => {
    const result = findNextPrayer(calculation, new Date(now));
    return (
      result && [
        result.name,
        formatIsoDate(calendarDateIn(result.time, calculation.timezone)),
        formatTime(result.time, calculation.timezone, '24h'),
      ]
    );
  };

  it('finds the next prayer during the day and skips sunrise', () => {
    expect(next(lahore, '2026-12-25T01:00:00Z')?.[0]).toBe('dhuhr');
    expect(next(lahore, '2026-12-25T08:00:00Z')?.[0]).toBe('asr');
  });

  it("moves to tomorrow's Fajr after Isha", () => {
    expect(next(lahore, '2026-12-25T17:00:00Z')).toEqual(['fajr', '2026-12-26', '05:33']);
  });

  it("uses the same day's Fajr after midnight", () => {
    expect(next(lahore, '2026-12-25T20:00:00Z')).toEqual(['fajr', '2026-12-26', '05:33']);
  });

  it('crosses a year boundary', () => {
    expect(next(lahore, '2026-12-31T17:00:00Z')?.slice(0, 2)).toEqual(['fajr', '2027-01-01']);
  });

  it('moves on at the exact moment a prayer begins', () => {
    const dhuhr = calculateDay(lahore, { year: 2026, month: 12, day: 25 }).dhuhr;
    expect(next(lahore, dhuhr?.toISOString() ?? '')?.[0]).toBe('asr');
  });

  it("still reports yesterday's Isha when it falls after midnight", () => {
    // 00:05 in Oslo on 22 June; Isha of 21 June is at 00:12.
    expect(next(input('Oslo', 'MWL'), '2026-06-21T22:05:00Z')).toEqual([
      'isha',
      '2026-06-22',
      '00:12',
    ]);
  });

  it('skips unavailable prayers near the poles', () => {
    expect(next(input('Tromso', 'MWL'), '2026-06-21T18:30:00Z')?.[0]).toBe('dhuhr');
  });
});
