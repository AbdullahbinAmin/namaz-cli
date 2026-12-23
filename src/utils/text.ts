/** True for C0/C1 control characters, which can drive a terminal. Newlines and tabs are fine. */
function isControl(code: number): boolean {
  return (code < 0x20 && code !== 0x0a && code !== 0x09) || (code >= 0x7f && code <= 0x9f);
}

/** Detects terminal control characters. A carriage return is only accepted as part of CRLF. */
export function hasUnsafeControls(text: string): boolean {
  return Array.from(text.replaceAll('\r\n', '\n')).some((char) => isControl(char.charCodeAt(0)));
}

/** For labels such as place names. Never use this on Quran content, which must stay unedited. */
export function stripControls(text: string): string {
  return Array.from(text)
    .filter((char) => !isControl(char.charCodeAt(0)))
    .join('');
}

/** Folds case, accents and punctuation so that place names can be compared. */
export function normalizeName(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
