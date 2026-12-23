// Packs the project, checks what would be published, then installs and runs the tarball in a
// clean directory. Run it with "npm run test:package".
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const npmCli = process.env.npm_execpath;
assert(npmCli, 'Run this script with "npm run test:package"');
const npm = (args, cwd) =>
  execFileSync(process.execPath, [npmCli, ...args], { cwd, encoding: 'utf8' });

const { version } = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const workspace = mkdtempSync(path.join(tmpdir(), 'namaz-cli-package-'));

try {
  // The build has already run, so lifecycle scripts are skipped to keep stdout pure JSON.
  const [packed] = Object.values(
    JSON.parse(npm(['pack', '--json', '--ignore-scripts', '--pack-destination', workspace], root)),
  );
  const files = packed.files.map((file) => file.path);
  const allowed = /^(dist\/.+\.js|package\.json|README\.md|CHANGELOG\.md|LICENSE)$/;
  assert.deepEqual(
    files.filter((file) => !allowed.test(file)),
    [],
    'unexpected files in the package',
  );
  for (const required of ['dist/index.js', 'package.json', 'README.md', 'LICENSE']) {
    assert(files.includes(required), `${required} is missing from the package`);
  }
  assert(packed.unpackedSize < 200_000, `package is too large: ${packed.unpackedSize} bytes`);

  writeFileSync(path.join(workspace, 'package.json'), '{"private":true}');
  npm(['install', '--no-audit', '--no-fund', path.join(workspace, packed.filename)], workspace);

  const windows = process.platform === 'win32';
  const run = (binary, ...args) => {
    const command = path.join(
      workspace,
      'node_modules',
      '.bin',
      windows ? `${binary}.cmd` : binary,
    );
    const { status, stdout, stderr } = spawnSync(windows ? `"${command}"` : command, args, {
      encoding: 'utf8',
      shell: windows,
      env: { ...process.env, NAMAZ_CONFIG_DIR: path.join(workspace, 'config') },
    });
    assert.equal(status, 0, `${binary} ${args.join(' ')} failed: ${stderr}`);
    return stdout;
  };

  for (const binary of ['namaz-cli', 'namaz']) {
    assert.equal(run(binary, '--version').trim(), version);
    for (const madhab of ['hanafi', 'shafi']) {
      const report = JSON.parse(run(binary, madhab, '--city', 'Lahore', '--json'));
      assert.equal(report.madhab, madhab);
      assert.match(report.times.fajr.time, /^\d{2}:\d{2}$/);
    }
  }
  run('namaz-cli', 'config', 'set', 'format', '24h');
  assert.equal(run('namaz-cli', 'config', 'get', 'format').trim(), '24h');

  console.log(
    `Package OK: ${files.length} files, ${packed.size} bytes packed, ${packed.unpackedSize} bytes unpacked`,
  );
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
