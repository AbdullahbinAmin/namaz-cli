import type { Context } from '../context.js';
import { lookUpVerse, parseVerseReference } from '../services/quran.service.js';
import {
  renderTranslators,
  renderVerse,
  toTranslatorsJson,
  toVerseJson,
} from '../ui/quran.view.js';

export interface QuranOptions {
  readonly translators?: boolean;
  readonly footnotes?: boolean;
}

export async function runQuran(
  context: Context,
  args: readonly string[],
  { translators = false, footnotes = false }: QuranOptions,
): Promise<void> {
  const { translator, theme, options, runtime, settings } = context;
  if (translators) {
    if (options.json) context.printJson(toTranslatorsJson());
    else context.print(renderTranslators(translator, theme));
    return;
  }

  const reference = parseVerseReference(args);
  const verse = await lookUpVerse(runtime, settings.translator, reference, {
    debug: context.debug,
  });
  if (verse.version === null) context.warn(translator.t('quran.versionUnverified'));

  if (options.json) {
    context.printJson(toVerseJson(verse, footnotes));
    return;
  }
  context.print(renderVerse(verse, translator, theme, footnotes));
  if (verse.footnotes !== null && !footnotes && runtime.stderr.isTTY) {
    runtime.stderr.write(`\n${translator.t('quran.footnotesHint')}\n`);
  }
}
