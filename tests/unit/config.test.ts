import { mkdtemp, readdir, readFile, stat, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { parseSetting, parseSettings, readEnvironment } from '../../src/config/settings.js';
import { configPath, loadConfig, saveConfig } from '../../src/config/store.js';
import { mergeLocation } from '../../src/services/location.service.js';
import { createHarness } from '../helpers/runtime.js';

describe('parseSetting', () => {
  it('accepts values regardless of case and punctuation', () => {
    expect(parseSetting('method', 'karachi')).toBe('Karachi');
    expect(parseSetting('method', 'umm al-qura')).toBe('UmmAlQura');
    expect(parseSetting('method', 'MuslimWorldLeague')).toBe('MWL');
    expect(parseSetting('translator', 'urdu_luqman')).toBe('luqman');
    expect(parseSetting('madhab', 'HANAFI')).toBe('hanafi');
  });

  it.each([
    ['latitude', '90.1'],
    ['latitude', 'abc'],
    ['latitude', ''],
    ['latitude', '1e1'],
    ['longitude', '-181'],
    ['longitude', 'Infinity'],
    ['timezone', 'PST8'],
    ['madhab', 'maliki'],
    ['format', '13h'],
    ['language', 'fr'],
    ['city', '   '],
  ] as const)('rejects %s = "%s"', (key, value) => {
    expect(() => parseSetting(key, value)).toThrow();
  });

  it('accepts coordinate limits', () => {
    expect(parseSetting('latitude', '-90')).toBe(-90);
    expect(parseSetting('longitude', '180')).toBe(180);
  });

  it('reads the environment and ignores empty variables', () => {
    expect(readEnvironment({ NAMAZ_CITY: 'Lahore', NAMAZ_METHOD: '', OTHER: 'x' })).toEqual({
      city: 'Lahore',
    });
  });

  it('collects invalid values when asked to', () => {
    const invalid: string[] = [];
    const parsed = parseSettings({ city: 'Lahore', format: 'x' }, (key) => invalid.push(key));
    expect(parsed).toEqual({ city: 'Lahore' });
    expect(invalid).toEqual(['format']);
  });
});

describe('configPath', () => {
  const at = (platform: NodeJS.Platform, env: Record<string, string>, homedir: string) =>
    configPath({ ...createHarness().runtime, platform, env, homedir });

  it('follows each platform', () => {
    expect(at('linux', {}, '/home/a')).toBe('/home/a/.config/namaz-cli/config.json');
    expect(at('linux', { XDG_CONFIG_HOME: '/x' }, '/home/a')).toBe('/x/namaz-cli/config.json');
    expect(at('linux', { XDG_CONFIG_HOME: 'rel' }, '/home/a')).toBe(
      '/home/a/.config/namaz-cli/config.json',
    );
    expect(at('darwin', {}, '/Users/a')).toBe(
      '/Users/a/Library/Application Support/namaz-cli/config.json',
    );
    expect(at('win32', { APPDATA: 'C:\\R' }, 'C:\\U')).toBe('C:\\R\\namaz-cli\\config.json');
    expect(at('win32', {}, 'C:\\U')).toBe('C:\\U\\AppData\\Roaming\\namaz-cli\\config.json');
  });
});

describe('config file', () => {
  let directory: string;
  let file: string;
  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'namaz-cli-store-'));
    file = path.join(directory, 'nested', 'config.json');
  });

  it('round-trips settings and leaves no temporary files', async () => {
    const settings = { city: 'Lahore', latitude: -1.5, highLatitude: 'seventh' } as const;
    await saveConfig(file, settings);
    expect(await loadConfig(file)).toEqual({ settings, corrupt: false, invalid: [] });
    expect(JSON.parse(await readFile(file, 'utf8'))).toHaveProperty('high-latitude', 'seventh');
    expect(await readdir(path.dirname(file))).toEqual(['config.json']);
  });

  it.skipIf(process.platform === 'win32')('is private and keeps symlinks', async () => {
    const real = path.join(directory, 'real.json');
    const link = path.join(directory, 'config.json');
    await writeFile(real, '{}');
    await symlink(real, link);
    await saveConfig(link, { city: 'Lahore' });
    expect(await readFile(real, 'utf8')).toContain('Lahore');
    expect((await stat(real)).mode & 0o777).toBe(0o600);
  });

  it('treats a missing file as empty', async () => {
    expect(await loadConfig(file)).toEqual({ settings: {}, corrupt: false, invalid: [] });
  });

  it.each(['{ "city": ', '[]', 'null', '"text"'])(
    'reports corrupt content: %s',
    async (content) => {
      const target = path.join(directory, 'config.json');
      await writeFile(target, content);
      expect((await loadConfig(target)).corrupt).toBe(true);
    },
  );

  it('keeps valid settings next to invalid ones', async () => {
    const target = path.join(directory, 'config.json');
    await writeFile(target, '{"city":"Lahore","madhab":{},"latitude":999,"unknown":1}');
    const { settings, invalid } = await loadConfig(target);
    expect(settings).toEqual({ city: 'Lahore' });
    expect(invalid).toEqual(['latitude', 'madhab']);
  });
});

describe('mergeLocation', () => {
  it('does not mix a new city with a saved country, timezone or coordinates', () => {
    expect(
      mergeLocation([
        { city: 'London' },
        {},
        { country: 'Pakistan', timezone: 'Asia/Karachi', latitude: 1, longitude: 2 },
      ]),
    ).toEqual({ city: 'London' });
  });

  it('lets a flag override only the timezone or country of a saved city', () => {
    const saved = { city: 'Hyderabad', country: 'Pakistan', timezone: 'Asia/Karachi' };
    expect(mergeLocation([{ timezone: 'UTC' }, {}, saved])).toEqual({ ...saved, timezone: 'UTC' });
    expect(mergeLocation([{ country: 'India' }, {}, saved]).country).toBe('India');
  });

  it('keeps a timezone when no place is configured', () => {
    expect(mergeLocation([{ timezone: 'UTC' }, {}, {}])).toEqual({ timezone: 'UTC' });
  });
});
