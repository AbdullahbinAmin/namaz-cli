import { DEFAULT_METHOD, METHOD_IDS } from '../constants/methods.js';
import { DEFAULT_TRANSLATOR, TRANSLATOR_IDS, TRANSLATORS } from '../constants/quran.js';
import { DEFAULT_LANGUAGE, LANGUAGES } from '../locales/index.js';
import type { SettingKey, Settings } from '../types.js';
import { isTimezone } from '../utils/date.js';
import { AppError } from '../utils/errors.js';
import { normalizeName, stripControls } from '../utils/text.js';

export const DEFAULTS = {
  madhab: 'hanafi',
  method: DEFAULT_METHOD,
  highLatitude: 'angle',
  format: '12h',
  language: DEFAULT_LANGUAGE,
  translator: DEFAULT_TRANSLATOR,
} as const satisfies Partial<Settings>;

interface SettingDefinition<Value> {
  /** Name used on the command line and in messages. */
  readonly name: string;
  readonly env: string;
  readonly parse: (raw: string, name: string) => Value;
}

function choice<Value extends string>(
  choices: readonly Value[],
  aliases: Readonly<Record<string, Value>> = {},
): (raw: string, name: string) => Value {
  const fold = (text: string) => normalizeName(text).replaceAll(' ', '');
  const lookup = new Map<string, Value>([
    ...Object.entries(aliases).map(([alias, value]) => [fold(alias), value] as const),
    ...choices.map((value) => [fold(value), value] as const),
  ]);
  return (raw, name) => {
    const value = lookup.get(fold(raw));
    if (value === undefined) {
      throw new AppError('usage', 'error.choice', {
        key: name,
        value: raw,
        choices: choices.join(', '),
      });
    }
    return value;
  };
}

function text(raw: string, name: string): string {
  const value = stripControls(raw).trim();
  if (value === '') throw new AppError('usage', 'error.empty', { key: name });
  return value;
}

function coordinate(limit: number, key: 'error.latitude' | 'error.longitude') {
  return (raw: string): number => {
    const value = /^[+-]?(\d+\.?\d*|\.\d+)$/.test(raw.trim()) ? Number(raw) : NaN;
    if (!(Math.abs(value) <= limit)) throw new AppError('usage', key, { value: raw });
    return value;
  };
}

function timezone(raw: string): string {
  const value = raw.trim();
  if (!isTimezone(value)) throw new AppError('usage', 'error.timezone', { value: raw });
  return value;
}

export const SETTINGS: {
  readonly [Key in SettingKey]: SettingDefinition<Settings[Key]>;
} = {
  city: { name: 'city', env: 'NAMAZ_CITY', parse: text },
  country: { name: 'country', env: 'NAMAZ_COUNTRY', parse: text },
  latitude: { name: 'latitude', env: 'NAMAZ_LATITUDE', parse: coordinate(90, 'error.latitude') },
  longitude: {
    name: 'longitude',
    env: 'NAMAZ_LONGITUDE',
    parse: coordinate(180, 'error.longitude'),
  },
  timezone: { name: 'timezone', env: 'NAMAZ_TIMEZONE', parse: timezone },
  madhab: { name: 'madhab', env: 'NAMAZ_MADHAB', parse: choice(['hanafi', 'shafi']) },
  method: {
    name: 'method',
    env: 'NAMAZ_METHOD',
    parse: choice(METHOD_IDS, {
      MuslimWorldLeague: 'MWL',
      NorthAmerica: 'ISNA',
      Makkah: 'UmmAlQura',
      Egypt: 'Egyptian',
      Diyanet: 'Turkey',
      MoonsightingCommittee: 'Moonsighting',
    }),
  },
  highLatitude: {
    name: 'high-latitude',
    env: 'NAMAZ_HIGH_LATITUDE',
    parse: choice(['angle', 'middle', 'seventh']),
  },
  format: { name: 'format', env: 'NAMAZ_FORMAT', parse: choice(['12h', '24h']) },
  language: { name: 'language', env: 'NAMAZ_LANG', parse: choice(LANGUAGES) },
  translator: {
    name: 'translator',
    env: 'NAMAZ_TRANSLATOR',
    parse: choice(TRANSLATOR_IDS, {
      [TRANSLATORS.junagarhi.key]: 'junagarhi',
      [TRANSLATORS.luqman.key]: 'luqman',
    }),
  },
};

export const SETTING_KEYS = Object.keys(SETTINGS) as SettingKey[];

/** Finds a setting by the name a user types, such as "high-latitude". */
export function findSetting(name: string): SettingKey {
  const key = SETTING_KEYS.find((candidate) => SETTINGS[candidate].name === name.toLowerCase());
  if (!key) {
    throw new AppError('usage', 'error.configKey', {
      key: name,
      choices: SETTING_KEYS.map((candidate) => SETTINGS[candidate].name).join(', '),
    });
  }
  return key;
}

export function parseSetting<Key extends SettingKey>(key: Key, raw: string): Settings[Key] {
  const definition: SettingDefinition<Settings[Key]> = SETTINGS[key];
  return definition.parse(raw, definition.name);
}

/** Parses every setting present in `source`, leaving out the ones that are absent. */
export function parseSettings(
  source: Readonly<Partial<Record<SettingKey, string | undefined>>>,
  onInvalid?: (key: SettingKey) => void,
): Partial<Settings> {
  const entries = SETTING_KEYS.flatMap((key) => {
    const raw = source[key];
    if (raw === undefined) return [];
    try {
      return [[key, parseSetting(key, raw)] as const];
    } catch (error) {
      if (!onInvalid) throw error;
      onInvalid(key);
      return [];
    }
  });
  return Object.fromEntries(entries);
}

/** Empty environment variables count as unset. */
export function readEnvironment(
  env: Readonly<Record<string, string | undefined>>,
): Partial<Record<SettingKey, string>> {
  return Object.fromEntries(
    SETTING_KEYS.flatMap((key) => {
      const value = env[SETTINGS[key].env];
      return value === undefined || value === '' ? [] : [[key, value] as const];
    }),
  );
}
