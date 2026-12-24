import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const entry = path.join(root, 'dist', 'index.js');
const mock = pathToFileURL(path.join(root, 'tests', 'helpers', 'mock-fetch.mjs')).href;

/** Runs the built CLI as a real process with fetch replaced. */
function namaz(args: string[], env: Record<string, string> = {}) {
  const configDir = mkdtempSync(path.join(tmpdir(), 'namaz-cli-e2e-'));
  return spawnSync(process.execPath, ['--import', mock, entry, ...args], {
    encoding: 'utf8',
    env: { ...process.env, NAMAZ_CONFIG_DIR: configDir, ...env },
  });
}

describe('built CLI', () => {
  it('has a shebang', () => {
    expect(readFileSync(entry, 'utf8')).toMatch(/^#!\/usr\/bin\/env node\n/);
  });

  it('works offline when the location is known', () => {
    const { status, stdout, stderr } = namaz(['hanafi', '--city', 'Lahore', '--json']);
    expect([status, stderr]).toEqual([0, '']);
    expect(JSON.parse(stdout)).toMatchObject({ madhab: 'hanafi', timezone: 'Asia/Karachi' });
  });

  it('shows help and the package version offline', () => {
    const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
      version: string;
    };
    expect(namaz(['--version']).stdout).toBe(`${version}\n`);
    expect(namaz(['--help']).status).toBe(0);
  });

  it('saves a setting and uses it in the next process', () => {
    const env = { NAMAZ_CONFIG_DIR: mkdtempSync(path.join(tmpdir(), 'namaz-cli-e2e-')) };
    expect(namaz(['config', 'set', 'city', 'Istanbul'], env).status).toBe(0);
    expect(namaz(['next', '--json'], env).stdout).toContain('Europe/Istanbul');
  });

  it('looks up a verse', () => {
    const { status, stdout } = namaz(['quran', '2:255'], { MOCK_FETCH: 'online' });
    expect(status).toBe(0);
    expect(stdout).toContain('آزمائشی متن');
    expect(stdout).toContain(
      'Dr. Muhammad Luqman As-Salafi, version 9.8.7. Text taken from QuranEnc.com',
    );
  });

  it.each([
    [['quran', '2:255'], 3],
    [['hanafi'], 3],
    [['quran', '2:999'], 2],
    [['config', 'get', 'city'], 4],
  ])('exits %j with code %i when offline', (args, code) => {
    const { status, stdout, stderr } = namaz(args);
    expect([status, stdout]).toEqual([code, '']);
    expect(stderr).toMatch(/^Error: /);
    expect(stderr).not.toContain('    at ');
  });

  it('contains no Quran text', () => {
    // Letters and marks that occur in Uthmani script but in no interface text.
    const uthmani = /\u0671|[\u06d6-\u06dc]|[\u06df-\u06e8]|[\u06ea-\u06ed]/;
    const files = readdirSync(path.join(root, 'dist'), { recursive: true, encoding: 'utf8' });
    for (const file of files.filter((name) => name.endsWith('.js'))) {
      expect(readFileSync(path.join(root, 'dist', file), 'utf8'), file).not.toMatch(uthmani);
    }
  });
});
