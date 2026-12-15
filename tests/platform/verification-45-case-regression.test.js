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
  assert.equal(expectations.records.filter(item => item.disposition === 'solve').length, 0);
  assert.equal(expectations.records.filter(item => item.disposition === 'quarantine').length, 45);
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
    const handler = createMoltbookVerificationHandler({
      apiKey: 'offline-regression-only',
      clock: () => Date.parse('2026-12-08T08:00:00.000Z'),
      solveChallenge: async () => { solverCalls += 1; return null; },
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
    if (!challenge.challengeText || outcome.reason === 'operand-dimensions-conflict' ||
        outcome.reason === 'force-direction-ambiguous') {
      assert.equal(solverCalls, 0, expectation.caseId + ': empty or dimensionally incompatible challenge must stop before model inference');
    } else {
      assert.equal(solverCalls, 4, expectation.caseId + ': two independent parses plus at most one bounded repair each');
    }
    assert.equal(outcome.status, 'quarantined', expectation.caseId);
    assert.equal(outcome.verified, false, expectation.caseId);
    assert.equal(submitted.length, 0, expectation.caseId);
  });
}
