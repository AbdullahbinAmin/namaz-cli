import { TRANSLATORS, VERSE_COUNTS, type TranslatorId } from '../constants/quran.js';
import { fetchAyah, fetchTranslationVersion, type AyahContent } from '../providers/quranenc.js';
import type { Runtime } from '../types.js';
import { AppError } from '../utils/errors.js';
import { HttpError, type RequestOptions } from '../utils/http.js';

export interface VerseReference {
  readonly surah: number;
  readonly ayah: number;
}

/** Accepts "2:255" as one argument, or "2" and "255" as two. */
export function parseVerseReference(args: readonly string[]): VerseReference {
  if (args.length === 0) throw new AppError('usage', 'error.quranMissing');
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(args.length === 2 ? args.join(':') : (args[0] ?? ''));
  if (!match || args.length > 2) {
    throw new AppError('usage', 'error.quranReference', { value: args.join(' ') });
  }
  const surah = Number(match[1]);
  const ayah = Number(match[2]);
  const count = VERSE_COUNTS[surah - 1];
  if (count === undefined) throw new AppError('usage', 'error.surah', { surah });
  if (ayah < 1 || ayah > count) {
    throw new AppError('usage', 'error.ayah', { surah, ayah, count });
  }
  return { surah, ayah };
}

export interface Verse extends VerseReference, AyahContent {
  readonly translator: TranslatorId;
  /** Null when QuranEnc did not confirm the current version. */
  readonly version: string | null;
  readonly attribution: string;
}

/** The source line QuranEnc asks for under every verse. It is never translated. */
export function formatAttribution(name: string, version: string | null): string {
  const versionText = version === null ? 'version not verified' : `version ${version}`;
  return `${name}, ${versionText}. Text taken from QuranEnc.com`;
}

export async function lookUpVerse(
  runtime: Runtime,
  translator: TranslatorId,
  { surah, ayah }: VerseReference,
  options: RequestOptions = {},
): Promise<Verse> {
  const { key, name } = TRANSLATORS[translator];
  try {
    const [content, version] = await Promise.all([
      fetchAyah(runtime, key, surah, ayah, options),
      // A missing version is reported openly and does not block the verse itself.
      fetchTranslationVersion(runtime, key, { ...options, retries: 1, timeoutMs: 5_000 }).catch(
        (error: unknown) => {
          if (error instanceof HttpError) return null;
          throw error;
        },
      ),
    ]);
    return {
      surah,
      ayah,
      translator,
      ...content,
      version,
      attribution: formatAttribution(name, version),
    };
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    if (error.status === 404) {
      throw new AppError('notFound', 'error.verseNotFound', { surah, ayah });
    }
    throw error.toAppError('error.quranFetch');
  }
}
