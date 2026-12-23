import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { run } from '../../src/cli.js';
import type { Runtime } from '../../src/types.js';

export type Handler = (url: URL, init?: RequestInit) => Response | Promise<Response>;

/** Fails the test if anything tries to use the network. */
export const noNetwork: Handler = (url) => {
  throw new Error(`Unexpected request to ${url.host}`);
};

export interface Harness {
  readonly runtime: Runtime;
  readonly requests: URL[];
  readonly delays: number[];
  readonly configDir: string;
  stdout: string;
  stderr: string;
}

export interface HarnessOptions {
  readonly argv?: readonly string[];
  readonly env?: Record<string, string>;
  readonly now?: string;
  readonly fetch?: Handler;
  readonly configDir?: string;
  readonly columns?: number;
  readonly signal?: AbortSignal;
}

export function createHarness(options: HarnessOptions = {}): Harness {
  const configDir = options.configDir ?? mkdtempSync(path.join(tmpdir(), 'namaz-cli-test-'));
  const handler = options.fetch ?? noNetwork;
  const tty = options.columns === undefined ? {} : { isTTY: true, columns: options.columns };
  const harness: Harness = {
    requests: [],
    delays: [],
    configDir,
    stdout: '',
    stderr: '',
    runtime: {
      argv: options.argv ?? [],
      env: { NAMAZ_CONFIG_DIR: configDir, ...options.env },
      platform: process.platform,
      homedir: '/home/tester',
      stdout: { write: (text) => (harness.stdout += text), ...tty },
      stderr: { write: (text) => (harness.stderr += text), ...tty },
      fetch: async (input, init) => {
        const url = new URL(input instanceof Request ? input.url : input);
        harness.requests.push(url);
        return handler(url, init);
      },
      now: () => new Date(options.now ?? '2026-12-23T05:00:00Z'),
      sleep: (milliseconds) => {
        harness.delays.push(milliseconds);
        return Promise.resolve();
      },
      signal: options.signal ?? new AbortController().signal,
    },
  };
  return harness;
}

export interface CliResult extends Harness {
  readonly code: number;
}

export async function cli(argv: string, options: HarnessOptions = {}): Promise<CliResult> {
  const harness = createHarness({ ...options, argv: argv === '' ? [] : argv.split(' ') });
  const code = await run(harness.runtime);
  return Object.assign(harness, { code });
}

export const json = (value: unknown, init?: ResponseInit) =>
  new Response(JSON.stringify(value), init);
