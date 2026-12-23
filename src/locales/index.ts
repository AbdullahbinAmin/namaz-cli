import { en, type MessageKey } from './en.js';
import { ur } from './ur.js';

export type { MessageKey };

/** To add a language, create its catalogue and register it here. */
const CATALOGUES = {
  en: { messages: en, locale: 'en-GB', rtl: false },
  ur: { messages: ur, locale: 'ur-PK', rtl: true },
} as const satisfies Record<
  string,
  { messages: Record<MessageKey, string>; locale: string; rtl: boolean }
>;

export type Language = keyof typeof CATALOGUES;
export const LANGUAGES = Object.keys(CATALOGUES) as Language[];
export const DEFAULT_LANGUAGE: Language = 'en';

export type MessageParams = Readonly<Record<string, string | number>>;

export interface Translator {
  readonly language: Language;
  /** BCP 47 tag used for date formatting. */
  readonly locale: string;
  readonly rtl: boolean;
  readonly t: (key: MessageKey, params?: MessageParams) => string;
}

export function createTranslator(language: Language): Translator {
  const { messages, locale, rtl } = CATALOGUES[language];
  return {
    language,
    locale,
    rtl,
    t: (key, params = {}) =>
      messages[key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
        String(params[name] ?? placeholder),
      ),
  };
}
