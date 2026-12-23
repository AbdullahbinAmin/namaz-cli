import type { Theme } from './theme.js';

export interface LayoutOptions {
  readonly theme: Theme;
  readonly rtl: boolean;
  /** Terminal width, or null when the output is not a terminal. */
  readonly columns: number | null;
}

export interface Row {
  readonly label: string;
  readonly value: string;
  readonly highlight?: boolean;
}

const BOX_WIDTH = 45;
const LABEL_WIDTH = 14;

function center(text: string, width: number): string {
  const left = Math.floor((width - text.length) / 2);
  return ' '.repeat(left) + text + ' '.repeat(width - text.length - left);
}

/**
 * Boxed on terminals that are wide enough. Right-to-left text is never boxed, because terminals
 * that reorder it would push the right-hand border out of place.
 */
export function renderHeader(title: string, tagline: string, options: LayoutOptions): string[] {
  const { theme, rtl, columns } = options;
  if (rtl || columns === null || columns < BOX_WIDTH) {
    return [theme.bold(theme.emerald(title)), tagline];
  }
  const inner = BOX_WIDTH - 2;
  const side = theme.emerald('│');
  return [
    theme.emerald(`╭${'─'.repeat(inner)}╮`),
    side + theme.bold(theme.emerald(center(title, inner))) + side,
    side + theme.teal(center(tagline, inner)) + side,
    theme.emerald(`╰${'─'.repeat(inner)}╯`),
  ];
}

/** Aligned columns, or "label: value" where alignment would not survive. */
export function renderRows(rows: readonly Row[], { theme, rtl, columns }: LayoutOptions): string[] {
  const compact = columns !== null && columns < 36;
  return rows.map(({ label, value, highlight = false }) => {
    if (rtl || compact) return highlight ? theme.bold(`${label}: ${value}`) : `${label}: ${value}`;
    const padded = label.padEnd(LABEL_WIDTH);
    return highlight
      ? `  ${theme.bold(theme.emerald(padded + value))}`
      : `  ${theme.muted(padded)}${value}`;
  });
}

export function renderDivider({ theme, rtl, columns }: LayoutOptions): string {
  if (rtl) return '';
  const width = Math.min(BOX_WIDTH - 4, (columns ?? BOX_WIDTH) - 4);
  return `  ${theme.muted('─'.repeat(Math.max(width, 8)))}`;
}
