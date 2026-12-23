import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { cli } from '../helpers/runtime.js';

let configDir: string;
let file: string;
beforeEach(() => {
  configDir = mkdtempSync(path.join(tmpdir(), 'namaz-cli-test-'));
  file = path.join(configDir, 'config.json');
});
const config = (argv: string) => cli(`config ${argv}`, { configDir });

describe('config command', () => {
  it('sets, gets, lists, unsets and resets', async () => {
    expect((await config('list')).stdout).toContain('No saved settings');
    await config('set city New York');
    await config('set madhab HANAFI');
    expect((await config('get city')).stdout).toBe('New York\n');
    expect((await config('list')).stdout).toBe('city = New York\nmadhab = hanafi\n');
    await config('unset madhab');
    expect((await config('get madhab')).code).toBe(4);
    expect((await config('reset')).code).toBe(0);
    expect(readdirSync(configDir)).toEqual([]);
    expect((await config('path')).stdout).toBe(`${file}\n`);
  });

  it('accepts every documented setting', async () => {
    const values = {
      latitude: '-33.8',
      longitude: '151.2',
      timezone: 'Australia/Sydney',
      madhab: 'shafi',
      method: 'MWL',
      'high-latitude': 'seventh',
      format: '24h',
      language: 'en',
      translator: 'luqman',
    };
    for (const [key, value] of Object.entries(values)) {
      expect((await config(`set ${key} ${value}`)).code, key).toBe(0);
    }
    const saved = JSON.parse((await config('list --json')).stdout) as object;
    expect(Object.keys(saved)).toEqual(Object.keys(values));
  });

  it('prints JSON for every subcommand', async () => {
    const parse = async (argv: string) =>
      JSON.parse((await config(`${argv} --json`)).stdout) as unknown;
    expect(await parse('set format 24h')).toEqual({ format: '24h' });
    expect(await parse('get format')).toEqual({ format: '24h' });
    expect(await parse('unset format')).toEqual({ format: null });
    expect(await parse('path')).toEqual({ path: file });
    expect(await parse('reset')).toEqual({});
  });

  it('drops details of the previous place when the city changes', async () => {
    await config('set city Karachi');
    await config('set timezone Asia/Karachi');
    const { stderr } = await config('set city London');
    expect(stderr).toContain('Also removed timezone');
    expect((await config('list')).stdout).toBe('city = London\n');
  });

  it('rejects unknown settings and invalid values without saving', async () => {
    expect((await config('set colour red')).code).toBe(2);
    expect((await config('set format 25h')).code).toBe(2);
    expect((await config('get colour')).code).toBe(2);
    expect(readdirSync(configDir)).toEqual([]);
  });

  it('warns about a corrupt file, keeps working, and backs it up before saving', async () => {
    writeFileSync(file, '{ broken');
    const prayer = await cli('--city Lahore', { configDir });
    expect(prayer.code).toBe(0);
    expect(prayer.stderr).toContain('not valid');
    expect(readFileSync(file, 'utf8')).toBe('{ broken');

    expect((await config('set format 24h')).code).toBe(0);
    const backup = readdirSync(configDir).find((name) => name.endsWith('.bak')) ?? '';
    expect(readFileSync(path.join(configDir, backup), 'utf8')).toBe('{ broken');
  });

  it('warns about a single invalid value', async () => {
    writeFileSync(file, '{"city":"Lahore","format":"x"}');
    const { code, stderr } = await cli('', { configDir });
    expect(code).toBe(0);
    expect(stderr).toContain('invalid saved value for "format"');
  });

  it('reports a file that cannot be written', async () => {
    const blocker = path.join(configDir, 'blocker');
    writeFileSync(blocker, '');
    const { code, stderr } = await cli('config set format 24h', {
      configDir: path.join(blocker, 'x'),
    });
    expect(code).toBe(5);
    expect(stderr).toContain('Could not write');
  });
});
