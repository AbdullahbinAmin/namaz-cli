import { Command, CommanderError } from 'commander';
import type { PrayerCommand } from './commands/prayer.js';
import type { QuranOptions } from './commands/quran.js';
import { METHOD_IDS } from './constants/methods.js';
import type { Context, RawOptions } from './context.js';
import { createTranslator, type Translator } from './locales/index.js';
import type { Runtime } from './types.js';
import { createTheme, shouldUseColor } from './ui/theme.js';
import { AppError, EXIT_CODES } from './utils/errors.js';
import { VERSION } from './version.js';

const EXAMPLES = `
Examples:
  $ namaz-cli hanafi
  $ namaz-cli --city London --country UK
  $ namaz-cli next --latitude 31.5204 --longitude 74.3587
  $ namaz-cli --date 2026-12-25 --format 24h --json
  $ namaz-cli quran 2:255 --translator junagarhi --footnotes
  $ namaz-cli config set city Lahore

Without a location, your approximate position is looked up from your IP address (geojs.io).
Prayer times are calculated on your device. Your local mosque timetable takes precedence.`;

/** Runs an action with a context built from the options that commander parsed. */
type Launch = (command: Command, action: (context: Context) => unknown) => Promise<void>;

function addPrayerCommands(program: Command, launch: Launch): void {
  const descriptions: Record<PrayerCommand, string> = {
    hanafi: "Today's times with Hanafi Asr (Karachi method unless you choose another)",
    shafi: "Today's times with Shafi Asr (ISNA method unless you choose another)",
    prayer: 'Prayer times for today, or for --date (default command)',
    today: "Today's prayer times",
    tomorrow: "Tomorrow's prayer times",
    next: 'The next prayer and the time remaining',
  };
  const run = (name: PrayerCommand, command: Command) =>
    launch(command, async (context) => {
      // Loaded on demand: the calculation library is not needed for help, Quran or config.
      const { runPrayer } = await import('./commands/prayer.js');
      await runPrayer(context, name);
    });
  for (const name of Object.keys(descriptions) as PrayerCommand[]) {
    const command = program.command(name).description(descriptions[name]);
    command.action(() => run(name, command));
  }
  program.allowExcessArguments().action(() => {
    const [unknown] = program.args;
    if (unknown !== undefined) {
      throw new AppError('usage', 'error.command', { command: unknown });
    }
    return run('prayer', program);
  });
}

function addQuranCommand(program: Command, launch: Launch): void {
  const command = program
    .command('quran')
    .description('Show a verse with its Urdu translation from QuranEnc.com (needs internet)')
    .argument('[reference...]', 'surah and ayah, for example 2:255 or 2 255')
    .option('--translator <name>', 'luqman (default) or junagarhi')
    .option('--translators', 'list the available translators')
    .option('--footnotes', "show the translation's footnotes")
    .showHelpAfterError('Examples: namaz-cli quran 2:255, namaz-cli quran 2 255');
  command.action((reference: string[], options: QuranOptions) =>
    launch(command, async (context) => {
      const { runQuran } = await import('./commands/quran.js');
      await runQuran(context, reference, options);
    }),
  );
}

function addConfigCommand(program: Command, launch: Launch): void {
  const config = program.command('config').description('Manage saved preferences');
  const load = () => import('./commands/config.js');

  const list = config.command('list').description('Show all saved settings');
  list.action(() =>
    launch(list, async (context) => {
      (await load()).listConfig(context);
    }),
  );

  const get = config.command('get <key>').description('Show one saved setting');
  get.action((key: string) =>
    launch(get, async (context) => {
      (await load()).getConfig(context, key);
    }),
  );

  const set = config.command('set <key> <value...>').description('Save a setting');
  set.action((key: string, value: string[]) =>
    launch(set, async (context) => (await load()).setConfig(context, key, value.join(' '))),
  );

  const unset = config.command('unset <key>').description('Remove one saved setting');
  unset.action((key: string) =>
    launch(unset, async (context) => (await load()).unsetConfig(context, key)),
  );

  const reset = config.command('reset').description('Remove all saved settings');
  reset.action(() => launch(reset, async (context) => (await load()).resetConfig(context)));

  const path = config.command('path').description('Show where settings are saved');
  path.action(() =>
    launch(path, async (context) => {
      (await load()).showConfigPath(context);
    }),
  );
}

