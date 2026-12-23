import {
  DEFAULT_TRANSLATOR,
  TRANSLATOR_IDS,
  TRANSLATORS,
  type TranslatorId,
} from '../constants/quran.js';
import type { Translator } from '../locales/index.js';
import type { Verse } from '../services/quran.service.js';
import type { Theme } from './theme.js';

/**
 * Verse text is written on its own lines with no wrapping, padding, borders or color, so what
 * reaches the terminal is exactly what QuranEnc returned.
 */
export function renderVerse(
  verse: Verse,
  { t }: Translator,
  theme: Theme,
  showFootnotes: boolean,
): string {
  const heading = (text: string) => theme.bold(theme.teal(text));
  const lines = [
    '',
    theme.bold(theme.emerald(t('quran.heading', { surah: verse.surah, ayah: verse.ayah }))),
    '',
    heading(t('quran.arabic')),
    '',
    verse.arabicText,
    '',
    heading(t('quran.translation')),
    '',
    verse.translation,
    '',
  ];
  if (showFootnotes) {
    lines.push(
      heading(t('quran.footnotes')),
      '',
      verse.footnotes ?? theme.muted(t('quran.noFootnotes')),
      '',
    );
  }
  lines.push(verse.attribution);
  return `${lines.join('\n')}\n`;
}

export function toVerseJson(verse: Verse, showFootnotes: boolean) {
  const { key, name, url } = TRANSLATORS[verse.translator];
  return {
    schemaVersion: 1,
    surah: verse.surah,
    ayah: verse.ayah,
    arabicText: verse.arabicText,
    translation: verse.translation,
    hasFootnotes: verse.footnotes !== null,
    ...(showFootnotes && { footnotes: verse.footnotes }),
    language: 'ur',
    translator: { id: verse.translator, key, name },
    version: verse.version,
    source: { name: 'QuranEnc.com', url },
    attribution: verse.attribution,
  };
}

function translatorList() {
  return TRANSLATOR_IDS.map((id) => ({
    id,
    ...TRANSLATORS[id],
    default: id === DEFAULT_TRANSLATOR,
  }));
}

export function renderTranslators({ t }: Translator, theme: Theme): string {
  const label = (id: TranslatorId, isDefault: boolean) =>
    isDefault ? `${id} (${t('quran.default')})` : id;
  const lines = translatorList().flatMap(({ id, name, url, default: isDefault }) => [
    `  ${theme.bold(label(id, isDefault).padEnd(22))}${name}`,
    `  ${' '.repeat(22)}${theme.muted(url)}`,
  ]);
  return `${[t('quran.translators'), '', ...lines].join('\n')}\n`;
}

export function toTranslatorsJson() {
  return { schemaVersion: 1, translators: translatorList() };
}
