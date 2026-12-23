export interface TranslatorInfo {
  /** QuranEnc translation key. */
  readonly key: string;
  readonly name: string;
  readonly url: string;
}

// Versions are deliberately absent: they are looked up from QuranEnc on every request.
export const TRANSLATORS = {
  junagarhi: {
    key: 'urdu_junagarhi',
    name: 'Muhammad Junagarhi',
    url: 'https://quranenc.com/en/browse/urdu_junagarhi',
  },
  luqman: {
    key: 'urdu_luqman',
    name: 'Dr. Muhammad Luqman As-Salafi',
    url: 'https://quranenc.com/en/browse/urdu_luqman',
  },
} as const satisfies Record<string, TranslatorInfo>;

export type TranslatorId = keyof typeof TRANSLATORS;

export const TRANSLATOR_IDS = Object.keys(TRANSLATORS) as TranslatorId[];

export const DEFAULT_TRANSLATOR: TranslatorId = 'junagarhi';

/** Number of verses in each surah (index 0 is surah 1), 6236 in total. */
export const VERSE_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112,
  78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37,
  35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52,
  44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8,
  8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
];
