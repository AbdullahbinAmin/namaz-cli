// Optional check against the live QuranEnc API: "npm run test:live". Not part of CI.
// Compares what the CLI prints with an independent request. Nothing is saved.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import path from 'node:path';
import { promisify } from 'node:util';

setDefaultAutoSelectFamilyAttemptTimeout(2_000); // the same as in src/index.ts

const entry = path.resolve(import.meta.dirname, '..', 'dist', 'index.js');
const api = 'https://quranenc.com/api/v1';
const execute = promisify(execFile);
const namaz = async (...args) => (await execute(process.execPath, [entry, ...args])).stdout;
const get = async (url) => {
  const response = await fetch(url);
  assert(response.ok, `${url}: HTTP ${response.status}`);
  return response.json();
};

const translators = {
  junagarhi: ['urdu_junagarhi', 'Muhammad Junagarhi'],
  luqman: ['urdu_luqman', 'Dr. Muhammad Luqman As-Salafi'],
};

for (const [id, [key, name]] of Object.entries(translators)) {
  const { version } = await get(`${api}/translations/updates?key=${key}`);
  await Promise.all(
    ['1:1', '2:255', '112:1'].map(async (reference) => {
      const args = ['quran', reference, '--translator', id, '--footnotes', '--lang', 'en'];
      const [{ result }, text, json] = await Promise.all([
        get(`${api}/translation/aya/${key}/${reference.replace(':', '/')}`),
        namaz(...args),
        namaz(...args, '--json').then(JSON.parse),
      ]);
      const attribution = `${name}, version ${version}. Text taken from QuranEnc.com`;
      assert.equal(json.arabicText, result.arabic_text);
      assert.equal(json.translation, result.translation);
      assert.equal(json.footnotes ?? '', result.footnotes ?? '');
      assert.equal(json.attribution, attribution);
      assert(text.includes(`\n${result.arabic_text}\n`));
      assert(text.includes(`\n${result.translation}\n`));
      if (result.footnotes) assert(text.includes(`\n${result.footnotes}\n`));
      assert(text.endsWith(`\n${attribution}\n`));
      console.log(`OK ${id} ${reference} (version ${version})`);
    }),
  );
}
