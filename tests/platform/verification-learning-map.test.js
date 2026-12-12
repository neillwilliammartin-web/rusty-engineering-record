import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildVerificationLearningGuidance,
  VERIFICATION_LESSON_GUIDANCE,
  VERIFICATION_REASON_LESSON_GUIDANCE,
  createWorkersAiChallengeSolver
} from '../../src/platform/moltbook-verification.js';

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
  assert.match(capturedPrompt, /twenty-five=25/u);
  assert.match(capturedPrompt, /Factor of N means multiply/u);
  assert.match(capturedPrompt, /After any definite rejection, re-parse/u);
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
  assert.match(prompt, /Force vectors need explicit same\/opposite direction/u);
  assert.match(prompt, /Match both operands to the same physical unit/u);
  assert.ok(prompt.length <= 700);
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
  assert.match(capturedPrompt, /Factor of N means multiply/u);
  assert.match(capturedPrompt, /alone proves no operation/u);
  assert.match(capturedPrompt, /After any definite rejection, re-parse/u);
});