function createProgram(runtime: Runtime, launch: Launch): Command {
  const program = new Command('namaz-cli')
    .description('Islamic prayer times and Urdu Quran translation lookup in your terminal')
    .version(VERSION, '-v, --version', 'show the version')
    .helpOption('-h, --help', 'show help')
    .exitOverride()
    .configureHelp({ showGlobalOptions: true })
    .configureOutput({
      writeOut: (text) => runtime.stdout.write(text),
      writeErr: (text) => runtime.stderr.write(text),
    })
    .option('--city <name>', 'city, for example Lahore')
    .option('--country <name>', 'country name or two-letter code, used with --city')
    .option('--latitude <degrees>', 'latitude from -90 to 90')
    .option('--longitude <degrees>', 'longitude from -180 to 180')
    .option('--timezone <zone>', 'IANA timezone, for example Asia/Karachi')
    .option('--madhab <name>', 'Asr calculation: hanafi or shafi')
    .option('--method <name>', METHOD_IDS.join(', '))
    .option('--high-latitude <rule>', 'twilight rule: angle, middle or seventh')
    .option('--date <date>', 'date as YYYY-MM-DD')
    .option('--format <format>', '12h or 24h')
    .option('--lang <code>', 'interface language: en or ur')
    .option('--json', 'print JSON only')
    .option('--no-color', 'disable color')
    .option('--debug', 'print diagnostics to stderr')
    .addHelpText('after', EXAMPLES);
  addPrayerCommands(program, launch);
  addQuranCommand(program, launch);
  addConfigCommand(program, launch);
  return program;
}

function reportError(
  error: unknown,
  runtime: Runtime,
  { t }: Translator,
  { color, debug }: { color: boolean; debug: boolean },
): number {
  const theme = createTheme(color);
  const write = (message: string) =>
    runtime.stderr.write(`${theme.red(`${t('error.label')}:`)} ${message}\n`);

  if (error instanceof AppError) {
    const { key, params, reason } = error;
    write(t(key, reason ? { ...params, reason: t(reason.key, reason.params) } : params));
    return EXIT_CODES[error.kind];
  }
  write(t('error.unexpected', { message: error instanceof Error ? error.message : String(error) }));
  if (debug && error instanceof Error && error.stack !== undefined) {
    runtime.stderr.write(`${error.stack.replaceAll(runtime.homedir, '~')}\n`);
  } else {
    runtime.stderr.write(`${t('error.debugHint')}\n`);
  }
  return EXIT_CODES.unexpected;
}

/** Runs the CLI and returns its exit code. */
export async function run(runtime: Runtime): Promise<number> {
  let translator = createTranslator('en');
  let options: RawOptions = {};
  const launch: Launch = async (command, action) => {
    options = command.optsWithGlobals<RawOptions>();
    // Settings and storage are not needed for --help and --version.
    const { createContext } = await import('./context.js');
    const context = await createContext(runtime, options, (value) => {
      translator = value;
    });
    await action(context);
  };

  try {
    await createProgram(runtime, launch).parseAsync([...runtime.argv], { from: 'user' });
    return EXIT_CODES.ok;
  } catch (error) {
    // Commander has already printed its own message.
    if (error instanceof CommanderError) {
      return error.exitCode === 0 ? EXIT_CODES.ok : EXIT_CODES.usage;
    }
    return reportError(error, runtime, translator, {
      color: shouldUseColor(runtime.env, runtime.stderr, options.color === false),
      debug: options.debug === true || (runtime.env.NAMAZ_DEBUG ?? '') !== '',
    });
  }
}
