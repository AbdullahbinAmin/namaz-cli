import type { Runtime } from '../types.js';
import { AppError } from '../utils/errors.js';
import { fetchJson, HttpError, type RequestOptions } from '../utils/http.js';
import { hasUnsafeControls, isRecord } from '../utils/text.js';

// Documented at https://quranenc.com/en/home/api and https://quranenc.com/openapi.json
const API = 'https://quranenc.com/api/v1';

export interface AyahContent {
  readonly arabicText: string;
  readonly translation: string;
  /** Null when the translation has no footnotes for this verse. */
  readonly footnotes: string | null;
}

/**
 * Fetches one verse. The three text fields are passed on exactly as received: a response is
 * either accepted whole or rejected, never repaired.
 */
export async function fetchAyah(
  runtime: Runtime,
  translationKey: string,
  surah: number,
  ayah: number,
  options: RequestOptions,
): Promise<AyahContent> {
  const url = new URL(`${API}/translation/aya/${translationKey}/${surah}/${ayah}`);
  const data = await fetchJson(runtime, url, options);
  const result = isRecord(data) ? data.result : null;
  if (!isRecord(result)) throw new HttpError('reason.malformed');
  const { arabic_text: arabicText, translation, footnotes } = result;
  if (
    String(result.sura) !== String(surah) ||
    String(result.aya) !== String(ayah) ||
    typeof arabicText !== 'string' ||
    arabicText.trim() === '' ||
    typeof translation !== 'string' ||
    translation.trim() === '' ||
    !(typeof footnotes === 'string' || footnotes === null)
  ) {
    throw new HttpError('reason.malformed');
  }
  if ([arabicText, translation, footnotes ?? ''].some(hasUnsafeControls)) {
    throw new AppError('network', 'error.unsafeText');
  }
  return { arabicText, translation, footnotes: footnotes === '' ? null : footnotes };
}

/** Fetches the version currently published for a translation. */
export async function fetchTranslationVersion(
  runtime: Runtime,
  translationKey: string,
  options: RequestOptions,
): Promise<string> {
  const url = new URL(`${API}/translations/updates`);
  url.searchParams.set('key', translationKey);
  const data = await fetchJson(runtime, url, options);
  if (!isRecord(data) || data.key !== translationKey) throw new HttpError('reason.malformed');
  const version = data.version;
  if (typeof version !== 'string' || !/^\d+(\.\d+){0,3}$/.test(version)) {
    throw new HttpError('reason.malformed');
  }
  return version;
}
