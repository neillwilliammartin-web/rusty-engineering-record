import { readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { join, relative, sep } from 'node:path';

// Long-form heartbeat replays are not live acceptance evidence. Keep them out of normal CI;
// only natural :15/:45 Cron wakes and public Moltbook readback establish live behaviour.
const excluded = new Set([
  'tests/replay/actual-runtime-24-hour.test.js',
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
