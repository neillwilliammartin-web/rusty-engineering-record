import test from 'node:test';
import assert from 'node:assert/strict';
import { runOfflineQualityBenchmarks } from '../../src/testing/offline-quality-benchmarks.js';

test('offline release benchmark reaches its deterministic 100 percent first-pass targets without calling Cloudflare or an AI', async () => {
  const result = await runOfflineQualityBenchmarks();
  assert.equal(result.arithmeticChallengeBenchmark.attempts, 10);
  assert.equal(result.arithmeticChallengeBenchmark.passed, 10, JSON.stringify(result.arithmeticChallengeBenchmark.failures));
  assert.equal(result.arithmeticChallengeBenchmark.failed, 0);
  assert.equal(result.arithmeticChallengeBenchmark.passed, 10);
  assert.equal(result.arithmeticChallengeBenchmark.meetsTarget, true);
  assert.equal(result.communityCommentDraftBenchmark.attempts, 100);
  assert.ok(result.communityCommentDraftBenchmark.passed === 100, JSON.stringify(result.communityCommentDraftBenchmark.failures));
  assert.equal(result.communityCommentDraftBenchmark.meetsTarget, true);
  assert.equal(result.postDraftBenchmark.attempts, 10);
  assert.equal(result.postDraftBenchmark.passed, 10, JSON.stringify(result.postDraftBenchmark.failures));
  assert.equal(result.postDraftBenchmark.meetsTarget, true);
  assert.equal(result.notificationReplyDraftBenchmark.attempts, 100);
  assert.ok(result.notificationReplyDraftBenchmark.passed >= 99, JSON.stringify(result.notificationReplyDraftBenchmark.failures));
  assert.equal(result.notificationReplyDraftBenchmark.meetsTarget, true);
  assert.equal(result.allMeetTarget, true);
});
