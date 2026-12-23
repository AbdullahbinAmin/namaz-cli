import { normalizeName } from './text.js';

/** Common names that differ from the ones Intl knows. */
const ALIASES: Readonly<Record<string, string>> = {
  usa: 'US',
  america: 'US',
  'united states of america': 'US',
  uae: 'AE',
  emirates: 'AE',
  ksa: 'SA',
  turkey: 'TR',
  england: 'GB',
  scotland: 'GB',
  wales: 'GB',
  britain: 'GB',
  'great britain': 'GB',
  'northern ireland': 'GB',
  holland: 'NL',
  'czech republic': 'CZ',
  'ivory coast': 'CI',
  burma: 'MM',
  swaziland: 'SZ',
  'cape verde': 'CV',
  palestine: 'PS',
  macedonia: 'MK',
  bosnia: 'BA',
  'republic of ireland': 'IE',
};

function regionName(code: string, locale: string): string | undefined {
  // ZZ is CLDR's placeholder for an unknown region.
  if (code === 'ZZ') return undefined;
  return new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' }).of(code);
}

export function countryName(code: string, locale: string): string {
  return regionName(code, locale) ?? code;
}

/** Resolves a country name or two-letter code to an ISO code, or null when it is unknown. */
export function findCountryCode(input: string): string | null {
  const wanted = normalizeName(input);
  const alias = ALIASES[wanted];
  if (alias !== undefined) return alias;
  if (/^[a-z]{2}$/.test(wanted)) {
    // Canonicalization maps deprecated or informal codes, for example UK to GB.
    const code = new Intl.Locale(`und-${wanted}`).region ?? '';
    const canonical = new Intl.Locale(Intl.getCanonicalLocales(`und-${code}`)[0] ?? 'und').region;
    return canonical !== undefined && regionName(canonical, 'en') !== undefined ? canonical : null;
  }
  const letters = Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
  const displays = ['en', 'ur'].map(
    (locale) => new Intl.DisplayNames([locale], { type: 'region', fallback: 'none' }),
  );
  for (const code of letters.flatMap((first) => letters.map((second) => first + second))) {
    if (displays.some((display) => normalizeName(display.of(code) ?? '') === wanted)) return code;
  }
  return null;
}
