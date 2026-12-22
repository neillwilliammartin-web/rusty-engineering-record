import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const baselinePath = resolve(process.argv[2] ?? '');
const outputPath = resolve(process.argv[3] ?? 'profile/LONDON-TIME-BENCHMARK.md');
if (!process.argv[2]) throw new Error('Pass the exact release-baseline module path as the first argument.');

const baselineModule = await import(pathToFileURL(baselinePath).href);
const candidateModule = await import(pathToFileURL(resolve('src/domain/time.js')).href);
for (const [name, module] of [['baseline', baselineModule], ['candidate', candidateModule]]) {
  if (typeof module.getLondonDate !== 'function' || typeof module.getUtcInstantForLondonSlot !== 'function') {
    throw new Error(name + ' module is missing the London time functions.');
  }
}

const start = Date.UTC(2026, 0, 1);
const dayMs = 24 * 60 * 60 * 1000;
const hours = [9, 12, 14, 18, 21];
const cases = [];
for (let day = 0; day < 365; day += 1) {
  const localDate = new Date(start + day * dayMs).toISOString().slice(0, 10);
  for (const hour of hours) cases.push({ localDate, hour });
}

function runWorkload(module) {
  const output = [];
  for (const item of cases) {
    const slot = module.getUtcInstantForLondonSlot(item.localDate, item.hour, 0);
    if (!slot || slot.ok !== true || typeof slot.utcIso !== 'string') {
      throw new Error('Slot conversion failed for ' + item.localDate + ' at ' + item.hour + ':00.');
    }
    output.push([slot.utcIso, module.getLondonDate(slot.utcIso)]);
  }
  return output;
}

const baselineResult = runWorkload(baselineModule);
const candidateResult = runWorkload(candidateModule);
assert.deepEqual(candidateResult, baselineResult, 'Candidate changed a London slot or local-date result.');

const WARMUP_ROUNDS = 1;
const MEASURED_ROUNDS = 5;
const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
for (let round = 0; round < WARMUP_ROUNDS; round += 1) {
  runWorkload(baselineModule);
  runWorkload(candidateModule);
}

const samples = { baseline: [], candidate: [] };
for (let round = 0; round < MEASURED_ROUNDS; round += 1) {
  const order = round % 2 === 0
    ? [['baseline', baselineModule], ['candidate', candidateModule]]
    : [['candidate', candidateModule], ['baseline', baselineModule]];
  for (const [name, module] of order) {
    const started = performance.now();
    runWorkload(module);
    samples[name].push(performance.now() - started);
  }
}

const baselineMedian = median(samples.baseline);
const candidateMedian = median(samples.candidate);
const reductionPercent = (1 - candidateMedian / baselineMedian) * 100;
const MINIMUM_REDUCTION_PERCENT = 5;
const passed = reductionPercent >= MINIMUM_REDUCTION_PERCENT;
const format = value => value.toFixed(3) + ' ms per 1,825 conversions';
const lines = [
  '# Matched modern London-time CPU benchmark',
  '',
  'This offline benchmark compares the exact release-baseline module with the candidate over every date in 2026 and five normal London posting slots (09:00, 12:00, 14:00, 18:00 and 21:00). It exercises modern UK daylight-saving rules and does not benchmark legacy fallback dates.',
  '',
  '- Result equality: **PASS** — all ' + cases.length + ' slot and local-date results matched exactly.',
  '- Warm-up: ' + WARMUP_ROUNDS + ' full workload per version.',
  '- Measurement: ' + MEASURED_ROUNDS + ' alternating rounds per version.',
  '- Baseline median: **' + format(baselineMedian) + '**.',
  '- Candidate median: **' + format(candidateMedian) + '**.',
  '- Candidate reduction: **' + reductionPercent.toFixed(1) + '%**.',
  '- Minimum useful reduction: ' + MINIMUM_REDUCTION_PERCENT + '%.',
  '- Benchmark result: **' + (passed ? 'PASS' : 'FAIL') + '**.',
  '',
  'Per-round baseline: ' + samples.baseline.map(format).join(', ') + '.',
  '',
  'Per-round candidate: ' + samples.candidate.map(format).join(', ') + '.',
  '',
  'A PASS supports this isolated modern London-time workload only. It is not a Cloudflare CPU measurement and does not prove production Cron CPU compliance.'
];
writeFileSync(outputPath, lines.join('\n') + '\n', 'utf8');
process.stdout.write(lines.join('\n') + '\n');
if (!passed) process.exitCode = 1;
