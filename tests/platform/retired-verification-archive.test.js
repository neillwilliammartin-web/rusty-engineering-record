import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildVerificationLearningGuidance, createMoltbookVerificationHandler } from '../../src/platform/moltbook-verification.js';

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
    assert.equal(solverCalls, hasChallenge ? 2 : 0, record.caseId);
    assert.equal(publicSubmissions, 0, record.caseId);
  });
}


test('RVF-005: a real multiplication symbol separates adjacent operands and is solved locally', async () => {
  const record = fixture.records.find(item => item.caseId === 'RVF-005');
  const submissions = [];
  let saved = null;
  const solution = {
    operandA: 19, operator: '*', operandB: 7, confidence: 1,
    aE: 'nineteen facts lOo0k, so the scientist asks: nineteen', bE: 'seven', opE: '*', qE: 'what is the product'
  };
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-only',
    clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
    saveAttempt: async value => { saved = value; return true; },
    solveChallenge: async () => solution,
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return { ok: true, status: 200, text: async () => JSON.stringify({ success: true }) };
    }
  });
  const result = await handler({
    success: true,
    data: { verification: { ...baseVerification, challenge_text: record.challengeText } }
  }, { actionId: 'retired-RVF-005', kind: record.contentType });
  assert.equal(result.status, 'verified', JSON.stringify(result));
  assert.equal(submissions.length, 1);
  assert.equal(submissions[0].answer, '133.00');
  assert.equal(Object.hasOwn(result, 'verificationAnswerSubmitted'), false);
  assert.equal(Object.hasOwn(saved, 'answerSubmitted'), false);
  assert.equal(Object.hasOwn(saved, 'verificationCode'), false);
  assert.equal(JSON.stringify(saved).includes('133'), false);
});

test('RVF-001: force total without direction remains held even when both operands are clear', async () => {
  const record = fixture.records.find(item => item.caseId === 'RVF-001');
  let submissions = 0;
  const solution = {
    operandA: 23, operator: '+', operandB: 15, confidence: 1,
    aE: 'twenty three', bE: 'fifteen',
    opE: 'total force', qE: 'what is the total force'
  };
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-only',
    clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
    solveChallenge: async () => solution,
    fetchImpl: async () => { submissions += 1; return { ok: true, status: 200, text: async () => '{"success":true}' }; }
  });
  const result = await handler({
    success: true,
    data: { verification: { ...baseVerification, challenge_text: record.challengeText } }
  });
  assert.equal(result.status, 'quarantined');
  assert.equal(result.reason, 'challenge-solution-failed-local-checks');
  assert.equal(submissions, 0);
  assert.ok(result.verificationAttempts.some(attempt => attempt.localCheckFailures.includes('force-direction-ambiguous')));
});


test('all retired failure patterns map into reusable learning guidance without stored answer keys', () => {
  const localFailureByPattern = {
    'force-total-direction-unknown': 'force-direction-ambiguous',
    'ambiguous-total-only': 'operation-symbol-or-cue-not-grounded',
    'too-few-unambiguous-operands': 'operand-or-question-evidence-not-grounded',
    'operation-not-recognised': 'operation-evidence-not-recognised',
    'preflight-conflicting-operation-wording': 'multiple-or-conflicting-operation-cues',
    'Incorrect answer': null,
    'diagnostic-not-recorded': null,
    'verification-regression-failed': null
  };
  const lessons = fixture.records.map(record => ({
    status: 'quarantined',
    reason: record.diagnosticReason === 'Incorrect answer'
      ? 'moltbook-rejected-verification'
      : record.diagnosticReason === 'diagnostic-not-recorded' ? 'diagnostic-not-recorded'
        : record.diagnosticReason === 'verification-regression-failed' ? 'verification-regression-failed'
          : 'challenge-solution-failed-local-checks',
    solverAttempts: localFailureByPattern[record.diagnosticReason]
      ? [{ localCheckFailures: [localFailureByPattern[record.diagnosticReason]] }] : []
  }));
  const guidance = lessons.map(record => buildVerificationLearningGuidance([record])).join('\\n');
  assert.match(guidance, /same or opposite direction/u);
  assert.match(guidance, /scalar magnitude gains add and losses subtract/u);
  assert.match(guidance, /operation explicitly supported/u);
  assert.match(guidance, /complete operand phrases/u);
  assert.match(guidance, /conflicting operation words/u);
  assert.match(guidance, /platform rejected a previously checked answer/u);
  assert.doesNotMatch(guidance, /answer key|submitted answer|verification code/iu);
});


test('RVF-012: an explicit speed increase inherits the one unambiguous speed unit', async () => {
  const record = fixture.records.find(item => item.caseId === 'RVF-012');
  const solution = {
    operandA: 3.5, operator: '+', operandB: 2.2, confidence: 1,
    aE: 'three point five meetters per second', bE: 'two point two',
    opE: 'booosts velawcitee by', qE: 'new speed'
  };
  let submitted;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-only',
    clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
    solveChallenge: async () => solution,
    fetchImpl: async (_url, options) => {
      submitted = JSON.parse(options.body);
      return { ok: true, status: 200, text: async () => '{"success":true}' };
    }
  });
  const result = await handler({
    success: true,
    data: { verification: { ...baseVerification, challenge_text: record.challengeText } }
  });
  assert.equal(result.status, 'verified', JSON.stringify(result));
  assert.equal(submitted.answer, '5.70');
});

test('RVF-029: speed multiplied by a stated duration answers a distance question', async () => {
  const record = fixture.records.find(item => item.caseId === 'RVF-029');
  const solution = {
    operandA: 23, operator: '*', operandB: 4, confidence: 1,
    aE: 'twenty three meters per second', bE: 'four seconds',
    opE: 'for', qE: 'how far does it travel'
  };
  let submitted;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-only',
    clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
    solveChallenge: async () => solution,
    fetchImpl: async (_url, options) => {
      submitted = JSON.parse(options.body);
      return { ok: true, status: 200, text: async () => '{"success":true}' };
    }
  });
  const result = await handler({
    success: true,
    data: { verification: { ...baseVerification, challenge_text: record.challengeText } }
  });
  assert.equal(result.status, 'verified');
  assert.equal(submitted.answer, '92.00');
});

test('RVF-044: noisy centimetre-per-second units still ground the same-unit subtraction', async () => {
  const record = fixture.records.find(item => item.caseId === 'RVF-044');
  const solution = {
    operandA: 23, operator: '-', operandB: 5, confidence: 1,
    aE: 'twenty three cennmms / sec', bE: 'five cennmms / sec',
    opE: '-', qE: 'new veloocity'
  };
  let submitted;
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-test-only',
    clock: () => Date.parse('2026-12-09T08:00:00.000Z'),
    solveChallenge: async () => solution,
    fetchImpl: async (_url, options) => {
      submitted = JSON.parse(options.body);
      return { ok: true, status: 200, text: async () => '{"success":true}' };
    }
  });
  const result = await handler({
    success: true,
    data: { verification: { ...baseVerification, challenge_text: record.challengeText } }
  });
  assert.equal(result.status, 'verified', JSON.stringify(result));
  assert.equal(submitted.answer, '18.00');
});
