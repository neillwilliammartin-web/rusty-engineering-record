import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, relative, sep } from 'node:path';

const excluded = new Set([
  'tests/replay/actual-runtime-24-hour.test.js',
  'tests/replay/thirty-day-content-selection.test.js',
  'tests/replay/thirty-day-workload.test.js',
  'tests/replay/sixty-day-content-selection.test.js',
  'tests/replay/sixty-day-post-writing.test.js'
]);

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...await collect(path));
      continue;
    }
    if (!/\.test\.(?:js|mjs|cjs)$/.test(entry.name)) continue;
    const portablePath = relative(process.cwd(), path).split(sep).join('/');
    if (!excluded.has(portablePath)) files.push(portablePath);
  }
  return files;
}

const files = (await collect('tests')).sort();
if (files.length === 0) throw new Error('No test files were found.');
const result = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);

// Run the real Worker runtime locally with persistent local D1. The proof
// binds only to loopback and never deploys or contacts a remote Cloudflare
// resource. Keeping it in the standard test command prevents a separate,
// mutable release-workflow hook.
const runtimeProof = spawnSync(process.execPath, ['scripts/run-isolated-workerd-proof.mjs'], { stdio: 'inherit' });
if (runtimeProof.error) throw runtimeProof.error;
process.exit(runtimeProof.status ?? 1);
