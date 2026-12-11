import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  buildVerificationLearningGuidance,
  VERIFICATION_LESSON_GUIDANCE,
  VERIFICATION_REASON_LESSON_GUIDANCE
} from '../../src/platform/moltbook-verification.js';

test('every verification local-check failure maps to a prompt instruction', () => {
  const source = readFileSync(new URL('../../src/platform/moltbook-verification.js', import.meta.url), 'utf8');
  const emitted = new Set([...source.matchAll(/fail\\('([^']+)'\\)/gu)].map(match => match[1]));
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
