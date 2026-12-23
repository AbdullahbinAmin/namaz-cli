import { findSetting, parseSetting, SETTING_KEYS, SETTINGS } from '../config/settings.js';
import { backupCorruptConfig, deleteConfig, saveConfig } from '../config/store.js';
import type { Context } from '../context.js';
import type { SettingKey, Settings } from '../types.js';
import { AppError } from '../utils/errors.js';

/** Saved values that describe the previous place, and would be wrong for a new one. */
const REPLACED_BY: Partial<Record<SettingKey, readonly SettingKey[]>> = {
  city: ['latitude', 'longitude', 'timezone'],
  latitude: ['city', 'country', 'timezone'],
  longitude: ['city', 'country', 'timezone'],
};

function savedEntries(context: Context): [string, string | number][] {
  const { settings } = context.saved;
  return SETTING_KEYS.flatMap((key) => {
    const value = settings[key];
    return value === undefined ? [] : [[SETTINGS[key].name, value]];
  });
}

async function save(context: Context, settings: Partial<Settings>): Promise<void> {
  if (context.saved.corrupt) {
    const backup = await backupCorruptConfig(context.configFile);
    context.warn(context.translator.t('config.backup', { path: backup }));
  }
  await saveConfig(context.configFile, settings);
}

export async function setConfig(context: Context, name: string, raw: string): Promise<void> {
  const { t } = context.translator;
  const key = findSetting(name);
  const value = parseSetting(key, raw);
  const previous = context.saved.settings;
  const removed =
    previous[key] === value
      ? []
      : (REPLACED_BY[key] ?? []).filter((other) => previous[other] !== undefined);
  const kept = Object.fromEntries(
    Object.entries(previous).filter(([other]) => !removed.includes(other as SettingKey)),
  );
  await save(context, { ...kept, [key]: value });

  if (context.options.json) context.printJson({ [SETTINGS[key].name]: value });
  else context.print(`${t('config.saved', { key: SETTINGS[key].name, value })}\n`);
  if (removed.length > 0) {
    const keys = removed.map((other) => SETTINGS[other].name).join(', ');
    context.warn(t('config.cleared', { keys }));
  }
}

export function getConfig(context: Context, name: string): void {
  const key = findSetting(name);
  const value = context.saved.settings[key];
  if (value === undefined) {
    throw new AppError('notFound', 'error.configNotSet', { key: SETTINGS[key].name });
  }
  if (context.options.json) context.printJson({ [SETTINGS[key].name]: value });
  else context.print(`${value}\n`);
}

export function listConfig(context: Context): void {
  const entries = savedEntries(context);
  if (context.options.json) context.printJson(Object.fromEntries(entries));
  else if (entries.length === 0) context.print(`${context.translator.t('config.empty')}\n`);
  else context.print(entries.map(([key, value]) => `${key} = ${value}\n`).join(''));
}

export async function unsetConfig(context: Context, name: string): Promise<void> {
  const key = findSetting(name);
  const kept = Object.entries(context.saved.settings).filter(([other]) => other !== key);
  await save(context, Object.fromEntries(kept));
  if (context.options.json) context.printJson({ [SETTINGS[key].name]: null });
  else context.print(`${context.translator.t('config.unset', { key: SETTINGS[key].name })}\n`);
}

export async function resetConfig(context: Context): Promise<void> {
  await deleteConfig(context.configFile);
  if (context.options.json) context.printJson({});
  else context.print(`${context.translator.t('config.reset')}\n`);
}

export function showConfigPath(context: Context): void {
  if (context.options.json) context.printJson({ path: context.configFile });
  else context.print(`${context.configFile}\n`);
}
