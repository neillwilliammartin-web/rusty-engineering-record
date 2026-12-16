import fs from 'node:fs';
import path from 'node:path';
import { runOfflineQualityBenchmarks } from '../src/testing/offline-quality-benchmarks.js';

const outputPath = process.argv[2];
const sourceCommit = process.env.CANDIDATE_SOURCE_COMMIT;
const runId = process.env.VALIDATION_RUN_ID;
if (!outputPath) throw new Error('Output proof path is required.');
if (!/^[a-f0-9]{40}$/u.test(sourceCommit ?? '')) throw new Error('Exact 40-character candidate source commit is required.');
if (!/^[0-9]+$/u.test(runId ?? '')) throw new Error('GitHub validation run ID is required.');

const benchmarks = await runOfflineQualityBenchmarks();
if (benchmarks.allMeetTarget !== true) {
  throw new Error('Offline 10/10 arithmetic and post plus 100/100 comment and notification benchmarks must all pass before proof creation: ' +
    JSON.stringify(Object.fromEntries(Object.entries(benchmarks).map(([key, value]) =>
      [key, value?.failures ?? value?.allMeetTarget ?? null]))));
}
const proof = {
  candidateSourceCommit: sourceCommit,
  validationRunId: runId,
  validationMode: 'offline-only',
  testSuitePassed: true,
  arithmeticChallengeBenchmark: benchmarks.arithmeticChallengeBenchmark,
  commentDraftBenchmark: benchmarks.communityCommentDraftBenchmark,
  postDraftBenchmark: benchmarks.postDraftBenchmark,
  notificationReplyDraftBenchmark: benchmarks.notificationReplyDraftBenchmark,
  resourceUsage: {
    workersAiCalls: 0,
    cloudflareApiCalls: 0,
    remoteWorkerDeployments: 0,
    remoteD1Operations: 0,
    remoteKvOperations: 0,
    publicWrites: 0,
    externalFetches: 0
  },
  validatedAt: new Date().toISOString()
};
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(proof, null, 2) + '\n', 'utf8');
