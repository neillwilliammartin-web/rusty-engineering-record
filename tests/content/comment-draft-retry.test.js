import test from 'node:test';
import assert from 'node:assert/strict';
import { draftCommentWithOneRepair } from '../../src/content/comment-draft-retry.js';

test('comment drafting gets up to two accounted repairs after empty or rejected output', async () => {
  const calls = [];
  const result = await draftCommentWithOneRepair(async input => {
    calls.push(input);
    return calls.length === 1
      ? { accepted: false, reason: 'ai-response-empty' }
      : { accepted: true, text: 'That is a tidy theory, mate.', aiWriting: { usageVerified: true } };
  }, {
    kind: 'comment', purpose: 'community-comment', maxOutputTokens: 120,
    writingBrief: { instruction: 'Answer the actual question with the length it deserves.', rules: ['Keep it relevant.'] }
  });
  assert.equal(calls.length, 2);
  assert.equal(calls[1].maxOutputTokens, 144);
  assert.match(calls[1].writingBrief.instruction, /complete original response with all necessary sentences/u);
  assert.match(calls[1].writingBrief.instruction, /Choose the length and structure from the actual subject and question/u);
  assert.match(calls[1].writingBrief.instruction, /No fixed word count or one-sentence rule/u);
  assert.doesNotMatch(calls[1].writingBrief.instruction, /4–25 words|exactly one complete sentence/u);
  assert.equal(result.accepted, true);
  assert.equal(result.repairAttempted, true);
  assert.equal(result.repairAttempts, 1);
});

test('format failures receive targeted QA feedback across bounded repairs', async () => {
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
  assert.equal(calls.length, 3);
  assert.equal(calls[1].maxOutputTokens, 80);
  assert.match(calls[1].writingBrief.instruction, /Replace generic phrasing/u);
  assert.equal(result.repairAttempted, true);
  assert.equal(result.initialFailureReason, 'writing-quality-rejected');
  assert.equal(result.repairAttempts, 2);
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


test('one controlled repair preserves subject-led multi-sentence replies without a fixed word ceiling', async () => {
  const inputs = [];
  const completeReply = 'The first point is that the local model keeps sensitive audio on the device. The trade-off is slower batch processing, so measure the full workload before choosing where the transcription runs.';
  const result = await draftCommentWithOneRepair(async input => {
    inputs.push(input);
    return inputs.length === 1
      ? { accepted: false, reason: 'writing-quality-rejected', draftDiagnostics: { reasons: ['editorial-reader-value-needs-improvement'] } }
      : { accepted: true, text: completeReply };
  }, {
    kind: 'comment', purpose: 'notification-reply', maxOutputTokens: 192,
    writingBrief: { instruction: 'Answer the question with enough detail to be useful.' }
  });
  assert.equal(inputs.length, 2);
  assert.equal(inputs[1].maxOutputTokens, 192);
  assert.match(inputs[1].writingBrief.instruction, /multiple complete sentences or paragraphs when useful/u);
  assert.match(inputs[1].writingBrief.instruction, /No fixed word count or one-sentence rule/u);
  assert.doesNotMatch(inputs[1].writingBrief.instruction, /4–25 words|exactly one complete sentence/u);
  assert.equal(result.accepted, true);
  assert.equal(result.text, completeReply);
  assert.equal(result.repairAttempted, true);
  assert.equal(result.repairAttempts, 1);
});
