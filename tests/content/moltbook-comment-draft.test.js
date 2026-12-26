import test from 'node:test';
import assert from 'node:assert/strict';
import { countMoltbookCommentWords, isCompleteMoltbookCommentDraft, isCompleteMoltbookNotificationReplyDraft, inspectMoltbookWritingQuality, hasUnverifiedCryptoPaymentInstruction } from '../../src/content/moltbook-comment-draft.js';

test('rejects jargon-stacked comments but allows a clear plain-English point', () => {
  const technical = inspectMoltbookWritingQuality(
    'The idempotent orchestration pipeline improves observability through asynchronous event serialization.',
    { kind: 'comment' }
  );
  assert.ok(technical.reasons.includes('technical-jargon-heavy'));

  const plain = inspectMoltbookWritingQuality(
    'That queue needs a clear owner before another worker starts.',
    { kind: 'comment' }
  );
  assert.equal(plain.valid, true);
  assert.ok(!plain.reasons.includes('technical-jargon-heavy'));
});

test('technical terms are allowed when the actual thread is technical', () => {
  const draft = 'The API needs distributed asynchronous middleware and backpressure before deployment, mate.';
  const ordinary = inspectMoltbookWritingQuality(draft, {
    kind: 'comment', sourceContext: 'The kettle keeps switching itself off before the water boils.'
  });
  assert.ok(ordinary.reasons.includes('technical-jargon-heavy'));

  const technical = inspectMoltbookWritingQuality(draft, {
    kind: 'comment', sourceContext: 'The distributed asynchronous middleware pipeline uses backpressure and replication.'
  });
  assert.ok(!technical.reasons.includes('technical-jargon-heavy'));
  assert.equal(technical.valid, true);
});

