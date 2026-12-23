import type { Runtime } from '../types.js';
import { isTimezone } from '../utils/date.js';
import { fetchJson, HttpError, type RequestOptions } from '../utils/http.js';
import { isRecord, normalizeName, stripControls } from '../utils/text.js';

const ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search';

export interface Place {
  readonly city: string;
  readonly region: string | null;
  readonly countryCode: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone: string;
}

function parsePlace(value: unknown): Place | null {
  if (!isRecord(value)) return null;
  const { name, admin1, country_code: country, latitude, longitude, timezone } = value;
  // Keep populated places only: the index also holds airports, mountains and regions.
  if (!String(value.feature_code).startsWith('PPL')) return null;
  if (
    typeof name !== 'string' ||
    typeof country !== 'string' ||
    typeof latitude !== 'number' ||
    typeof longitude !== 'number' ||
    typeof timezone !== 'string' ||
    !isTimezone(timezone)
  ) {
    return null;
  }
  const region = typeof admin1 === 'string' ? stripControls(admin1) : null;
  return {
    city: stripControls(name),
    region,
    countryCode: country,
    latitude,
    longitude,
    timezone,
  };
}

/** Looks up a city in Open-Meteo's geocoder (GeoNames data). Best match first. */
export async function searchPlaces(
  runtime: Runtime,
  city: string,
  countryCode: string | null,
  options: RequestOptions,
): Promise<readonly Place[]> {
  const latin = /^[\p{Script=Latin}\p{Script=Common}\p{M}]+$/u.test(city);
  // The index is searched per language, so other scripts need a matching one.
  for (const language of latin ? ['en'] : ['ur', 'ar']) {
    const url = new URL(ENDPOINT);
    url.searchParams.set('name', city);
    url.searchParams.set('count', '10');
    url.searchParams.set('language', language);
    if (countryCode !== null) url.searchParams.set('countryCode', countryCode);
    const data = await fetchJson(runtime, url, options);
    if (!isRecord(data)) throw new HttpError('reason.malformed');
    // "results" is omitted when nothing matches.
    const results = data.results ?? [];
    if (!Array.isArray(results)) throw new HttpError('reason.malformed');
    const places = results.map(parsePlace).filter((place) => place !== null);
    const exact = places.filter((place) => normalizeName(place.city) === normalizeName(city));
    if (exact.length > 0) return exact;
    // Fuzzy matches are only trustworthy in the default index, and are shown by name.
    if (latin) return places;
  }
  return [];
}
