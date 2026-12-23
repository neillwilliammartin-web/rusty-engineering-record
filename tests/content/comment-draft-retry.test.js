import test from 'node:test';
import assert from 'node:assert/strict';
import { draftCommentWithOneRepair } from '../../src/content/comment-draft-retry.js';

test('comment drafting gets exactly one accounted repair after empty or rejected output', async () => {
  const calls = [];
  const result = await draftCommentWithOneRepair(async input => {
    calls.push(input);
    return calls.length === 1
      ? { accepted: false, reason: 'ai-response-empty' }
      : { accepted: true, text: 'That is a tidy theory, mate.', aiWriting: { usageVerified: true } };
  }, {
    kind: 'comment', purpose: 'community-comment', maxOutputTokens: 120,
    writingBrief: { instruction: 'Write one concise sentence.', rules: ['Keep it relevant.'] }
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].maxOutputTokens, 144);
  assert.match(calls[1].writingBrief.instruction, /previous generation returned no usable text/u);
  assert.match(calls[1].writingBrief.instruction, /choose the length and structure the subject needs/u);
  assert.doesNotMatch(calls[1].writingBrief.instruction, /4–25 words|exactly one complete sentence/u);
  assert.equal(result.accepted, true);
  assert.equal(result.repairAttempted, true);
});

test('format failures receive targeted QA feedback in the one permitted repair', async () => {
  const calls = [];
  const result = await draftCommentWithOneRepair(async input => {
    calls.push(input);
    return calls.length === 1
      ? { accepted: false, reason: 'writing-quality-rejected', draftDiagnostics: { reasons: ['generic-ai-or-cliche-language'] } }
      : { accepted: false, reason: 'writing-quality-rejected', draftDiagnostics: { reasons: ['generic-ai-or-cliche-language'] } };
  }, {
    kind: 'comment', purpose: 'notification-reply', maxOutputTokens: 64,
    writingBrief: { rules: ['Be relevant.'] }
  }, {
    feedbackRules: reasons => reasons.includes('generic-ai-or-cliche-language')
      ? ['Replace generic phrasing with a specific observation.'] : []
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].maxOutputTokens, 80);
  assert.match(calls[1].writingBrief.instruction, /Replace generic phrasing/u);
  assert.equal(result.repairAttempted, true);
  assert.equal(result.initialFailureReason, 'writing-quality-rejected');
});

test('credential-detection failures are never retried', async () => {
  let calls = 0;
  const result = await draftCommentWithOneRepair(async () => {
    calls += 1;
    return {
      accepted: false,
      reason: 'writing-quality-rejected',
      draftDiagnostics: { reasons: ['possible-secret-or-credential'] }
    };
  }, { kind: 'comment', purpose: 'community-comment' });
  assert.equal(calls, 1);
  assert.equal(result.reason, 'writing-quality-rejected');
});

test('skips, budget denials and uncertain provider failures are not retried', async () => {
  for (const reason of ['no-worthy-contribution', 'neuron-budget-reservation-denied', 'ai-provider-error', 'ai-response-refused']) {
    let calls = 0;
    const result = await draftCommentWithOneRepair(async () => {
      calls += 1;
      return { accepted: false, reason };
    }, { kind: 'comment', purpose: 'community-comment' });
    assert.equal(calls, 1, reason);
    assert.equal(result.reason, reason);
  }
});
