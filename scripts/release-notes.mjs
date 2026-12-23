// Prints the CHANGELOG.md section for a version: node scripts/release-notes.mjs 2.0.0
import { readFileSync } from 'node:fs';
import path from 'node:path';

const version = process.argv[2];
const changelog = readFileSync(path.resolve(import.meta.dirname, '..', 'CHANGELOG.md'), 'utf8');
const section = changelog.split(/^## /m).find((part) => part.startsWith(`[${version}]`));
if (!section) {
  console.error(`CHANGELOG.md has no section for version ${version}`);
  process.exit(1);
}
console.log(section.slice(section.indexOf('\n')).trim());
