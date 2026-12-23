import type { Runtime } from '../types.js';
import { isTimezone } from '../utils/date.js';
import { fetchJson, HttpError, type RequestOptions } from '../utils/http.js';
import { isRecord, stripControls } from '../utils/text.js';

const ENDPOINT = 'https://get.geojs.io/v1/ip/geo.json';

export interface IpLocation {
  readonly city: string | null;
  readonly countryCode: string | null;
  readonly latitude: number;
  readonly longitude: number;
  readonly timezone: string;
}

/** Approximate location of the caller's public IP address, from GeoJS. */
export async function locateByIp(runtime: Runtime, options: RequestOptions): Promise<IpLocation> {
  const data = await fetchJson(runtime, new URL(ENDPOINT), options);
  if (!isRecord(data)) throw new HttpError('reason.malformed');
  const { city, country_code: country, timezone } = data;
  const latitude = Number.parseFloat(String(data.latitude));
  const longitude = Number.parseFloat(String(data.longitude));
  if (
    !(Math.abs(latitude) <= 90) ||
    !(Math.abs(longitude) <= 180) ||
    typeof timezone !== 'string' ||
    !isTimezone(timezone)
  ) {
    throw new HttpError('reason.malformed');
  }
  return {
    city: typeof city === 'string' && city !== '' ? stripControls(city) : null,
    countryCode: typeof country === 'string' && /^[A-Z]{2}$/.test(country) ? country : null,
    latitude,
    longitude,
    timezone,
  };
}
