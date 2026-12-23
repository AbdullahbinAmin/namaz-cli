import { CITIES } from '../constants/cities.js';
import { locateByIp } from '../providers/geoip.js';
import { searchPlaces } from '../providers/geocoder.js';
import type { Location, Runtime, Settings } from '../types.js';
import { findCountryCode } from '../utils/country.js';
import { AppError } from '../utils/errors.js';
import { HttpError, type RequestOptions } from '../utils/http.js';
import { normalizeName } from '../utils/text.js';

type LocationSettings = Partial<
  Pick<Settings, 'city' | 'country' | 'latitude' | 'longitude' | 'timezone'>
>;

/**
 * Picks the location from the highest-priority layer that names a place. Settings from lower
 * layers are dropped, so `--city London` is never combined with a saved country or timezone.
 */
export function mergeLocation(layers: readonly LocationSettings[]): LocationSettings {
  const names = (layer: LocationSettings) =>
    layer.city !== undefined || layer.latitude !== undefined || layer.longitude !== undefined;
  const index = layers.findIndex(names);
  const relevant = index === -1 ? layers : layers.slice(0, index + 1);
  const { city, latitude, longitude } = layers[index] ?? {};
  const country = relevant.find((layer) => layer.country !== undefined)?.country;
  const timezone = relevant.find((layer) => layer.timezone !== undefined)?.timezone;
  return {
    ...(city !== undefined && { city }),
    ...(country !== undefined && { country }),
    ...(latitude !== undefined && { latitude }),
    ...(longitude !== undefined && { longitude }),
    ...(timezone !== undefined && { timezone }),
  };
}

function findBundledCity(city: string, countryCode: string | null): Location | null {
  const wanted = normalizeName(city);
  const row = CITIES.find(
    ([name, code, , , , aliases = []]) =>
      (countryCode === null || code === countryCode) &&
      [name, ...aliases].some((candidate) => normalizeName(candidate) === wanted),
  );
  if (!row) return null;
  const [name, code, latitude, longitude, timezone] = row;
  return { city: name, countryCode: code, latitude, longitude, timezone, source: 'city-table' };
}

export interface ResolvedLocation {
  readonly location: Location;
  /** Set when other places share the name and no country was given. */
  readonly ambiguous: boolean;
}

export async function resolveLocation(
  runtime: Runtime,
  settings: LocationSettings,
  options: RequestOptions = {},
): Promise<ResolvedLocation> {
  const { city, country, latitude, longitude, timezone } = settings;
  const countryCode = country === undefined ? null : findCountryCode(country);
  if (country !== undefined && countryCode === null) {
    throw new AppError('usage', 'error.country', { value: country });
  }
  const withTimezone = (location: Location): Location =>
    timezone === undefined ? location : { ...location, timezone };

  if (latitude !== undefined || longitude !== undefined) {
    if (latitude === undefined || longitude === undefined) {
      throw new AppError('usage', 'error.coordinatePair');
    }
    let zone = timezone;
    if (zone === undefined) {
      const { default: lookup } = await import('@photostructure/tz-lookup');
      zone = lookup(latitude, longitude);
    }
    return {
      location: {
        city: city ?? null,
        countryCode,
        latitude,
        longitude,
        timezone: zone,
        source: 'coordinates',
      },
      ambiguous: false,
    };
  }

  if (city !== undefined) {
    const bundled = findBundledCity(city, countryCode);
    if (bundled) return { location: withTimezone(bundled), ambiguous: false };
    const places = await searchPlaces(runtime, city, countryCode, options).catch(
      (error: unknown) => {
        throw error instanceof HttpError ? error.toAppError('error.geocoder', { city }) : error;
      },
    );
    const [place] = places;
    if (!place) throw new AppError('notFound', 'error.cityNotFound', { city });
    const { region, ...rest } = place;
    const ambiguous =
      countryCode === null && places.some((other) => other.countryCode !== place.countryCode);
    // The region tells apart places that share a name within one country.
    const label =
      region !== null && normalizeName(region) !== normalizeName(place.city)
        ? `${place.city}, ${region}`
        : place.city;
    return {
      location: withTimezone({ ...rest, city: label, source: 'geocoder' }),
      ambiguous,
    };
  }

  if (country !== undefined) throw new AppError('usage', 'error.cityRequired');

  try {
    const location = await locateByIp(runtime, options);
    return { location: withTimezone({ ...location, source: 'ip' }), ambiguous: false };
  } catch (error) {
    throw error instanceof HttpError ? error.toAppError('error.ipLocation') : error;
  }
}
