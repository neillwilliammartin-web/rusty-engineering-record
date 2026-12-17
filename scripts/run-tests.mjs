import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, relative, sep } from 'node:path';

// Keep actual-runtime-24-hour.test.js in the exact-source suite: it uses a local D1 and asserts zero network calls.
// Exclude the AI-backed integrated challenge replay and long-horizon replays.
const excluded = new Set([
  'tests/replay/integrated-24-hour-workload.test.js',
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
process.exit(result.status ?? 1);
