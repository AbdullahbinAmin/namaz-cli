import {
  CalculationMethod,
  Coordinates,
  HighLatitudeRule as AdhanHighLatitudeRule,
  Madhab as AdhanMadhab,
  PrayerTimes,
} from 'adhan';
import { METHODS, type MethodId } from '../constants/methods.js';
import {
  PRAYER_NAMES,
  type CalendarDate,
  type HighLatitudeRule,
  type Madhab,
  type PrayerName,
} from '../types.js';
import { addDays, calendarDateIn, daysBetween, toHijri } from '../utils/date.js';

export interface CalculationInput {
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone: string;
  readonly madhab: Madhab;
  readonly method: MethodId;
  readonly highLatitude: HighLatitudeRule;
}

/** Times are null when the sun does not reach the required position on that date. */
export type DayTimes = Readonly<Record<PrayerName, Date | null>>;

export interface NextPrayer {
  readonly name: PrayerName;
  readonly time: Date;
}

const HIGH_LATITUDE_RULES = {
  angle: AdhanHighLatitudeRule.TwilightAngle,
  middle: AdhanHighLatitudeRule.MiddleOfTheNight,
  seventh: AdhanHighLatitudeRule.SeventhOfTheNight,
} as const;

const RAMADAN = 9;

function calculate(input: CalculationInput, solarDate: CalendarDate, date: CalendarDate) {
  const parameters = CalculationMethod[METHODS[input.method].adhan]();
  parameters.madhab = input.madhab === 'hanafi' ? AdhanMadhab.Hanafi : AdhanMadhab.Shafi;
  parameters.highLatitudeRule = HIGH_LATITUDE_RULES[input.highLatitude];
  // Umm al-Qura moves Isha from 90 to 120 minutes after Maghrib during Ramadan.
  if (input.method === 'UmmAlQura' && toHijri(date)?.month === RAMADAN) {
    parameters.adjustments.isha = 30;
  }
  // adhan reads the date with local getters; noon keeps it clear of DST gaps at midnight.
  const localNoon = new Date(solarDate.year, solarDate.month - 1, solarDate.day, 12);
  return new PrayerTimes(new Coordinates(input.latitude, input.longitude), localNoon, parameters);
}

/** Prayer times for a calendar date in the location's own timezone. */
export function calculateDay(input: CalculationInput, date: CalendarDate): DayTimes {
  let times = calculate(input, date, date);
  // Where the timezone is a day away from solar time (such as Samoa), adhan's day is off by one.
  const offset = daysBetween(calendarDateIn(times.dhuhr, input.timezone), date);
  if (offset !== 0) times = calculate(input, addDays(date, offset), date);

  const valid = (time: Date) => (Number.isNaN(time.getTime()) ? null : time);
  return {
    fajr: valid(times.fajr),
    sunrise: valid(times.sunrise),
    dhuhr: valid(times.dhuhr),
    asr: valid(times.asr),
    maghrib: valid(times.maghrib),
    isha: valid(times.isha),
  };
}

/**
 * The first prayer after `now`. Yesterday is included because Isha can fall after midnight in
 * summer at high latitudes, and tomorrow because Fajr follows Isha.
 */
export function findNextPrayer(input: CalculationInput, now: Date): NextPrayer | null {
  const today = calendarDateIn(now, input.timezone);
  const upcoming = [-1, 0, 1]
    .map((offset) => calculateDay(input, addDays(today, offset)))
    .flatMap((day) =>
      PRAYER_NAMES.flatMap((name) => {
        const time = day[name];
        return name === 'sunrise' || time === null || time <= now ? [] : [{ name, time }];
      }),
    )
    .sort((a, b) => a.time.getTime() - b.time.getTime());
  return upcoming[0] ?? null;
}
