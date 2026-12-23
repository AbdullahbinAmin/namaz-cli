import type { OutputStream, Runtime } from '../types.js';

const CODES = {
  bold: ['1', '22'],
  muted: ['90', '39'],
  emerald: ['38;5;35', '39'],
  teal: ['38;5;37', '39'],
  amber: ['33', '39'],
  red: ['31', '39'],
} as const;

export type Theme = Readonly<Record<keyof typeof CODES, (text: string) => string>>;

/** NO_COLOR and --no-color always win; FORCE_COLOR enables color for piped output. */
export function shouldUseColor(
  env: Runtime['env'],
  stream: OutputStream,
  disabledByFlag: boolean,
): boolean {
  if (disabledByFlag || (env.NO_COLOR ?? '') !== '') return false;
  const force = env.FORCE_COLOR;
  if (force !== undefined && force !== '') return force !== '0' && force !== 'false';
  return stream.isTTY === true && env.TERM !== 'dumb';
}

export function createTheme(enabled: boolean): Theme {
  const style =
    ([open, close]: readonly [string, string]) =>
    (text: string) =>
      enabled ? `\u001b[${open}m${text}\u001b[${close}m` : text;
  return {
    bold: style(CODES.bold),
    muted: style(CODES.muted),
    emerald: style(CODES.emerald),
    teal: style(CODES.teal),
    amber: style(CODES.amber),
    red: style(CODES.red),
  };
}
