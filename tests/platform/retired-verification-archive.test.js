import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMoltbookVerificationHandler } from '../../src/platform/moltbook-verification.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/verification-retired-challenges.sanitized.json', import.meta.url), 'utf8'));
const baseVerification = {
  verification_code: 'moltbook_verify_archive_test_1234',
  expires_at: '2026-12-09T08:10:00.000Z'
};

test('retired archive contains 45 individually identifiable, safely sanitised records', () => {
  assert.equal(fixture.sourceRecordCount, 45);
  assert.equal(fixture.records.length, 45);
  assert.equal(new Set(fixture.records.map((x) => x.caseId)).size, 45);
  assert.deepEqual(
    Object.fromEntries(['verification-failure', 'operation-not-recognised', 'incorrect-answer', 'unclassified']
      .map((category) => [category, fixture.records.filter((x) => x.failureCategory === category).length])),
    { 'verification-failure': 33, 'operation-not-recognised': 3, 'incorrect-answer': 5, 'unclassified': 4 }
  );
  for (const record of fixture.records) {
    assert.ok(record.caseId);
    assert.ok(record.failureCategory);
    assert.ok(record.diagnosticReason);
    assert.equal(Object.keys(record).some((key) => [
      'verificationCode', 'contentId', 'submittedAnswer', 'answerKey',
      'operands', 'allOperands', 'expiresAt', 'rawPuzzle'
    ].includes(key)), false);
  }
});

for (const record of fixture.records) {
  test(record.caseId + ': archived challenge is passed through both independent safety checks and never blindly submitted', async () => {
    let solverCalls = 0;
    let publicSubmissions = 0;
    const hasChallenge = record.challengeText.trim().length >= 12;
    const handler = createMoltbookVerificationHandler({
      apiKey: 'offline-test-only',
      clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
      solveChallenge: async (challengeText, { pass } = {}) => {
        solverCalls += 1;
        assert.equal(challengeText, record.challengeText);
        assert.equal(pass, solverCalls);
        // Simulate an AI response that cannot prove a safe interpretation.
        // The production handler must refuse to submit this result.
        return null;
      },
      fetchImpl: async () => {
        publicSubmissions += 1;
        throw new Error('Archive tests must never submit a verification answer');
      }
    });

    const outcome = await handler({
      success: true,
      data: {
        verification: {
          ...baseVerification,
          challenge_text: record.challengeText
        }
      }
    });

    assert.equal(outcome.status, 'quarantined', record.caseId);
    assert.equal(outcome.verified, false, record.caseId);
    assert.equal(solverCalls, hasChallenge &&
      !['operand-dimensions-conflict', 'force-direction-ambiguous'].includes(outcome.reason) ? 4 : 0, record.caseId);
    assert.equal(publicSubmissions, 0, record.caseId);
  });
}
