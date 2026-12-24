# namaz-cli

Islamic prayer times in your terminal, calculated on your own device, with optional Urdu Quran translation lookup from [QuranEnc.com](https://quranenc.com).

[![npm version](https://img.shields.io/npm/v/namaz-cli)](https://www.npmjs.com/package/namaz-cli)
[![CI](https://github.com/AbdullahbinAmin/namaz-cli/actions/workflows/ci.yml/badge.svg)](https://github.com/AbdullahbinAmin/namaz-cli/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/npm/l/namaz-cli)](LICENSE)

```bash
npx namaz-cli hanafi
```

## Features

- Fajr, sunrise, Dhuhr, Asr, Maghrib and Isha, plus the next prayer and the time remaining
- Twelve calculation methods, with Hanafi or Shafi Asr chosen separately
- Works offline for major cities, or anywhere by coordinates
- Correct local dates, timezones and daylight saving time
- Gregorian and calculated Hijri (Umm al-Qura) dates
- Urdu translation of any verse, fetched live from QuranEnc.com with its source line
- English and Urdu interface
- JSON output, documented exit codes, and plain text when piped
- Saved preferences, no telemetry and no account

## Terminal preview

```text
$ namaz-cli --city Lahore

╭───────────────────────────────────────────╮
│                 NAMAZ CLI                 │
│           Islamic Prayer Times            │
╰───────────────────────────────────────────╯

  Location      Lahore, Pakistan
  Date          Wednesday, 23 December 2026
  Hijri         14 Rajab 1448
  Timezone      Asia/Karachi
  Madhab        Hanafi
  Method        University of Islamic Sciences, Karachi
  ─────────────────────────────────────────
  Fajr          05:32 AM
  Sunrise       06:59 AM
  Dhuhr         12:03 PM  (next)
  Asr           03:27 PM
  Maghrib       05:04 PM
  Isha          06:31 PM
  ─────────────────────────────────────────
  Next prayer   Dhuhr
  Time          12:03 PM
  Remaining     2h 03m

Calculated times. Your local mosque timetable takes precedence.
```

## Installation

Node.js 22.12 or later is required.

```bash
# Run without installing
npx namaz-cli hanafi
npx namaz-cli shafi

# Or install globally
npm install -g namaz-cli
```

A global install provides two identical commands: `namaz-cli` and the shorter `namaz`.

## Quick start

```bash
namaz-cli config set city Lahore   # save your city once
namaz-cli                          # today's prayer times
namaz-cli next                     # next prayer and time remaining
```

## Usage

```bash
namaz-cli --city London --country UK
namaz-cli --city Makkah --country "Saudi Arabia" --method UmmAlQura
namaz-cli --latitude 31.5204 --longitude 74.3587
namaz-cli tomorrow --city Istanbul --method Turkey
namaz-cli --date 2026-12-25 --format 24h
namaz-cli --madhab shafi --method MWL
namaz-cli --lang ur
namaz-cli next --json
```

## Command reference

| Command                                               | Description                                                         |
| ----------------------------------------------------- | ------------------------------------------------------------------- |
| `namaz-cli`, `namaz-cli prayer`                       | Prayer times for today, or for `--date`                             |
| `namaz-cli hanafi`                                    | Today's times with Hanafi Asr; Karachi method unless you choose one |
| `namaz-cli shafi`                                     | Today's times with Shafi Asr; ISNA method unless you choose one     |
| `namaz-cli today`, `namaz-cli tomorrow`               | Times for that day at the location                                  |
| `namaz-cli next`                                      | The next prayer and the time remaining                              |
| `namaz-cli quran <surah>:<ayah>`                      | A verse with its Urdu translation; `<surah> <ayah>` also works      |
| `namaz-cli quran --translators`                       | List the available translations                                     |
| `namaz-cli config list\|get\|set\|unset\|reset\|path` | Manage [saved preferences](#configuration)                          |

| Option                               | Description                                            |
| ------------------------------------ | ------------------------------------------------------ |
| `--city <name>`, `--country <name>`  | Location by name; the country may be a two-letter code |
| `--latitude <n>`, `--longitude <n>`  | Location by coordinates                                |
| `--timezone <zone>`                  | Show times in another IANA timezone                    |
| `--madhab <name>`                    | `hanafi` or `shafi`                                    |
| `--method <name>`                    | A [calculation method](#prayer-calculation-methods)    |
| `--high-latitude <rule>`             | `angle` (default), `middle` or `seventh`               |
| `--date <YYYY-MM-DD>`                | A date from 1900 to 2100                               |
| `--format <12h\|24h>`                | Clock format                                           |
| `--lang <en\|ur>`                    | Interface language                                     |
| `--json`                             | Print JSON only                                        |
| `--no-color`                         | Disable color; the `NO_COLOR` variable also works      |
| `--debug`                            | Print diagnostics to stderr                            |
| `--translator <name>`, `--footnotes` | For `quran` only                                       |
| `-h, --help`, `-v, --version`        | Help and version; no network needed                    |

| Exit code | Meaning                                                            |
| --------- | ------------------------------------------------------------------ |
| 0         | Success                                                            |
| 1         | Unexpected error                                                   |
| 2         | Invalid command, option or value                                   |
| 3         | An online service could not be reached or gave an invalid response |
| 4         | City, verse or saved setting not found                             |
| 5         | The configuration file could not be written                        |
| 130       | Cancelled with Ctrl+C                                              |

## Prayer calculation methods

| `--method`     | Authority                                                      |
| -------------- | -------------------------------------------------------------- |
| `Karachi`      | University of Islamic Sciences, Karachi (default)              |
| `MWL`          | Muslim World League                                            |
| `UmmAlQura`    | Umm al-Qura University, Makkah                                 |
| `Egyptian`     | Egyptian General Authority of Survey                           |
| `ISNA`         | Islamic Society of North America (default for `shafi` command) |
| `Dubai`        | United Arab Emirates                                           |
| `Qatar`        | Qatar                                                          |
| `Kuwait`       | Kuwait                                                         |
| `Singapore`    | Singapore                                                      |
| `Turkey`       | Approximation of Diyanet, Turkey                               |
| `Tehran`       | Institute of Geophysics, University of Tehran                  |
| `Moonsighting` | Moonsighting Committee Worldwide                               |

Calculations use the open-source [adhan](https://github.com/batoulapps/adhan-js) library. A few things to know:

- **The method is never chosen from your location.** The default is Karachi everywhere, so pick the one used where you live.
- **High latitudes:** when twilight lasts all night, Fajr and Isha are estimated. `angle` allots a part of the night based on the twilight angle, `middle` uses half of the night, and `seventh` a seventh of it.
- **No sunrise or sunset:** near the poles some times do not exist on some dates. They are shown as `unavailable` rather than guessed.
- **Ramadan:** with `UmmAlQura`, Isha is 120 minutes after Maghrib in Ramadan instead of 90.
- **Dhuhr** includes the small safety margin that adhan applies for most methods, usually one minute.

> Calculated times can differ from your local mosque by several minutes. Follow your mosque or a local authority you trust, especially for fasting.

### Hanafi and Shafi

The madhab setting changes only Asr. In the Shafi calculation (also followed by the Maliki and Hanbali schools) Asr begins when an object's shadow equals its height, in addition to its shadow at noon. In the Hanafi calculation it begins when the shadow is twice the height, which is later.

The original `hanafi` and `shafi` commands also start from different methods (Karachi and ISNA), so their Fajr and Isha times differ too. To change Asr alone, use `--madhab`.

## Location

The location comes from the first of these that is set:

1. `--latitude` and `--longitude`, or `--city`
2. Environment variables, then saved settings
3. An approximate lookup of your IP address, labelled as approximate in the output

One hundred major cities are built in and work offline. Other names are looked up with Open-Meteo. If a name exists in several countries, the result says which one was used; add `--country` to choose.

IP-based locations can be wrong by a whole city or, with a VPN, a whole country. Saving your city is more accurate and more private. If detection fails, namaz-cli stops with an error; it never assumes a city.

### Timezones

Times are always shown in the timezone of the location, not of your computer, and follow its daylight saving rules. "Today" is also the location's own date. For coordinates, the timezone is found offline. `--timezone` overrides it.

## Quran translation

```bash
namaz-cli quran 2:255
namaz-cli quran 2 255 --translator junagarhi
namaz-cli quran 1:1 --translator junagarhi --footnotes
```

```text
Surah 2 • Ayah 255

Arabic

[Arabic text from QuranEnc.com]

Urdu Translation

[Urdu translation from QuranEnc.com]

Dr. Muhammad Luqman As-Salafi, version 1.0.0. Text taken from QuranEnc.com
```

| `--translator` | Translator                              | Source                                                    |
| -------------- | --------------------------------------- | --------------------------------------------------------- |
| `junagarhi`    | Muhammad Junagarhi                      | [QuranEnc](https://quranenc.com/en/browse/urdu_junagarhi) |
| `luqman`       | Dr. Muhammad Luqman As-Salafi (default) | [QuranEnc](https://quranenc.com/en/browse/urdu_luqman)    |

The text is fetched from the QuranEnc API each time and shown exactly as received. It is never edited, saved, or included in this package. The version is also looked up each time; if that fails, the source line says it is not verified. This feature is free and always will be.

Found a mistake in the text? See [how to report it](docs/quranenc.md#reporting-an-error-in-the-text).

## JSON output

`--json` prints JSON and nothing else to stdout. Warnings and errors go to stderr. Field names do not change with `--lang` or `--format`.

```bash
namaz-cli --city Lahore --date 2026-12-25 --json
```

```json
{
  "schemaVersion": 1,
  "date": { "gregorian": "2026-12-25", "hijri": { "year": 1448, "month": 7, "day": 16 } },
  "location": {
    "city": "Lahore",
    "country": "Pakistan",
    "countryCode": "PK",
    "latitude": 31.558,
    "longitude": 74.35071,
    "source": "city-table"
  },
  "timezone": "Asia/Karachi",
  "madhab": "hanafi",
  "method": { "id": "Karachi", "name": "University of Islamic Sciences, Karachi" },
  "highLatitudeRule": "angle",
  "times": {
    "fajr": { "time": "05:33", "iso": "2026-12-25T00:33:00.000Z" },
    "...": "sunrise, dhuhr, asr, maghrib and isha have the same shape"
  },
  "next": null
}
```

A time that cannot be calculated is `null`. `next` is filled in when the date is today. For example, in a script:

```bash
namaz-cli next --json | jq -r '"\(.next.prayer) in \(.next.remainingSeconds / 60 | floor) min"'
```

## Configuration

```bash
namaz-cli config set city Lahore
namaz-cli config set method Karachi
namaz-cli config set format 24h
namaz-cli config list
namaz-cli config get method
namaz-cli config unset format
namaz-cli config reset
```

Settings: `city`, `country`, `latitude`, `longitude`, `timezone`, `madhab`, `method`, `high-latitude`, `format`, `language` and `translator`. Command-line options win over environment variables, which win over saved settings. See [docs/configuration.md](docs/configuration.md) for the environment variables and file locations.

## Privacy

There is no telemetry, analytics or account. Prayer times are calculated on your device, and coordinates you enter never leave it. Requests are made only in these cases, and each service also sees your IP address, as with any web request:

| When                                 | Service                                        | What is sent              |
| ------------------------------------ | ---------------------------------------------- | ------------------------- |
| No location is set                   | [GeoJS](https://www.geojs.io)                  | Nothing else              |
| `--city` is not in the built-in list | [Open-Meteo Geocoding](https://open-meteo.com) | City and country code     |
| `quran <surah>:<ayah>`               | [QuranEnc.com](https://quranenc.com)           | Verse and translation key |

Preferences are stored in a local file that only your user account can read (on Linux and macOS).

## Offline use

Prayer times work offline with a built-in city or with coordinates. Help, version, config and `quran --translators` always do. Automatic location, other cities and verse lookup need internet access.

## Troubleshooting

- **"Your location could not be detected"**: set a city with `--city`, or save it with `namaz-cli config set city <name>`.
- **Wrong city**: IP lookup is approximate. Save your city or coordinates.
- **Times differ from your mosque**: check `--method` and `--madhab` first; see [calculation methods](#prayer-calculation-methods).
- **Arabic or Urdu looks disconnected or reversed**: your terminal does not support right-to-left text. Try one that does, such as GNOME Terminal, Konsole or mlterm, or use `--json` with another program.
- **Behind a proxy**: set `NODE_USE_ENV_PROXY=1` along with `HTTPS_PROXY`. This needs Node.js 24, or a recent 22 release.
- **Anything else**: run the command again with `--debug`.

## FAQ

**Which method should I use?** The one your local mosque uses. Many mosques name it on their timetable.

**Why did my times move by a minute after upgrading from 1.0.0?** Version 1.0.0 displayed times from an online API. They are now calculated locally, with slightly different rounding. The methods are the same.

**Is the Hijri date exact?** It is the calculated Umm al-Qura calendar. Dates based on moon sighting can differ by a day or two.

**Can I get the whole Quran or other languages?** Not at the moment. Please use [QuranEnc.com](https://quranenc.com) directly.

## Development

```bash
git clone https://github.com/AbdullahbinAmin/namaz-cli.git
cd namaz-cli
npm ci
npm run dev -- --city Lahore
```

### Testing

```bash
npm test               # unit and integration tests, no network
npm run test:coverage  # the same, with a coverage report
npm run test:e2e       # builds, then runs the real executable
npm run test:package   # packs, installs and runs the tarball
npm run test:live      # optional: compares output with the live QuranEnc API
npm run check          # everything required before a pull request
```

See [docs/architecture.md](docs/architecture.md) for how the code is organized.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).

## Security

Please report vulnerabilities privately, as described in [SECURITY.md](SECURITY.md).

## Roadmap

Ideas under consideration, none of which exist yet: a monthly timetable, Qibla direction, Sehri and Iftar times, shell completion, and more interface languages.

## Acknowledgements

- [QuranEnc.com](https://quranenc.com) provides the Arabic text and the Urdu translations by Muhammad Junagarhi and Dr. Muhammad Luqman As-Salafi. They are retrieved directly from QuranEnc.com. namaz-cli is an independent project and is not endorsed by QuranEnc or IslamHouse.
- [adhan](https://github.com/batoulapps/adhan-js) by Batoul Apps performs the prayer time calculations.
- [GeoNames](https://www.geonames.org) data (CC BY 4.0) is used for the built-in cities and, through [Open-Meteo](https://open-meteo.com), for city search.
- [GeoJS](https://www.geojs.io) provides IP-based location.

## License

[MIT](LICENSE)

## Author

Abdullah bin Amin ([@AbdullahbinAmin](https://github.com/AbdullahbinAmin))
