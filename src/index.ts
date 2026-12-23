#!/usr/bin/env node
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { homedir } from 'node:os';
import { setTimeout as sleep } from 'node:timers/promises';
import { run } from './cli.js';

// Node gives each address of a server only 250 to 500 ms to connect, which is too short for distant
// servers or slow connections. Requests still have their own overall timeout.
setDefaultAutoSelectFamilyAttemptTimeout(2_000);

const controller = new AbortController();
process.once('SIGINT', () => {
  controller.abort();
});

// A reader such as `head` may close the pipe early. That is not an error.
process.stdout.on('error', (error: NodeJS.ErrnoException) => {
  if (error.code === 'EPIPE') process.exit(0);
  throw error;
});

process.exitCode = await run({
  argv: process.argv.slice(2),
  env: process.env,
  platform: process.platform,
  homedir: homedir(),
  stdout: process.stdout,
  stderr: process.stderr,
  fetch: globalThis.fetch,
  now: () => new Date(),
  sleep: async (milliseconds) => {
    await sleep(milliseconds);
  },
  signal: controller.signal,
});
