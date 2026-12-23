# Configuration

Values are taken from the first place that has one:

1. Command-line options
2. Environment variables
3. Saved settings
4. Defaults

| Setting         | Option            | Environment variable  | Default           |
| --------------- | ----------------- | --------------------- | ----------------- |
| `city`          | `--city`          | `NAMAZ_CITY`          |                   |
| `country`       | `--country`       | `NAMAZ_COUNTRY`       |                   |
| `latitude`      | `--latitude`      | `NAMAZ_LATITUDE`      |                   |
| `longitude`     | `--longitude`     | `NAMAZ_LONGITUDE`     |                   |
| `timezone`      | `--timezone`      | `NAMAZ_TIMEZONE`      | From the location |
| `madhab`        | `--madhab`        | `NAMAZ_MADHAB`        | `hanafi`          |
| `method`        | `--method`        | `NAMAZ_METHOD`        | `Karachi`         |
| `high-latitude` | `--high-latitude` | `NAMAZ_HIGH_LATITUDE` | `angle`           |
| `format`        | `--format`        | `NAMAZ_FORMAT`        | `12h`             |
| `language`      | `--lang`          | `NAMAZ_LANG`          | `en`              |
| `translator`    | `--translator`    | `NAMAZ_TRANSLATOR`    | `junagarhi`       |

The `hanafi` and `shafi` commands always use their own madhab. `shafi` uses the ISNA method when no method is set anywhere.

## Location settings belong together

A location is never assembled from different levels. With a saved country of Pakistan, `--city London` means London and ignores the saved country and timezone. You can still override only the timezone or the country of a saved city.

For the same reason, saving a new city removes a saved timezone and saved coordinates, and saving coordinates removes a saved city. A message tells you when this happens.

## Other environment variables

| Variable           | Effect                                            |
| ------------------ | ------------------------------------------------- |
| `NO_COLOR`         | Disables color                                    |
| `FORCE_COLOR`      | Enables color when piped; `0` disables it         |
| `NAMAZ_DEBUG`      | Same as `--debug`                                 |
| `NAMAZ_CONFIG_DIR` | Uses another directory for the configuration file |

## File location

`namaz-cli config path` prints the exact path.

| System  | Path                                                                           |
| ------- | ------------------------------------------------------------------------------ |
| Linux   | `$XDG_CONFIG_HOME/namaz-cli/config.json`, or `~/.config/namaz-cli/config.json` |
| macOS   | `~/Library/Application Support/namaz-cli/config.json`                          |
| Windows | `%APPDATA%\namaz-cli\config.json`                                              |

If the file is damaged, namaz-cli warns you and continues with defaults. The next `config set` keeps the damaged file as a `.bak` copy before writing a new one. Quran text is never stored here or anywhere else.
