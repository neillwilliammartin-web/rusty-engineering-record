import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMoltbookVerificationHandler } from '../../src/platform/moltbook-verification.js';

const archive = JSON.parse(readFileSync(
  new URL('../fixtures/verification-retired-failure-patterns.sanitized.json', import.meta.url),
  'utf8'
));

const sourceArchive = JSON.parse(readFileSync(
  new URL('../fixtures/verification-retired-challenges.sanitized.json', import.meta.url),
  'utf8'
));

const diagnosticPatternByReason = Object.freeze({
  'force-total-direction-unknown': 'force-total-direction-unknown',
  'ambiguous-total-only': 'ambiguous-total-only',
  'too-few-unambiguous-operands': 'too-few-unambiguous-operands',
  'preflight-conflicting-operation-wording': 'preflight-conflicting-operation-wording',
  'verification-regression-failed': 'verification-regression-failed',
  'operation-not-recognised': 'operation-not-recognised',
  'Incorrect answer': 'server-rejected-answer',
  'diagnostic-not-recorded': 'diagnostic-not-recorded'
});

const forbiddenFields = new Set([
  'challengeText', 'verificationCode', 'submittedAnswer', 'answerKey',
  'operands', 'contentId', 'expiresAt', 'rawPuzzle'
]);

for (const record of archive.records) {
  test(`retired verification ${record.caseId} is individually held without a blind submission`, async () => {
    assert.equal(record.safeExpectedAction, 'hold-no-submit');
    assert.ok(record.diagnosticPattern);
    assert.ok(record.patternTags.length > 0);
    assert.equal(Object.keys(record).some((key) => forbiddenFields.has(key)), false);

    let solverCalls = 0;
    let submitCalls = 0;
    const handler = createMoltbookVerificationHandler({
      apiKey: 'test-only-not-a-real-key',
      clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
      solveChallenge: async () => {
        solverCalls += 1;
        // The retired record is deliberately redacted. No answer may be guessed.
        return null;
      },
      fetchImpl: async () => {
        submitCalls += 1;
        throw new Error('A redacted retired case must never be submitted');
      }
    });

    const outcome = await handler({
      success: true,
      data: {
        verification: {
          verification_code: `moltbook_verify_sanitised_${record.caseId}`,
          challenge_text: `[REDACTED RETIRED CASE ${record.caseId}; pattern ${record.diagnosticPattern}]`,
          expires_at: '2026-12-10T00:00:00.000Z'
        }
      }
    });

    assert.equal(outcome.status, 'quarantined', record.caseId);
    assert.equal(solverCalls, 4, `${record.caseId}: independent checks plus one bounded correction each must run`);
    assert.equal(submitCalls, 0, `${record.caseId}: no answer may be sent`);
  });
}

test('the retired archive is complete and contains no sensitive challenge material', () => {
  assert.equal(archive.sourceRecordCount, 45);
  assert.equal(archive.records.length, 45);
  assert.equal(new Set(archive.records.map((record) => record.caseId)).size, 45);
  assert.equal(sourceArchive.records.length, 45);
  const sourceById = new Map(sourceArchive.records.map((record) => [record.caseId, record]));
  for (const record of archive.records) {
    const source = sourceById.get(record.caseId);
    assert.ok(source, `${record.caseId}: source diagnostic must exist`);
    assert.equal(record.failureCategory, source.failureCategory, `${record.caseId}: source category mapping`);
    assert.equal(record.diagnosticPattern, diagnosticPatternByReason[source.diagnosticReason], `${record.caseId}: diagnostic pattern mapping`);
    assert.match(record.caseId, /^RVF-\d{3}$/u);
    assert.equal(record.safeExpectedAction, 'hold-no-submit');
    assert.equal(Object.keys(record).some((key) => forbiddenFields.has(key)), false);
  }
});
