import { createTranslator, type MessageKey, type MessageParams } from '../locales/index.js';

export const EXIT_CODES = {
  ok: 0,
  unexpected: 1,
  usage: 2,
  network: 3,
  notFound: 4,
  config: 5,
  aborted: 130,
} as const;

export type ErrorKind = Exclude<keyof typeof EXIT_CODES, 'ok' | 'unexpected'>;

/** An expected failure with a translatable message and a documented exit code. */
export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    readonly kind: ErrorKind,
    readonly key: MessageKey,
    readonly params: MessageParams = {},
    /** Translated and inserted into the message as `{reason}`. */
    readonly reason?: { readonly key: MessageKey; readonly params?: MessageParams },
  ) {
    super(createTranslator('en').t(key, params));
  }
}
