import { json, type Handler } from './runtime.js';

/**
 * Synthetic placeholders, not Quran text: "test text, not a verse". They mix diacritics,
 * zero-width characters, a presentation form and odd spacing to prove text is left alone.
 */
export const PLACEHOLDER = {
  arabic: 'نَصٌّ تَجْرِيبِيٌّ  لِلِاخْتِبَارِ فَقَطْ \u200c\u200d',
  translation: ' آزمائشی متن[1] ، یہ ترجمہ نہیں \ufefb ہے۔ ',
  footnotes: '[1] آزمائشی حاشیہ۔\n[2] دوسرا\u200c حاشیہ  ۔\r\n',
};

export interface FakeOptions {
  readonly body?: unknown;
  readonly footnotes?: string | null;
  readonly version?: string | number | null;
}

export function fakeQuranEnc(options: FakeOptions = {}): Handler {
  const versions: Record<string, string> = { urdu_junagarhi: '9.8.7', urdu_luqman: '6.5.4' };
  return (url) => {
    if (url.host !== 'quranenc.com') throw new Error(`Unexpected host ${url.host}`);
    if (url.pathname === '/api/v1/translations/updates') {
      const key = url.searchParams.get('key') ?? '';
      if (options.version === null) return json('', { status: 500 });
      return json({ key, version: options.version ?? versions[key] });
    }
    const [, sura, aya] =
      /^\/api\/v1\/translation\/aya\/\w+\/(\d+)\/(\d+)$/.exec(url.pathname) ?? [];
    if (options.body !== undefined) return json(options.body);
    return json({
      result: {
        id: '1',
        sura,
        aya,
        arabic_text: PLACEHOLDER.arabic,
        translation: PLACEHOLDER.translation,
        footnotes: options.footnotes === undefined ? PLACEHOLDER.footnotes : options.footnotes,
      },
    });
  };
}
