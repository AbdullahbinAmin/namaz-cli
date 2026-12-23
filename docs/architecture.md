# Architecture

namaz-cli is a TypeScript ES module project compiled with `tsc`. There is no bundler.

```text
src/
  index.ts      Executable: connects the real process to run()
  cli.ts        Commands, options, error reporting and exit codes
  context.ts    Combines options, environment and saved settings for a command
  commands/     One file per command group; connects services to views
  services/     Prayer calculation, verse lookup, location resolution
  providers/    One file per external API; validates every response
  config/       Setting definitions, validation and the configuration file
  ui/           Text and JSON rendering, layout and color
  locales/      Interface text, one file per language
  constants/    Methods, translators, verse counts, built-in cities
  utils/        Dates, HTTP, errors, countries, text
```

## Principles

- **The outside world is passed in.** `run(runtime)` receives the arguments, environment, streams, clock and `fetch`. Tests replace them, so no test needs the network or the real time.
- **Services do not print, and views do not calculate.**
- **Optional parts load on demand.** The calculation library is not loaded for `quran`, `config` or `--help`, and prayer commands never load the QuranEnc provider.
- **Expected failures are `AppError`s.** Each has a translatable message and a kind that determines the exit code.
- **Results go to stdout, everything else to stderr.**

## Calculation details

- `calculateDay` works with calendar dates, not instants. It corrects for places whose timezone is a day away from solar time, such as Samoa.
- `findNextPrayer` looks at yesterday, today and tomorrow. In summer at high latitudes Isha can fall after midnight, and it then belongs to the previous day.
- `angle` is the default high-latitude rule because it matches the results of 1.0.0.

Reference values in `tests/unit/prayer.service.test.ts` come from the Aladhan API, an independent implementation. The tests allow a difference of two minutes. Known larger differences, not part of those tests, were seen in Asr around the equinox at high latitudes: 3 minutes in London and 4 in Oslo on 20 March 2026.

## Runtime dependencies

| Package                     | Purpose                          |
| --------------------------- | -------------------------------- |
| `commander`                 | Command-line parsing             |
| `adhan`                     | Prayer time calculation          |
| `@photostructure/tz-lookup` | Timezone of coordinates, offline |
