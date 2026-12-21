import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { ideaCards } from '../src/content/idea-cards.js';

const baselinePath = resolve(process.argv[2] ?? '');
const outputPath = resolve(process.argv[3] ?? 'profile/IDEA-BANK-NORMALISATION-BENCHMARK.md');
if (!process.argv[2]) throw new Error('Pass the release-baseline module path as the first argument.');

const baselineModule = await import(pathToFileURL(baselinePath).href);
const candidateModule = await import(pathToFileURL(resolve('src/content/idea-bank.js')).href);
const baselineSelect = baselineModule.selectFreshIdea;
const candidateSelect = candidateModule.selectFreshIdea;
if (typeof baselineSelect !== 'function' || typeof candidateSelect !== 'function') {
  throw new Error('Both modules must export selectFreshIdea.');
}

const history = ideaCards.slice(0, 120).map(card => ({
  cardId: 'history-' + card.id,
  creativeFingerprint: {
    premise: card.premise,
    angle: card.angle,
    jokeMechanism: card.jokeMechanism,
    openingPattern: card.openingPattern,
    structure: card.structure,
    category: card.category,
    topics: card.topics,
    vocabularyTags: card.vocabularyTags
  }
}));
const options = { maximumSimilarity: 0.64, similarityHistoryLimit: 5000, categoryHistoryLimit: 20, categoryCooldown: 5 };
const baselineResult = baselineSelect(ideaCards, history, options);
const candidateResult = candidateSelect(ideaCards, history, options);
assert.deepEqual(candidateResult, baselineResult, 'Candidate changed idea selection or repetition score.');

const WARMUP_ITERATIONS = 20;
const MEASURED_ITERATIONS = 50;
const ROUNDS = 7;
let checksum = 0;
for (let index = 0; index < WARMUP_ITERATIONS; index += 1) {
  checksum += Number(Boolean(baselineSelect(ideaCards, history, options)));
  checksum += Number(Boolean(candidateSelect(ideaCards, history, options)));
}

const samples = { baseline: [], candidate: [] };
const measure = fn => {
  const start = performance.now();
  for (let index = 0; index < MEASURED_ITERATIONS; index += 1) {
    const result = fn(ideaCards, history, options);
    checksum += Number(Boolean(result)) + Number(result?.repetitionScore ?? 0);
  }
  return (performance.now() - start) / MEASURED_ITERATIONS;
};

for (let round = 0; round < ROUNDS; round += 1) {
  const order = round % 2 === 0
    ? [['baseline', baselineSelect], ['candidate', candidateSelect]]
    : [['candidate', candidateSelect], ['baseline', baselineSelect]];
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
  '# Matched idea-bank normalisation CPU benchmark',
  '',
  'This offline benchmark runs the same 460-card idea bank and 120-entry retained-history sample through the exact release baseline and candidate. It does not run a heartbeat, publish content, solve a challenge or use Cloudflare resources.',
  '',
  '- Result equality: **PASS** — baseline and candidate selected the same card with the same repetition score.',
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
  'A PASS is evidence of a repeatable improvement for this isolated idea-selection workload only. It does not prove that production Cron CPU overruns are solved.'
];
writeFileSync(outputPath, lines.join('\n') + '\n', 'utf8');
process.stdout.write(lines.join('\n') + '\n');
if (!passed) process.exitCode = 1;
