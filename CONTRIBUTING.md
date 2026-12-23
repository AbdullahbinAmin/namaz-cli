# Contributing

Thank you for helping to improve namaz-cli.

## Getting started

You need Node.js 22.13 or later for development.

```bash
npm ci
npm run dev -- --city Lahore
npm run check
```

`npm run check` runs type checking, linting, formatting, all tests and coverage. CI repeats it on Linux, macOS and Windows.

## Guidelines

- Open an issue before starting on a large change.
- Keep pull requests focused, and add tests for new behavior.
- Avoid new runtime dependencies unless they clearly earn their place.
- Add user-facing text to every file in `src/locales`. The compiler reports missing entries.
- Add a line to the `Unreleased` section of `CHANGELOG.md` for changes that users will notice.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org), for example `fix: handle empty city names`.

## Religious content

Accuracy comes first.

- Never add Quran text or translations to the repository, not even in tests. Use the synthetic placeholders in `tests/helpers/quranenc.ts`.
- Never alter, shorten or reformat text received from QuranEnc.
- Do not change a default calculation method without discussing it in an issue.
- When changing calculations, compare the results with an independent published source and name it in the pull request.

Errors in a translation itself should go to QuranEnc. See [docs/quranenc.md](docs/quranenc.md#reporting-an-error-in-the-text).

## Adding an interface language

1. Copy `src/locales/en.ts` to a new file and translate the values. Keep placeholders such as `{city}`.
2. Register the language in `src/locales/index.ts`.
3. Add a test, and ask a fluent speaker to review the text.
