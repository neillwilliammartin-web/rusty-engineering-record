import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createMoltbookVerificationHandler } from '../../src/platform/moltbook-verification.js';

const challenges = JSON.parse(readFileSync(
  new URL('../fixtures/verification-retired-challenges.sanitized.json', import.meta.url), 'utf8'
));
const expectations = JSON.parse(readFileSync(
  new URL('../fixtures/verification-45-case-expectations.json', import.meta.url), 'utf8'
));

const SOLUTIONS = Object.freeze({
  'RVF-002': { operandA: 40, operandB: 25, operator: '+', confidence: 1,
    aE: 'forty newtons', bE: 'twenty five', opE: 'adds twenty five more', qE: 'what is total force' },
  'RVF-005': { operandA: 19, operandB: 7, operator: '*', confidence: 1,
    aE: 'nineteen', bE: 'seven', opE: '*', qE: 'what is the product' },
  'RVF-008': { operandA: 15, operandB: 3, operator: '+', confidence: 1,
    aE: 'fifteen newtons', bE: 'three newtons', opE: 'gains three', qE: 'what is total force' },
  'RVF-012': { operandA: 3.5, operandB: 2.2, operator: '+', confidence: 1,
    aE: 'three point five meters per second', bE: 'two point two', opE: 'boosts velocity by', qE: 'new speed' },
  'RVF-013': { operandA: 23, operandB: 7, operator: '-', confidence: 1,
    aE: 'twenty three centimetres per second', bE: 'seven', opE: 'reduces speed by', qE: 'new speed' },
  'RVF-029': { operandA: 23, operandB: 4, operator: '*', confidence: 1,
    aE: 'twenty three metres per second', bE: 'four seconds', opE: 'for four seconds', qE: 'how far does it travel' },
  'RVF-040': { operandA: 35, operandB: 12, operator: '+', confidence: 1,
    aE: 'thirty five newtons', bE: 'twelve newtons', opE: 'gains twelve newtons', qE: 'what is the total force' },
  'RVF-044': { operandA: 23, operandB: 5, operator: '-', confidence: 1,
    aE: 'twenty three cennmms per sec', bE: 'five cennmms per sec', opE: '-', qE: 'new velocity' }
});

const EXPECTED_ANSWERS = Object.freeze({
  'RVF-002': '65.00',
  'RVF-005': '133.00',
  'RVF-008': '18.00',
  'RVF-012': '5.70',
  'RVF-013': '16.00',
  'RVF-029': '92.00',
  'RVF-040': '47.00',
  'RVF-044': '18.00'
});

function makeResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

test('45-case regression manifest covers every archived challenge exactly once', () => {
  assert.equal(challenges.records.length, 45);
  assert.equal(expectations.sourceRecordCount, 45);
  assert.equal(expectations.records.length, 45);
  assert.deepEqual(
    expectations.records.map(item => item.caseId).sort(),
    challenges.records.map(item => item.caseId).sort()
  );
  assert.equal(expectations.records.filter(item => item.disposition === 'solve').length, 8);
  assert.equal(expectations.records.filter(item => item.disposition === 'quarantine').length, 37);
  for (const item of expectations.records) {
    assert.ok(['solve', 'quarantine'].includes(item.disposition), item.caseId);
  }
});

for (const expectation of expectations.records) {
  test(`${expectation.caseId}: ${expectation.disposition} regression`, async () => {
    const challenge = challenges.records.find(item => item.caseId === expectation.caseId);
    assert.ok(challenge, expectation.caseId);
    let solverCalls = 0;
    const submitted = [];
    const solution = SOLUTIONS[expectation.caseId] ?? null;
    const handler = createMoltbookVerificationHandler({
      apiKey: 'offline-regression-only',
      clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
      solveChallenge: async (text, { pass } = {}) => {
        solverCalls += 1;
        assert.equal(text, challenge.challengeText);
        assert.equal(pass, solverCalls);
        return solution;
      },
      fetchImpl: async (_url, options) => {
        submitted.push(JSON.parse(options.body));
        return makeResponse({ success: true, content_type: challenge.contentType ?? 'comment', content_id: challenge.caseId });
      }
    });
    const outcome = await handler({
      success: true,
      data: { verification: {
        verification_code: 'moltbook_verify_regression_' + expectation.caseId.toLowerCase(),
        challenge_text: challenge.challengeText,
        expires_at: '2026-12-09T08:00:00.000Z'
      } }
    });
    assert.equal(solverCalls, 2, expectation.caseId);
    if (expectation.disposition === 'solve') {
      assert.equal(outcome.status, 'verified', expectation.caseId + ': ' + JSON.stringify(outcome.verificationAttempts));
      assert.equal(submitted.length, 1, expectation.caseId);
      assert.equal(submitted[0].answer, EXPECTED_ANSWERS[expectation.caseId], expectation.caseId);
    } else {
      assert.equal(outcome.status, 'quarantined', expectation.caseId);
      assert.equal(outcome.verified, false, expectation.caseId);
      assert.equal(submitted.length, 0, expectation.caseId);
    }
  });
}
