# QuranEnc integration

`namaz-cli quran` shows a verse in Arabic with an Urdu translation from [QuranEnc.com](https://quranenc.com). namaz-cli is an independent project. Using this content does not imply a partnership with, or endorsement by, QuranEnc or IslamHouse.

## Translations

| Name        | QuranEnc key     | Translator                              |
| ----------- | ---------------- | --------------------------------------- |
| `junagarhi` | `urdu_junagarhi` | Muhammad Junagarhi                      |
| `luqman`    | `urdu_luqman`    | Dr. Muhammad Luqman As-Salafi (default) |

## How it works

Each lookup makes two HTTPS requests. No API key is needed.

- `GET /api/v1/translation/aya/{key}/{surah}/{ayah}` returns the verse.
- `GET /api/v1/translations/updates?key={key}` returns the current version of the translation.

The API is documented at [quranenc.com/en/home/api](https://quranenc.com/en/home/api).

## Rules the code follows

- Text is always fetched live. It is not in the package, the repository or a cache.
- Arabic text, translation and footnotes are printed exactly as received, without wrapping, trimming or coloring.
- A response that is malformed, belongs to another verse, or contains terminal control characters is rejected as a whole. It is never repaired.
- Every verse is followed by its source line, for example `Muhammad Junagarhi, version 1.1.3. Text taken from QuranEnc.com`. JSON output has the same line in `attribution`.
- If the version cannot be confirmed, the source line says `version not verified`, `version` is `null` in JSON, and a warning is printed.
- If one translation is unavailable, the other is never used in its place.
- The interface language does not affect the choice of translation.
- The feature is free of charge.

`npm run test:live` compares the output with the live API for both translations.

## Reporting an error in the text

namaz-cli does not send reports for you.

1. Open the verse on QuranEnc.com ([Junagarhi](https://quranenc.com/en/browse/urdu_junagarhi), [Luqman](https://quranenc.com/en/browse/urdu_luqman)) and check whether the mistake appears there too.
2. If it does, report it to QuranEnc through their website, with the surah, ayah, translation and version.
3. If the website is correct and only namaz-cli is wrong, please [open an issue](https://github.com/AbdullahbinAmin/namaz-cli/issues).
