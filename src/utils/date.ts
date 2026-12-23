import type { CalendarDate, TimeFormat } from '../types.js';

const DAY_MS = 86_400_000;

export function toUtcDate({ year, month, day }: CalendarDate): Date {
  return new Date(Date.UTC(year, month - 1, day));
}

function fromUtcDate(date: Date): CalendarDate {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
  return fromUtcDate(new Date(toUtcDate(date).getTime() + days * DAY_MS));
}

export function daysBetween(from: CalendarDate, to: CalendarDate): number {
  return Math.round((toUtcDate(to).getTime() - toUtcDate(from).getTime()) / DAY_MS);
}

export function formatIsoDate(date: CalendarDate): string {
  return toUtcDate(date).toISOString().slice(0, 10);
}

/** Parses YYYY-MM-DD, rejecting impossible dates such as 2026-02-30. */
export function parseIsoDate(value: string): CalendarDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;
  const date = { year: Number(match[1]), month: Number(match[2]), day: Number(match[3]) };
  if (date.year < 1900 || date.year > 2100) return null;
  return formatIsoDate(date) === value ? date : null;
}

export function isTimezone(value: string): boolean {
  // Offsets such as "+05:00" are accepted by Intl but are not IANA zones and ignore DST.
  if (!/^[A-Za-z]/.test(value)) return false;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

/** Creating a formatter is far slower than using one, so each timezone's is kept. */
const zonedFormatters = new Map<string, Intl.DateTimeFormat>();

function zonedFormatter(timezone: string): Intl.DateTimeFormat {
  const cached = zonedFormatters.get(timezone);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    calendar: 'gregory',
    numberingSystem: 'latn',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  zonedFormatters.set(timezone, formatter);
  return formatter;
}

function zonedParts(instant: Date, timezone: string): Record<string, string> {
  const parts = zonedFormatter(timezone).formatToParts(instant);
  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
}

/** The calendar date at an instant, as seen on a wall calendar in the timezone. */
export function calendarDateIn(instant: Date, timezone: string): CalendarDate {
  const parts = zonedParts(instant, timezone);
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

export function formatTime(instant: Date, timezone: string, format: TimeFormat): string {
  const { hour = '00', minute = '00' } = zonedParts(instant, timezone);
  if (format === '24h') return `${hour}:${minute}`;
  const hours = Number(hour);
  return `${String(hours % 12 || 12).padStart(2, '0')}:${minute} ${hours >= 12 ? 'PM' : 'AM'}`;
}

export function formatLongDate(date: CalendarDate, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(
    toUtcDate(date),
  );
}

export interface HijriDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

const HIJRI_CALENDAR = 'islamic-umalqura';

/** Calculated Umm al-Qura date, or null outside the calendar's published range. */
export function toHijri(date: CalendarDate): HijriDate | null {
  if (date.year < 1900 || date.year > 2076) return null;
  const formatter = new Intl.DateTimeFormat('en-US', {
    calendar: HIJRI_CALENDAR,
    numberingSystem: 'latn',
    timeZone: 'UTC',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });
  if (formatter.resolvedOptions().calendar !== HIJRI_CALENDAR) return null;
  const parts = Object.fromEntries(
    formatter.formatToParts(toUtcDate(date)).map(({ type, value }) => [type, value]),
  );
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

export function formatHijri(date: CalendarDate, locale: string): string | null {
  const hijri = toHijri(date);
  if (!hijri) return null;
  const month = new Intl.DateTimeFormat(locale, {
    calendar: HIJRI_CALENDAR,
    timeZone: 'UTC',
    month: 'long',
  }).format(toUtcDate(date));
  return `${hijri.day} ${month} ${hijri.year}`;
}
