import { METHODS, type MethodId } from '../constants/methods.js';
import type { Translator } from '../locales/index.js';
import type { NextPrayer, DayTimes } from '../services/prayer.service.js';
import {
  PRAYER_NAMES,
  type CalendarDate,
  type HighLatitudeRule,
  type Location,
  type Madhab,
  type TimeFormat,
} from '../types.js';
import { countryName } from '../utils/country.js';
import {
  calendarDateIn,
  daysBetween,
  formatHijri,
  formatIsoDate,
  formatLongDate,
  formatTime,
  toHijri,
} from '../utils/date.js';
import { renderDivider, renderHeader, renderRows, type LayoutOptions, type Row } from './layout.js';

export interface PrayerReport {
  readonly location: Location;
  readonly madhab: Madhab;
  readonly method: MethodId;
  readonly highLatitude: HighLatitudeRule;
  readonly now: Date;
  readonly date: CalendarDate;
  readonly times: DayTimes;
  /** Null when another date is shown, or when no upcoming time can be calculated. */
  readonly next: NextPrayer | null;
}

export interface ViewOptions extends LayoutOptions {
  readonly translator: Translator;
  readonly format: TimeFormat;
}

function secondsUntil(next: NextPrayer, now: Date): number {
  return Math.ceil((next.time.getTime() - now.getTime()) / 1000);
}

function formatRemaining(seconds: number, { t }: Translator): string {
  const total = Math.ceil(seconds / 60);
  const hours = Math.floor(total / 60);
  const minutes = String(total % 60).padStart(2, '0');
  return hours === 0
    ? t('value.durationShort', { minutes: total })
    : t('value.duration', { hours, minutes });
}

function describeLocation(location: Location, translator: Translator): string {
  const country =
    location.countryCode === null ? null : countryName(location.countryCode, translator.locale);
  const names = [location.city, country].filter((name) => name !== null);
  const coordinates = `${location.latitude}, ${location.longitude}`;
  const place = names.length > 0 ? [...new Set(names)].join(', ') : coordinates;
  return location.source === 'ip' ? translator.t('value.ipLocation', { place }) : place;
}

function contextRows(report: PrayerReport, { translator }: ViewOptions): Row[] {
  const { t } = translator;
  return [
    { label: t('label.timezone'), value: report.location.timezone },
    { label: t('label.madhab'), value: t(`madhab.${report.madhab}`) },
    { label: t('label.method'), value: METHODS[report.method].name },
  ];
}

function nextRows(report: PrayerReport, next: NextPrayer, options: ViewOptions): Row[] {
  const { translator, format } = options;
  const { t } = translator;
  const { timezone } = report.location;
  const time = formatTime(next.time, timezone, format);
  const isTomorrow =
    daysBetween(calendarDateIn(report.now, timezone), calendarDateIn(next.time, timezone)) > 0;
  return [
    { label: t('label.next'), value: t(`prayer.${next.name}`), highlight: true },
    { label: t('label.time'), value: isTomorrow ? `${time} (${t('value.tomorrow')})` : time },
    {
      label: t('label.remaining'),
      value: formatRemaining(secondsUntil(next, report.now), translator),
    },
  ];
}

export function renderDay(report: PrayerReport, options: ViewOptions): string {
  const { translator, theme, format } = options;
  const { t, locale } = translator;
  const { location, date, times, next } = report;
  const hijri = formatHijri(date, locale);

  const summary: Row[] = [
    { label: t('label.location'), value: describeLocation(location, translator) },
    { label: t('label.date'), value: formatLongDate(date, locale) },
    ...(hijri === null ? [] : [{ label: t('label.hijri'), value: hijri }]),
    ...contextRows(report, options),
  ];
  const prayers = PRAYER_NAMES.map((name): Row => {
    const time = times[name];
    const isNext = next?.name === name && next.time.getTime() === time?.getTime();
    const value =
      time === null ? t('value.unavailable') : formatTime(time, location.timezone, format);
    return {
      label: t(`prayer.${name}`),
      value: isNext ? `${value}  (${t('value.next')})` : value,
      highlight: isNext,
    };
  });

  const divider = renderDivider(options);
  const lines = [
    '',
    ...renderHeader('NAMAZ CLI', t('app.tagline'), options),
    '',
    ...renderRows(summary, options),
    divider,
    ...renderRows(prayers, options),
    divider,
    ...(next ? [...renderRows(nextRows(report, next, options), options), ''] : []),
    ...(PRAYER_NAMES.some((name) => times[name] === null)
      ? [theme.amber(t('note.unavailable'))]
      : []),
    theme.muted(t('note.disclaimer')),
  ];
  return `${lines.join('\n')}\n`;
}

export function renderNext(report: PrayerReport, next: NextPrayer, options: ViewOptions): string {
  const { translator } = options;
  const rows: Row[] = [
    ...nextRows(report, next, options),
    {
      label: translator.t('label.location'),
      value: describeLocation(report.location, translator),
    },
    ...contextRows(report, options),
  ];
  return `${renderRows(rows, options).join('\n')}\n`;
}

/** Machine-readable output. Field names and value formats do not depend on language or format. */
export function toPrayerJson(report: PrayerReport) {
  const { location, date, times, next, now } = report;
  const entry = (time: Date) => ({
    time: formatTime(time, location.timezone, '24h'),
    iso: time.toISOString(),
  });
  return {
    schemaVersion: 1,
    date: { gregorian: formatIsoDate(date), hijri: toHijri(date) },
    location: {
      city: location.city,
      country: location.countryCode === null ? null : countryName(location.countryCode, 'en'),
      countryCode: location.countryCode,
      latitude: location.latitude,
      longitude: location.longitude,
      source: location.source,
    },
    timezone: location.timezone,
    madhab: report.madhab,
    method: { id: report.method, name: METHODS[report.method].name },
    highLatitudeRule: report.highLatitude,
    times: Object.fromEntries(
      PRAYER_NAMES.map((name) => {
        const time = times[name];
        return [name, time === null ? null : entry(time)];
      }),
    ),
    next: next && {
      prayer: next.name,
      date: formatIsoDate(calendarDateIn(next.time, location.timezone)),
      ...entry(next.time),
      remainingSeconds: secondsUntil(next, now),
    },
  };
}
