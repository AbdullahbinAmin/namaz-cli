# Changelog

This project follows [Semantic Versioning](https://semver.org) and the [Keep a Changelog](https://keepachangelog.com) format.

## [Unreleased]

## [2.0.0] - 2026-12-24

### Added

- `prayer`, `today`, `tomorrow` and `next` commands. Running `namaz-cli` alone shows today's times.
- Next prayer, remaining time, Gregorian and Hijri dates, location, timezone, method and madhab in the output.
- Location by `--city` and `--country`, or `--latitude` and `--longitude`, with 100 cities built in for offline use.
- Twelve calculation methods (`--method`), with Asr (`--madhab`) and the high-latitude rule (`--high-latitude`) chosen separately.
- `--date`, `--timezone`, `--format`, `--json`, `--no-color`, `--debug` and `--version`.
- `quran` command: Urdu translations by Dr. Muhammad Luqman As-Salafi (default) and Muhammad Junagarhi, fetched live from QuranEnc.com.
- English and Urdu interface (`--lang`).
- Saved preferences (`config`) and `NAMAZ_*` environment variables.
- A `namaz-cli` executable next to the existing `namaz`.

### Changed

- **Breaking:** Node.js 22.12 or later is required.
- **Breaking:** the text layout is new. Scripts should use `--json`.
- **Breaking:** when the location cannot be detected, the command fails with exit code 3. Version 1.0.0 showed times for Karachi instead.
- Prayer times are calculated on the device instead of by the Aladhan API. `hanafi` still uses the Karachi method and `shafi` still uses ISNA. Times can differ from 1.0.0 by a minute or two.
- Times that do not exist near the poles are shown as unavailable. The API returned placeholder values for them.

### Security

- Location lookup uses HTTPS. Version 1.0.0 used plain HTTP.
- Four unused runtime dependencies were removed.
