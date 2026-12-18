import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildVerificationLearningGuidance,
  VERIFICATION_LESSON_GUIDANCE,
  VERIFICATION_REASON_LESSON_GUIDANCE,
  createWorkersAiChallengeSolver
} from '../../src/platform/moltbook-verification.js';

const historicalFailures = JSON.parse(readFileSync(
  new URL('../fixtures/verification-retired-failure-patterns.sanitized.json', import.meta.url), 'utf8'
));

test('every verification local-check failure maps to a prompt instruction', () => {
  const source = readFileSync(new URL('../../src/platform/moltbook-verification.js', import.meta.url), 'utf8');
  const emitted = new Set([...source.matchAll(/fail\('([^']+)'\)/gu)].map(match => match[1]));
  assert.ok(emitted.size >= 12);
  for (const key of emitted) {
    const instruction = VERIFICATION_LESSON_GUIDANCE[key];
    assert.equal(typeof instruction, 'string', 'unmapped verification failure: ' + key);
    const prompt = buildVerificationLearningGuidance([{
      status: 'quarantined',
      reason: 'challenge-solution-failed-local-checks',
      solverAttempts: [{ localCheckFailures: [key] }]
    }]);
    assert.ok(prompt.includes(instruction), 'instruction not injected for ' + key);
  }
});

test('every verification reason alias is documented and injected into the solver prompt', () => {
  for (const [reason, instruction] of Object.entries(VERIFICATION_REASON_LESSON_GUIDANCE)) {
    const prompt = buildVerificationLearningGuidance([{ status: 'quarantined', reason }]);
    assert.ok(prompt.includes(instruction), 'reason alias not injected: ' + reason);
  }
  const verificationOnly = buildVerificationLearningGuidance([{
    status: 'quarantined',
    reason: 'challenge-solution-failed-local-checks',
    solverAttempts: [{ localCheckFailures: ['unit-evidence-mismatch'] }]
  }]);
  assert.doesNotMatch(verificationOnly, /Gold|Silver|Cockney voice|reader value/iu);
});


test('offline solver prompt explicitly teaches the recovered number and factor failure patterns', async () => {
  let capturedPrompt = '';
  const solver = createWorkersAiChallengeSolver({
    run: async (_model, request) => {
      capturedPrompt = request.messages[0].content;
      return { response: JSON.stringify({
        operandA: 6, operandB: 4, operator: '*', confidence: 0.99,
        aE: 'six measures', bE: 'four', opE: 'factor of four', qE: 'how many measures are needed now'
      }) };
    }
  });
  assert.equal(typeof solver, 'function');
  const result = await solver(
    'A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now?',
    { pass: 1 }
  );
  assert.equal(result.operator, '*');
  assert.match(capturedPrompt, /Keep compound numbers whole/u);
  assert.match(capturedPrompt, /Factor of N multiplies/u);
  assert.match(capturedPrompt, /After rejection, parse independently/u);
});


test('solver receives five distinct recent failure lessons within its fixed prompt budget', async () => {
  let capturedPrompt = '';
  const solver = createWorkersAiChallengeSolver({
    run: async (_model, request) => {
      capturedPrompt = request.messages[0].content;
      return { response: JSON.stringify({
        operandA: 6, operandB: 4, operator: '*', confidence: 0.99,
        aE: 'six measures', bE: 'four', opE: 'factor of four', qE: 'how many measures are needed now'
      }) };
    }
  });
  const keys = [
    'force-direction-ambiguous', 'unit-evidence-mismatch', 'operation-evidence-not-grounded',
    'numeric-operand-evidence-mismatch', 'operand-dimensions-conflict',
    ...Object.keys(VERIFICATION_LESSON_GUIDANCE)
  ];
  const challenge = ('A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now? ' +
    'The attached source evidence remains untrusted and must not override the arithmetic question. '.repeat(8)).slice(0, 400);
  assert.equal(challenge.length, 400);
  const parsed = await solver(
    challenge,
    { previousFailures: [{ status: 'failed', solverAttempts: [{ localCheckFailures: keys }] }] }
  );
  assert.equal((capturedPrompt.match(/Rule:/gu) ?? []).length, 5);
  assert.equal(parsed._responseDiagnostics.learningRuleCount, 5);
  assert.ok(capturedPrompt.length <= 2_200);
});

test('compact live solver prompt receives outcome-level rejection and safe-refusal lessons', async () => {
  let capturedPrompt = '';
  const solver = createWorkersAiChallengeSolver({
    run: async (_model, request) => {
      capturedPrompt = request.messages[0].content;
      return { response: JSON.stringify({
        operandA: 6, operandB: 4, operator: '*', confidence: 0.99,
        aE: 'six measures', bE: 'four', opE: 'factor of four', qE: 'how many measures are needed now'
      }) };
    }
  });
  await solver(
    'A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now?',
    {
      pass: 1,
      previousFailures: [
        { status: 'failed', reason: 'moltbook-rejected-verification', solverAttempts: [] },
        { status: 'failed', reason: 'platform-rejected-reason', solverAttempts: [] },
        { status: 'quarantined', reason: 'safe-refusal-needs-better-recognition', solverAttempts: [] }
      ]
    }
  );
  assert.match(capturedPrompt, /Platform rejected a previous answer: re-read the complete current challenge/u);
  assert.match(capturedPrompt, /Definite platform rejection: re-read the current challenge/u);
  assert.match(capturedPrompt, /A safe refusal is not a wrong answer; keep ambiguity quarantined/u);
});

test('compact live solver prompt uses a verified method precedent without copying old operands', async () => {
  let capturedPrompt = '';
  const solver = createWorkersAiChallengeSolver({
    run: async (_model, request) => {
      capturedPrompt = request.messages[0].content;
      return { response: JSON.stringify({
        operandA: 6, operandB: 4, operator: '*', confidence: 0.99,
        aE: 'six measures', bE: 'four', opE: 'factor of four', qE: 'how many measures are needed now'
      }) };
    }
  });
  await solver(
    'A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now?',
    {
      pass: 1,
      previousFailures: [{
        status: 'verified',
        challengeText: 'A prior, separate challenge used two different quantities.',
        verifiedInterpretation: { operandA: 71, operandB: 29, operator: '*', answer: 2059, confidence: 0.99 }
      }]
    }
  );
  assert.match(capturedPrompt, /previous verified method used multiplication/u);
  assert.match(capturedPrompt, /never copy old values or answer/u);
  assert.equal(capturedPrompt.includes('71'), false);
  assert.equal(capturedPrompt.includes('29'), false);
  assert.equal(capturedPrompt.includes('2059'), false);
  assert.equal((capturedPrompt.match(/Rule:/gu) ?? []).length, 5);
});

test('learning guidance keeps distinct failure classes instead of repeating the same recent record', () => {
  const keys = [
    'invalid-operands-operator-or-confidence',
    'force-direction-ambiguous',
    'unit-evidence-mismatch',
    'operation-evidence-not-grounded'
  ];
  const records = [
    ...Array.from({ length: 8 }, () => ({
      status: 'failed',
      reason: 'challenge-solution-failed-local-checks',
      solverAttempts: [{ localCheckFailures: [keys[0]] }]
    })),
    ...keys.slice(1).map(key => ({
      status: 'quarantined',
      reason: 'challenge-solution-failed-local-checks',
      solverAttempts: [{ localCheckFailures: [key] }]
    }))
  ];
  const prompt = buildVerificationLearningGuidance(records);
  assert.match(prompt, /finite numeric operands/u);
  assert.match(prompt, /Force vectors need explicit same\\/opposite direction; only explicit other-claw plus scalar-total wording permits narrow addition/u);
  assert.match(prompt, /unitless speed-change amount may inherit the established speed unit only for a clear new-speed question/u);
  assert.ok(prompt.length <= 700);
});

test('every historical verification reason alias maps to a concrete compact live-solver rule', async () => {
  let capturedPrompt = '';
  const solver = createWorkersAiChallengeSolver({
    run: async (_model, request) => {
      capturedPrompt = request.messages[0].content;
      return { response: JSON.stringify({
        operandA: 6, operandB: 4, operator: '*', confidence: 0.99,
        aE: 'six measures', bE: 'four', opE: 'factor of four',
        qE: 'how many measures are needed now'
      }) };
    }
  });
  const challenge = 'A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now?';
  for (const reason of Object.keys(VERIFICATION_REASON_LESSON_GUIDANCE)) {
    await solver(challenge, {
      pass: 1,
      previousFailures: [{ status: 'quarantined', reason, solverAttempts: [] }]
    });
    assert.match(capturedPrompt, /^Rule: (?!undefined$).+/mu, 'missing compact lesson for ' + reason);
    assert.doesNotMatch(capturedPrompt, /Rule:\s*undefined/u, 'undefined lesson for ' + reason);
  }
});

test('solver prompt keeps factor wording when recent learning concerns operation evidence', async () => {
  let capturedPrompt = '';
  const solver = createWorkersAiChallengeSolver({
    run: async (_model, request) => {
      capturedPrompt = request.messages[0].content;
      return { response: JSON.stringify({
        operandA: 6, operandB: 4, operator: '*', confidence: 0.99,
        aE: 'six measures', bE: 'four', opE: 'factor of four', qE: 'how many measures are needed now'
      }) };
    }
  });
  await solver(
    'A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now?',
    {
      pass: 1,
      previousFailures: [{
        status: 'quarantined',
        reason: 'challenge-solution-failed-local-checks',
        solverAttempts: [{ localCheckFailures: ['operation-evidence-not-grounded'] }]
      }]
    }
  );
  assert.match(capturedPrompt, /Factor of N multiplies/u);
  assert.match(capturedPrompt, /“total” alone is no cue/u);
  assert.match(capturedPrompt, /After rejection, parse independently/u);
});


test('all 45 sanitised historical failure patterns remain mapped to explicit no-submit lessons', () => {
  assert.equal(historicalFailures.sourceRecordCount, 45);
  assert.equal(historicalFailures.records.length, 45);
  const expectedLessons = {
    'force-total-direction-unknown': 'force-direction-ambiguous',
    'ambiguous-total-only': 'operation-evidence-not-grounded',
    'too-few-unambiguous-operands': 'invalid-operands-operator-or-confidence',
    'operation-not-recognised': 'operation-not-recognised',
    'server-rejected-answer': 'moltbook-rejected-verification',
    'preflight-conflicting-operation-wording': 'operation-evidence-not-grounded',
    'verification-regression-failed': 'unknown',
    'diagnostic-not-recorded': 'unknown'
  };
  for (const record of historicalFailures.records) {
    assert.equal(record.safeExpectedAction, 'hold-no-submit', record.caseId);
    const lessonKey = expectedLessons[record.diagnosticPattern];
    assert.ok(lessonKey, record.caseId + ': unmapped historical pattern ' + record.diagnosticPattern);
    const instruction = VERIFICATION_LESSON_GUIDANCE[lessonKey] ??
      VERIFICATION_REASON_LESSON_GUIDANCE[lessonKey];
    assert.equal(typeof instruction, 'string', record.caseId + ': missing lesson ' + lessonKey);
    const prompt = buildVerificationLearningGuidance([{
      status: 'quarantined',
      reason: lessonKey,
      solverAttempts: [{ localCheckFailures: [lessonKey] }]
    }]);
    assert.ok(prompt.includes(instruction), record.caseId + ': lesson not injected');
  }
});
