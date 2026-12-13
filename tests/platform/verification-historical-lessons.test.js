import test from 'node:test';
import assert from 'node:assert/strict';
import { createMoltbookVerificationHandler } from '../../src/platform/moltbook-verification.js';

function response(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

async function runChallenge({ text, parse, expected }) {
  const submissions = [];
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-historical-regression',
    clock: () => Date.parse('2026-12-11T08:00:00.000Z'),
    solveChallenge: async (_text, { pass }) => ({ ...parse(pass), confidence: 1 }),
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'comment', content_id: 'synthetic-historical-case' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_historical_regression',
    challenge_text: text,
    expires_at: '2026-12-12T08:00:00.000Z'
  } } });
  if (expected === null) {
    assert.equal(result.status, 'quarantined');
    assert.equal(submissions.length, 0);
  } else {
    assert.equal(result.status, 'verified', JSON.stringify(result.verificationAttempts));
    assert.equal(submissions.length, 1);
    assert.equal(submissions[0].answer, expected);
  }
}

test('retired failure lesson: an explicit factor of four means multiplication, not addition', async () => {
  await runChallenge({
    text: 'A recipe starts with six measures of spice and is scaled by a factor of four. How many measures are needed now?',
    parse: () => ({
      operandA: 6, operandB: 4, operator: null,
      aE: 'six measures of spice', bE: 'four',
      opE: 'factor of four', qE: 'how many measures are needed now'
    }),
    expected: '24.00'
  });
});

test('retired failure lesson: distorted compound twenty-five stays one number, not separate digits', async () => {
  await runChallenge({
    text: 'A crate contains tWeNeNtY-Five coins and adds seven more. How many coins are there now?',
    parse: () => ({
      operandA: 25, operandB: 7, operator: '+',
      aE: 'tWeNeNtY-Five coins', bE: 'seven',
      opE: 'adds seven more', qE: 'how many coins are there now'
    }),
    expected: '32.00'
  });
});

test('retired failure lesson: contradictory operation wording remains quarantined', async () => {
  await runChallenge({
    text: 'A crate has six coins, adds four more, then loses two. What is the final count?',
    parse: () => ({
      operandA: 6, operandB: 4, operator: '+',
      aE: 'six coins', bE: 'four', opE: 'adds four more',
      qE: 'what is the final count'
    }),
    expected: null
  });
});

test('retired failure lesson: an ambiguous force total is refused rather than guessed', async () => {
  await runChallenge({
    text: 'One team pulls with twenty newtons and another pulls with fifteen newtons. What is the total force?',
    parse: () => ({
      operandA: 20, operandB: 15, operator: '+',
      aE: 'twenty newtons', bE: 'fifteen newtons',
      opE: 'total force', qE: 'what is the total force'
    }),
    expected: null
  });
});

test('live 14:46 malformed speed challenge stays held when its operands have incompatible dimensions', async () => {
  const submissions = [];
  let solverCalls = 0;
  const challengeText = 'A] lOoO b-StErRr S^wImS\\\\ aT tWeNtY tHrEe{ cEeNtIiMeTeRs} /pEr ~sEeCoNd, Um- aCcElErAtEs| bY sEvEn< cEeNtI meTeRs>, wHaT| iS tHe- nEw~ sPeEd?';
  const handler = createMoltbookVerificationHandler({
    apiKey: 'offline-live-failure-regression',
    clock: () => Date.parse('2026-12-13T14:46:00.000Z'),
    solveChallenge: async () => {
      solverCalls += 1;
      return {
        operandA: 23, operandB: 7, operator: '+', confidence: 0.99,
        aE: 'tWeNtY tHrEe{ cEeNtIiMeTeRs} /pEr ~sEeCoNd',
        bE: 'sEvEn< cEeNtI meTeRs>',
        opE: 'aCcElErAtEs| bY',
        qE: 'wHaT| iS tHe- nEw~ sPeEd?'
      };
    },
    fetchImpl: async (_url, options) => {
      submissions.push(JSON.parse(options.body));
      return response({ success: true, content_type: 'comment', content_id: 'must-not-submit' });
    }
  });
  const result = await handler({ success: true, data: { verification: {
    verification_code: 'moltbook_verify_live_dimension_mismatch',
    challenge_text: challengeText,
    expires_at: '2026-12-14T14:46:00.000Z'
  } } });
  assert.equal(result.status, 'quarantined');
  assert.equal(result.verified, false);
  assert.equal(result.decision, 'must-remain-held');
  assert.equal(submissions.length, 0, 'a speed plus a length must never be submitted as a new speed');
  assert.ok(solverCalls <= 4, 'the solver remains bounded to two independent parses and one repair each');
  assert.ok(result.verificationAttempts.some(attempt =>
    attempt.localCheckFailures?.includes('operand-dimensions-conflict')));
});
