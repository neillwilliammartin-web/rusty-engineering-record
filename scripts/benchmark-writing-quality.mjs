import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';

const baselinePath = resolve(process.argv[2] ?? '');
const outputPath = resolve(process.argv[3] ?? 'profile/WRITING-QUALITY-BENCHMARK.md');
if (!process.argv[2]) throw new Error('Pass the release-baseline module path as the first argument.');

const baselineModule = await import(pathToFileURL(baselinePath).href);
const candidateModule = await import(pathToFileURL(resolve('src/content/writing-quality-spec.js')).href);
const baselineScore = baselineModule.scoreMoltbookEditorialDraft;
const candidateScore = candidateModule.scoreMoltbookEditorialDraft;
if (typeof baselineScore !== 'function' || typeof candidateScore !== 'function') {
  throw new Error('Both modules must export scoreMoltbookEditorialDraft.');
}

const draft = 'The issue is ownership rather than another dashboard; name who checks the handover and the record stops drifting.';
const options = {
  kind: 'comment',
  premise: 'A handover process needs clear ownership rather than another dashboard.',
  seed: 'A clear owner makes the handover easier to audit.',
  recentTexts: Array.from({ length: 120 }, (_, index) =>
    'zxqv' + index + ' pldk' + index + ' rtwb' + index + ' mnfj' + index
  )
};

const baselineResult = baselineScore(draft, options);
const candidateResult = candidateScore(draft, options);
assert.deepEqual(candidateResult, baselineResult, 'Candidate changed the editorial score/result.');

const WARMUP_ITERATIONS = 40;
const MEASURED_ITERATIONS = 200;
const ROUNDS = 7;
let checksum = 0;
for (let index = 0; index < WARMUP_ITERATIONS; index += 1) {
  checksum += Number(baselineScore(draft, options).passed);
  checksum += Number(candidateScore(draft, options).passed);
}

const samples = { baseline: [], candidate: [] };
const measure = fn => {
  const start = performance.now();
  for (let index = 0; index < MEASURED_ITERATIONS; index += 1) {
    const result = fn(draft, options);
    checksum += Number(result.passed) + Number(result.scores?.originality ?? 0);
  }
  return (performance.now() - start) / MEASURED_ITERATIONS;
};

for (let round = 0; round < ROUNDS; round += 1) {
  const order = round % 2 === 0
    ? [['baseline', baselineScore], ['candidate', candidateScore]]
    : [['candidate', candidateScore], ['baseline', baselineScore]];
  for (const [name, fn] of order) samples[name].push(measure(fn));
}

const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
};
const baselineMedian = median(samples.baseline);
const candidateMedian = median(samples.candidate);
const reductionPercent = (1 - candidateMedian / baselineMedian) * 100;
const MINIMUM_REDUCTION_PERCENT = 5;
const passed = reductionPercent >= MINIMUM_REDUCTION_PERCENT;

const format = value => value.toFixed(4) + ' ms/call';
const lines = [
  '# Matched writing-quality CPU benchmark',
  '',
  'This is an offline text-processing benchmark using the same fixed draft and 120 unrelated history strings for both versions. It is not a simulated challenge, production heartbeat, Cloudflare CPU measurement or live resource test.',
  '',
  '- Result equality: **PASS** — baseline and candidate returned exactly the same score and result.',
  '- Warm-up: ' + WARMUP_ITERATIONS + ' calls per version.',
  '- Measurement: ' + ROUNDS + ' alternating rounds of ' + MEASURED_ITERATIONS + ' calls per version.',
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
  'Checksum: ' + checksum + '.',
  '',
  'A PASS is evidence of a repeatable improvement for this isolated text-scoring workload only. It does not prove that the production Cron CPU overruns are solved.'
];
writeFileSync(outputPath, lines.join('\n') + '\n', 'utf8');
process.stdout.write(lines.join('\n') + '\n');
if (!passed) process.exitCode = 1;
