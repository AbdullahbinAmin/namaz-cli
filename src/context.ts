import { DEFAULTS, parseSettings, readEnvironment, SETTINGS } from './config/settings.js';
import { configPath, loadConfig, type SavedConfig } from './config/store.js';
import { createTranslator, type Translator } from './locales/index.js';
import type { Runtime, SettingKey, Settings } from './types.js';
import { createTheme, shouldUseColor, type Theme } from './ui/theme.js';

/** Options as commander reports them: every value is still the raw string the user typed. */
export interface RawOptions extends Partial<Record<Exclude<SettingKey, 'language'>, string>> {
  readonly lang?: string;
  readonly date?: string;
  readonly json?: boolean;
  readonly color?: boolean;
  readonly debug?: boolean;
}

export interface Context {
  readonly runtime: Runtime;
  readonly options: RawOptions;
  readonly translator: Translator;
  readonly theme: Theme;
  /** Settings by precedence: command line, environment, saved configuration. */
  readonly layers: readonly Partial<Settings>[];
  readonly settings: Partial<Settings> & Pick<Settings, keyof typeof DEFAULTS>;
  readonly saved: SavedConfig;
  readonly configFile: string;
  readonly debug: (message: string) => void;
  print(text: string): void;
  printJson(value: unknown): void;
  /** Writes a diagnostic to stderr, so it never mixes with results. */
  warn(text: string): void;
}

export async function createContext(
  runtime: Runtime,
  options: RawOptions,
  onTranslator: (translator: Translator) => void,
): Promise<Context> {
  const debugEnabled = options.debug === true || (runtime.env.NAMAZ_DEBUG ?? '') !== '';
  const debug = (message: string) => {
    if (debugEnabled) runtime.stderr.write(`[debug] ${message}\n`);
  };

  const configFile = configPath(runtime);
  const saved = await loadConfig(configFile);
  const { lang, ...rest } = options;
  const rawFlags = { ...rest, language: lang };
  const rawEnvironment = readEnvironment(runtime.env);

  // Settle the language first so that every later error can use it.
  const language =
    parseSettings({ language: lang }).language ??
    parseSettings({ language: rawEnvironment.language }).language ??
    saved.settings.language ??
    DEFAULTS.language;
  const translator = createTranslator(language);
  onTranslator(translator);

  const flags = parseSettings(rawFlags);
  const environment = parseSettings(rawEnvironment);
  const layers = [flags, environment, saved.settings];
  const names = (layer: Partial<Settings>) =>
    (Object.keys(layer) as SettingKey[]).map((key) => SETTINGS[key].name).join(', ') || 'none';
  debug(`settings from flags: ${names(flags)}`);
  debug(`settings from environment: ${names(environment)}`);
  debug(`settings from saved configuration: ${names(saved.settings)}`);

  const theme = createTheme(shouldUseColor(runtime.env, runtime.stdout, options.color === false));
  const errorTheme = createTheme(
    shouldUseColor(runtime.env, runtime.stderr, options.color === false),
  );
  const warn = (text: string) => {
    runtime.stderr.write(`${errorTheme.amber(`${translator.t('error.warning')}:`)} ${text}\n`);
  };
  if (saved.corrupt) warn(translator.t('config.corrupt', { path: configFile }));
  for (const key of saved.invalid) {
    warn(translator.t('config.ignoredValue', { key: SETTINGS[key].name }));
  }

  return {
    runtime,
    options,
    translator,
    theme,
    layers,
    settings: { ...DEFAULTS, ...saved.settings, ...environment, ...flags },
    saved,
    configFile,
    debug,
    print: (text) => runtime.stdout.write(text),
    printJson: (value) => runtime.stdout.write(`${JSON.stringify(value, null, 2)}\n`),
    warn,
  };
}
