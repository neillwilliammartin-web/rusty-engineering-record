import test from 'node:test';
import assert from 'node:assert/strict';
import {
  summarizeCpuProfile,
  buildCpuProfileSummary,
  formatCpuProfileSummary
} from '../scripts/summarize-cpu-profiles.mjs';

const profile = {
  nodes: [
    { id: 1, callFrame: { functionName: 'boundedMemo', url: 'file:///repo/src/platform/moltbook-verification.js', lineNumber: 312 } },
    { id: 2, callFrame: { functionName: 'normalizeEvidence', url: 'file:///repo/src/platform/moltbook-verification.js', lineNumber: 334 } },
    { id: 3, callFrame: { functionName: '(idle)', url: '', lineNumber: -1 } },
    { id: 4, callFrame: { functionName: 'fakeD1', url: 'file:///repo/tests/helpers/d1.js', lineNumber: 21 } }
  ],
  samples: [1, 2, 3, 4],
  timeDeltas: [500, 200, 5_000, 100]
};

test('CPU profile summary counts active samples and ignores idle time for hotspot ranking', () => {
  const result = summarizeCpuProfile(profile, 'verification/CPU.cpuprofile');
  assert.equal(result.group, 'verification');
  assert.equal(result.totalSampleUs, 5_800);
  assert.equal(result.activeSampleUs, 800);
  assert.deepEqual(result.topApplicationFunctions.map(item => item.functionName), [
    'boundedMemo', 'normalizeEvidence'
  ]);
  assert.equal(result.topApplicationFunctions[0].selfUs, 500);
  assert.equal(result.topApplicationFunctions[0].line, 313);
});

test('combined CPU summary explains that offline test hotspots are not production root cause', () => {
  const summary = buildCpuProfileSummary([{ profile, fileName: 'verification/CPU.cpuprofile' }]);
  const markdown = formatCpuProfileSummary(summary);
  assert.equal(summary.profileCount, 1);
  assert.match(markdown, /isolated unit tests/u);
  assert.match(markdown, /do not measure Cloudflare CPU time/u);
  assert.match(markdown, /boundedMemo/u);
  assert.match(markdown, /not a production root-cause finding/u);
  assert.match(markdown, /Active sampled time excluding idle/u);
});
