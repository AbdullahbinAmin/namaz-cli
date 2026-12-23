import type { Context } from '../context.js';
import type { MethodId } from '../constants/methods.js';
import { mergeLocation, resolveLocation } from '../services/location.service.js';
import { calculateDay, findNextPrayer } from '../services/prayer.service.js';
import type { CalendarDate, Location, Madhab } from '../types.js';
import {
  renderDay,
  renderNext,
  toPrayerJson,
  type PrayerReport,
  type ViewOptions,
} from '../ui/prayer.view.js';
import { countryName } from '../utils/country.js';
import { addDays, calendarDateIn, parseIsoDate } from '../utils/date.js';
import { AppError } from '../utils/errors.js';

export type PrayerCommand = 'prayer' | 'today' | 'tomorrow' | 'next' | 'hanafi' | 'shafi';

/**
 * The original 1.0.0 commands. Each fixes the madhab and keeps the calculation method it has
 * always used, unless the user has chosen a method.
 */
const PRESETS: Partial<Record<PrayerCommand, { madhab: Madhab; method: MethodId }>> = {
  hanafi: { madhab: 'hanafi', method: 'Karachi' },
  shafi: { madhab: 'shafi', method: 'ISNA' },
};

function requestedDate(command: PrayerCommand, raw: string | undefined): CalendarDate | null {
  if (raw === undefined) return null;
  if (command === 'today' || command === 'tomorrow' || command === 'next') {
    throw new AppError('usage', 'error.dateConflict', { command });
  }
  const date = parseIsoDate(raw);
  if (!date) throw new AppError('usage', 'error.date', { value: raw });
  return date;
}

async function locate(context: Context): Promise<Location> {
  const { location, ambiguous } = await resolveLocation(
    context.runtime,
    mergeLocation(context.layers),
    { debug: context.debug },
  );
  if (ambiguous && location.city !== null && location.countryCode !== null) {
    const place = `${location.city}, ${countryName(location.countryCode, context.translator.locale)}`;
    const city = context.settings.city ?? location.city;
    context.warn(context.translator.t('note.ambiguousCity', { city, place }));
  }
  context.debug(`location source: ${location.source}, timezone: ${location.timezone}`);
  return location;
}

export async function runPrayer(context: Context, command: PrayerCommand): Promise<void> {
  const { settings, layers, options, runtime } = context;
  const preset = PRESETS[command];
  const madhabFlag = layers[0]?.madhab;
  if (preset && madhabFlag !== undefined && madhabFlag !== preset.madhab) {
    throw new AppError('usage', 'error.madhabConflict', { command, madhab: madhabFlag });
  }
  const explicitDate = requestedDate(command, options.date);

  const location = await locate(context);
  const calculation = {
    latitude: location.latitude,
    longitude: location.longitude,
    timezone: location.timezone,
    madhab: preset?.madhab ?? settings.madhab,
    method: layers.find((layer) => layer.method)?.method ?? preset?.method ?? settings.method,
    highLatitude: settings.highLatitude,
  };
  const now = runtime.now();
  const today = calendarDateIn(now, location.timezone);
  const date = explicitDate ?? (command === 'tomorrow' ? addDays(today, 1) : today);
  const isToday = date.year === today.year && date.month === today.month && date.day === today.day;

  const report: PrayerReport = {
    ...calculation,
    location,
    now,
    date,
    times: calculateDay(calculation, date),
    next: isToday ? findNextPrayer(calculation, now) : null,
  };
  if (command === 'next' && !report.next) throw new AppError('notFound', 'error.noPrayerTimes');

  if (options.json) {
    context.printJson(toPrayerJson(report));
    return;
  }
  const view: ViewOptions = {
    translator: context.translator,
    theme: context.theme,
    rtl: context.translator.rtl,
    columns: runtime.stdout.isTTY ? (runtime.stdout.columns ?? 80) : null,
    format: settings.format,
  };
  context.print(
    command === 'next' && report.next
      ? renderNext(report, report.next, view)
      : renderDay(report, view),
  );
}