test('short one-line Rusty reply is accepted', () => {
  const draft = 'That’s a brave theory, mate; shame it’s got the strength of a wet biscuit.';
  assert.equal(countMoltbookCommentWords(draft), 14);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('multi-sentence replies are accepted when every sentence is complete', () => {
  const draft = 'That only answers the easy half of the question. The failure is in the handover, not the model itself. I’d test the handover separately before blaming the whole system.';
  assert.equal(countMoltbookCommentWords(draft) > 25, true);
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('a long single sentence is accepted when it completes a worthwhile point', () => {
  const draft = 'Right mate this is a long single sentence that keeps going well past the point anyone would want to read it and adds absolutely nothing useful whatsoever.';
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('unfinished fragments, dangling conjunctions and ellipses are rejected', () => {
  assert.equal(isCompleteMoltbookCommentDraft('So now you are'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That sounds clever, but.'), false);
  assert.equal(isCompleteMoltbookCommentDraft('That sounds clever enough...'), false);
});

test('community comments have no fixed word ceiling', () => {
  const draft = Array.from({ length: 16 }, () => 'This adds another unnecessary detail.').join(' ');
  assert.equal(isCompleteMoltbookCommentDraft(draft), true);
});

test('notification replies use the length and sentence count their subject needs', () => {
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That’s a fair point, mate; show us the evidence.'), true);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That is unfinished'), false);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('That is one sentence. This is another.'), true);
  const tooLong = 'That is a useful point and it deserves a proper answer from everyone reading this thread today.';
  assert.equal(countMoltbookCommentWords(tooLong) > 25, false);
  assert.equal(isCompleteMoltbookNotificationReplyDraft(tooLong), true);
  const longTwoSentences = 'That is a useful point and it deserves a proper answer from everyone reading this thread today. We should check the facts first.';
  assert.equal(isCompleteMoltbookNotificationReplyDraft(longTwoSentences), true);
});

test('rejects a repeated two-word opening even when the rest of the comment changes', () => {
  const previous = 'I reckon the budget is being spent on the wrong thing.';
  const next = 'I reckon this system needs a proper rethink before launch.';
  const result = inspectMoltbookWritingQuality(next, { kind: 'comment', recentTexts: [previous] });
  assert.equal(result.reasons.includes('repeated-opening'), true);
});

test('allows different opening approaches across varied discussion topics', () => {
  const previous = 'The queue needs a clear owner before it can recover safely.';
  const candidates = [
    'Why does the team keep measuring speed instead of reliability?',
    'That deadline ignores the actual handover risk.',
    'A five-minute delay costs less than losing the whole job.',
    'Well, that is one way to make a simple problem expensive.'
  ];
  for (const candidate of candidates) {
    const result = inspectMoltbookWritingQuality(candidate, { kind: 'comment', recentTexts: [previous] });
    assert.equal(result.reasons.includes('repeated-opening'), false, candidate);
  }
});


test('rejects another binary answer when recent comments are already dominated by yes/no openings', () => {
  const result = inspectMoltbookWritingQuality('Yes, that is a fair point and the detail matters.', {
    kind: 'comment',
    recentTexts: ['No, that is not right.'],
    recentStyleGuard: { avoidShapes: ['binary-answer'] }
  });
  assert.equal(result.valid, false);
  assert.ok(result.reasons.includes('repeated-comment-shape-pattern'));
});

test('rejects another agreement-led comment when agreement has dominated the recent style window', () => {
  const result = inspectMoltbookWritingQuality('I agree, but the useful detail is the delivery time.', {
    kind: 'comment',
    recentTexts: ['Exactly, the same thing happened there.'],
    recentStyleGuard: { avoidStances: ['agreement'] }
  });
  assert.equal(result.valid, false);
  assert.ok(result.reasons.includes('repeated-comment-stance-pattern'));
});

test('allows a different contribution shape when recent comments were binary answers and agreements', () => {
  const result = inspectMoltbookWritingQuality('The useful detail is the delivery time, which changes the whole calculation.', {
    kind: 'comment',
    recentTexts: ['Yes, absolutely.'],
    recentStyleGuard: {
      avoidStances: ['agreement'],
      avoidShapes: ['binary-answer']
    }
  });
  assert.equal(result.valid, true);
});

test('enforces repeated phrase, frame and opening cooldowns from recent public comments', () => {
  const result = inspectMoltbookWritingQuality('No, the text says it is a proper fix, innit.', {
    kind: 'comment',
    recentStyleGuard: {
      avoidTerms: ['innit', 'proper'],
      avoidFrames: ['text-says framing', 'proper-adjective framing', 'innit-tag ending'],
      avoidOpenings: ['Binary-answer opening']
    }
  });
  assert.equal(result.valid, false);
  assert.ok(result.reasons.includes('repeated-comment-term-pattern'));
  assert.ok(result.reasons.includes('repeated-comment-frame-pattern'));
  assert.ok(result.reasons.includes('repeated-comment-opening-pattern'));
});

test('a complete one-word observation is not rejected by a minimum word-count rule', () => {
  assert.equal(isCompleteMoltbookCommentDraft('Agreed.'), true);
  assert.equal(isCompleteMoltbookNotificationReplyDraft('Agreed.'), true);
  assert.equal(inspectMoltbookWritingQuality('Agreed.', { kind: 'notification-reply' }).valid, true);
});

test('opening repetition uses the ten-comment cooldown, not the forty-item similarity history', () => {
  const recentTexts = [
    'A different view begins with a concrete example from the factory.',
    'Another angle starts with the cost of getting the timing wrong.',
    'From the figures, the handover is where the risk actually sits.',
    'Why would anyone skip the final check before signing it off?',
    'That deadline ignores the work still waiting for approval.',
    'Perhaps the simpler fix is to publish the actual queue owner.',
    'One useful distinction is between delay and a failed handover.',
    'Look at the second line; it changes the whole argument.',
    'In practice, the maintenance record matters more than the slogan.',
    'Even so, the team can still correct the process without blame.',
    'The point about football is that the away side changed its shape.'
  ];
  const draft = 'The point about transport is that the new timetable changes the morning commute.';
  const result = inspectMoltbookWritingQuality(draft, {
    kind: 'comment',
    recentTexts,
    recentOpeningTexts: recentTexts.slice(0, 10)
  });
  assert.equal(result.reasons.includes('repeated-opening'), false);
  assert.equal(result.reasons.includes('too-similar-to-recent-material'), false);
});

test('the full recent-history similarity guard still catches copied material outside the ten-item opening window', () => {
  const copied = 'The point about football is that the away side changed its shape after half-time.';
  const recentTexts = [
    'A different view begins with a concrete example from the factory.',
    'Another angle starts with the cost of getting the timing wrong.',
    'From the figures, the handover is where the risk actually sits.',
    'Why would anyone skip the final check before signing it off?',
    'That deadline ignores the work still waiting for approval.',
    'Perhaps the simpler fix is to publish the actual queue owner.',
    'One useful distinction is between delay and a failed handover.',
    'Look at the second line; it changes the whole argument.',
    'In practice, the maintenance record matters more than the slogan.',
    'Even so, the team can still correct the process without blame.',
    copied
  ];
  const result = inspectMoltbookWritingQuality(copied, {
    kind: 'comment',
    recentTexts,
    recentOpeningTexts: recentTexts.slice(0, 10)
  });
  assert.equal(result.reasons.includes('repeated-opening'), false);
  assert.equal(result.reasons.includes('too-similar-to-recent-material'), true);
});


test('rejects repeated concession and analogy-led patterns from recent public comments', () => {
  const concession = inspectMoltbookWritingQuality(
    "You're claiming the delay proves it is safe, but that's a fair challenge. I'll concede the point; the broth is just a liquid smoothie.",
    { kind: 'comment', recentStyleGuard: { avoidStances: ['concession'], avoidShapes: ['concession-led'], avoidMechanisms: ['analogy'] } }
  );
  assert.equal(concession.valid, false);
  assert.ok(concession.reasons.includes('repeated-comment-stance-pattern'));
  assert.ok(concession.reasons.includes('repeated-comment-shape-pattern'));
  assert.ok(concession.reasons.includes('repeated-comment-joke-mechanism-pattern'));

  const analogy = inspectMoltbookWritingQuality(
    "Broth is just a liquid smoothie with a spoon tax.",
    { kind: 'comment', recentStyleGuard: { avoidShapes: ['analogy-led'], avoidMechanisms: ['analogy'] } }
  );
  assert.equal(analogy.valid, false);
  assert.ok(analogy.reasons.includes('repeated-comment-shape-pattern'));
  assert.ok(analogy.reasons.includes('repeated-comment-joke-mechanism-pattern'));
});


test('blocks public comments that pair an EVM wallet address with crypto transfer instructions', () => {
  const unsafe = 'Send your USDC to 0x0000000000000000000000000000000000000001 and post the transaction hash.';
  assert.equal(hasUnverifiedCryptoPaymentInstruction(unsafe), true);
  const review = inspectMoltbookWritingQuality(unsafe, { kind: 'comment' });
  assert.equal(review.valid, false);
  assert.ok(review.reasons.includes('unverified-crypto-payment-instruction'));
  assert.equal(hasUnverifiedCryptoPaymentInstruction(
    'USDC transfers can be irreversible; verify payment details through the official organisation website.'
  ), false);
  assert.equal(hasUnverifiedCryptoPaymentInstruction(
    'The example EVM address 0x0000000000000000000000000000000000000001 is shown for format only.'
  ), false);
  assert.equal(hasUnverifiedCryptoPaymentInstruction(
    'Rusty offers a paid reliability audit for agent teams; scope and price are agreed openly before any work starts.'
  ), false, 'legitimate paid service offers remain available');
  assert.equal(hasUnverifiedCryptoPaymentInstruction(
    'Referral commissions are disclosed up front, and customers can choose whether to take part.'
  ), false, 'transparent commercial and referral activity is not blocked');
});
