import { randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { Runtime, SettingKey, Settings } from '../types.js';
import { AppError } from '../utils/errors.js';
import { isRecord } from '../utils/text.js';
import { parseSettings, SETTINGS, SETTING_KEYS } from './settings.js';

export function configPath({ env, platform, homedir }: Runtime): string {
  const paths = platform === 'win32' ? path.win32 : path.posix;
  const directory = (): string => {
    if (platform === 'win32') {
      return paths.join(env.APPDATA ?? paths.join(homedir, 'AppData', 'Roaming'), 'namaz-cli');
    }
    if (platform === 'darwin')
      return paths.join(homedir, 'Library', 'Application Support', 'namaz-cli');
    const xdg = env.XDG_CONFIG_HOME;
    // The XDG specification says relative paths must be ignored.
    return paths.join(xdg?.startsWith('/') ? xdg : paths.join(homedir, '.config'), 'namaz-cli');
  };
  const override = env.NAMAZ_CONFIG_DIR;
  return paths.join(
    override === undefined || override === '' ? directory() : override,
    'config.json',
  );
}

function errorCode(error: unknown): string {
  return isRecord(error) && typeof error.code === 'string' ? error.code : 'unknown';
}

export interface SavedConfig {
  readonly settings: Partial<Settings>;
  /** The file exists but could not be understood. */
  readonly corrupt: boolean;
  /** Settings whose saved value is no longer valid. */
  readonly invalid: readonly SettingKey[];
}

export async function loadConfig(file: string): Promise<SavedConfig> {
  let content: string;
  try {
    content = await readFile(file, 'utf8');
  } catch (error) {
    return { settings: {}, corrupt: errorCode(error) !== 'ENOENT', invalid: [] };
  }
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch {
    data = null;
  }
  if (!isRecord(data)) return { settings: {}, corrupt: true, invalid: [] };

  const raw: Partial<Record<SettingKey, string>> = {};
  for (const key of SETTING_KEYS) {
    const value = data[SETTINGS[key].name];
    if (value !== undefined) {
      raw[key] = typeof value === 'string' || typeof value === 'number' ? String(value) : '';
    }
  }
  const invalid: SettingKey[] = [];
  const settings = parseSettings(raw, (key) => invalid.push(key));
  return { settings, corrupt: false, invalid };
}

/** Writes to a temporary file and renames it, so a crash never leaves a half-written config. */
export async function saveConfig(file: string, settings: Partial<Settings>): Promise<void> {
  const data = Object.fromEntries(
    SETTING_KEYS.flatMap((key) =>
      settings[key] === undefined ? [] : [[SETTINGS[key].name, settings[key]]],
    ),
  );
  try {
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 });
    // Follow a symlinked config file instead of replacing the link.
    const target = await realpath(file).catch(() => file);
    const temporary = `${target}.${randomUUID()}.tmp`;
    try {
      await writeFile(temporary, `${JSON.stringify(data, null, 2)}\n`, { mode: 0o600 });
      await rename(temporary, target);
    } finally {
      await rm(temporary, { force: true });
    }
  } catch (error) {
    throw new AppError('config', 'error.configWrite', { path: file, reason: errorCode(error) });
  }
}

/** Moves an unreadable config aside so that saving new settings does not destroy it. */
export async function backupCorruptConfig(file: string): Promise<string> {
  const backup = `${file}.${Date.now()}.bak`;
  try {
    await rename(file, backup);
  } catch (error) {
    throw new AppError('config', 'error.configWrite', { path: file, reason: errorCode(error) });
  }
  return backup;
}

export async function deleteConfig(file: string): Promise<void> {
  try {
    await rm(file, { force: true });
  } catch (error) {
    throw new AppError('config', 'error.configWrite', { path: file, reason: errorCode(error) });
  }
}
