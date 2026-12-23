import type { MethodId } from './constants/methods.js';
import type { TranslatorId } from './constants/quran.js';
import type { Language } from './locales/index.js';

export type Madhab = 'hanafi' | 'shafi';
export type TimeFormat = '12h' | '24h';
export type HighLatitudeRule = 'angle' | 'middle' | 'seventh';

export const PRAYER_NAMES = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];

/** A date on the wall calendar, with no time or timezone attached. */
export interface CalendarDate {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface Settings {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  timezone: string;
  madhab: Madhab;
  method: MethodId;
  highLatitude: HighLatitudeRule;
  format: TimeFormat;
  language: Language;
  translator: TranslatorId;
}

export type SettingKey = keyof Settings;

export type LocationSource = 'coordinates' | 'city-table' | 'geocoder' | 'ip';

export interface Location {
  readonly city: string | null;
  /** ISO 3166-1 alpha-2 code, or null when only coordinates are known. */
  readonly countryCode: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone: string;
  readonly source: LocationSource;
}

export interface OutputStream {
  write(text: string): unknown;
  readonly isTTY?: boolean;
  readonly columns?: number;
}

/** Everything the application needs from the outside world, so tests can replace it. */
export interface Runtime {
  readonly argv: readonly string[];
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly platform: NodeJS.Platform;
  readonly homedir: string;
  readonly stdout: OutputStream;
  readonly stderr: OutputStream;
  readonly fetch: typeof fetch;
  readonly now: () => Date;
  readonly sleep: (milliseconds: number) => Promise<void>;
  readonly signal: AbortSignal;
}
