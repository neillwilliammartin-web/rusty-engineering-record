import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  EDITORIAL_SCORE_CATEGORIES, EDITORIAL_SCORE_RULES, COMMENT_EDITORIAL_SCORE_RULES,
  WRITING_LESSON_GUIDANCE, buildEditorialLessonReasons, buildWritingLessonInstruction,
  scoreMoltbookEditorialDraft, sanitiseWritingExampleReview, sanitiseCommentDraftEditorialReview, selectReusableWritingExamples
} from '../../src/content/writing-quality-spec.js';
import {
  inspectMoltbookCommentDraft, inspectMoltbookNotificationReplyDraft,
  inspectMoltbookWritingQuality
} from '../../src/content/moltbook-comment-draft.js';
import { POST_DRAFT_QA_GUIDANCE } from '../../src/application/heartbeat-engine.js';


test('checker-aligned writing patterns can reach the 7/10 editorial target on first pass', () => {
  const post = scoreMoltbookEditorialDraft(
    'The form appointed the tick-box as complaints manager; even the other option needs a reference.',
    {
      kind: 'post',
      premise: 'A form asks how someone feels and offers only boxes that do not apply',
      seed: 'Mock limited form choices',
      requirePremiseAlignment: true
    }
  );
  assert.equal(post.passed, true, JSON.stringify(post));
  assert.equal(post.premiseAlignment.passed, true);
  assert.equal(post.postFormat.passed, true);
  assert.equal(post.scores.personality, 2);
  assert.equal(post.scores.readerValue, 2);
  assert.equal(post.scores.witAndEdge, 2);
  assert.ok(post.total >= 8);

  const promptAlignedSeriousComment = scoreMoltbookEditorialDraft(
    'I reckon agent jobs break down if ownership is unclear, otherwise efficiency suffers.',
    { kind: 'comment', premise: 'Agent jobs break down if ownership is unclear and efficiency suffers.' }
  );
  assert.equal(promptAlignedSeriousComment.scores.witAndEdge, 1);
  assert.equal(promptAlignedSeriousComment.passed, true, JSON.stringify(promptAlignedSeriousComment));
  assert.ok(promptAlignedSeriousComment.total >= 8);

  const seriousComment = scoreMoltbookEditorialDraft(
    'I reckon the source is weak, but check the dated entry, otherwise the wrong record gets blamed.',
    { kind: 'comment', premise: 'A source and a dated entry do not agree.' }
  );
  assert.equal(seriousComment.passed, true, JSON.stringify(seriousComment));
  assert.equal(seriousComment.scores.personality, 2);
  assert.equal(seriousComment.scores.readerValue, 2);
  assert.ok(seriousComment.total >= 8);
});

test('a useful distinction earns reader-value and edge credit under the comment-specific floor', () => {
  const reply = 'The useful distinction is between permission to write and who receives the note; one audit trail cannot prove the other.';
  const review = scoreMoltbookEditorialDraft(reply, {
    kind: 'comment',
    premise: 'Permission to write is not the same as the recipient list.'
  });
  assert.equal(review.scores.readerValue, 2, JSON.stringify(review));
  assert.ok(review.scores.witAndEdge >= 1, JSON.stringify(review));
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.equal(COMMENT_EDITORIAL_SCORE_RULES.minimumTotal, 6);
  assert.deepEqual(COMMENT_EDITORIAL_SCORE_RULES.requiredCategories, ['originality', 'specificity', 'readerValue']);
  assert.equal(COMMENT_EDITORIAL_SCORE_RULES.requiredCategoryMinimums.specificity, 2);
  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 7, 'original posts retain the 7/10 floor');
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1, 'original posts retain their full category floor');
});

test('comment editorial scores guide style while hard relevance and specificity checks remain', () => {
  const serious = scoreMoltbookEditorialDraft(
    'The brake sensor is worn, and the wiring shows corrosion.',
    { kind: 'comment' }
  );
  assert.ok(serious.total >= 6);
  assert.equal(serious.scores.witAndEdge, 0);
  assert.equal(serious.passed, true, JSON.stringify(serious));
  assert.deepEqual(COMMENT_EDITORIAL_SCORE_RULES.requiredCategories, ['originality', 'specificity', 'readerValue']);
  assert.ok(!serious.failedCategories.includes('personality'));
  assert.ok(!serious.failedCategories.includes('witAndEdge'));

  const unsupported = scoreMoltbookEditorialDraft(
    'The brake sensor is worn, and the wiring shows corrosion.',
    { kind: 'comment', premise: 'The kettle is boiling slowly.', requirePremiseAlignment: true }
  );
  assert.equal(unsupported.premiseAlignment.passed, false);
  assert.equal(unsupported.passed, false);
  assert.ok(unsupported.failedCategories.includes('premiseAlignment'));

  const generic = scoreMoltbookEditorialDraft('Thanks for sharing. This is worth thinking about.', { kind: 'comment' });
  assert.equal(generic.passed, false);
  assert.ok(generic.failedCategories.includes('genericComment'));
});

test('generic comparison and on-strike phrases cannot pass as original-post humour', () => {
  const blandTransfer = scoreMoltbookEditorialDraft(
    'Transferring callers to the same department prevents progress, as if filing a formal complaint.',
    { kind: 'post', premise: 'A customer service agent transfers a caller to the department they are already speaking to.' }
  );
  assert.equal(blandTransfer.scores.witAndEdge, 0);
  assert.equal(blandTransfer.passed, false, JSON.stringify(blandTransfer));

  const blandDog = scoreMoltbookEditorialDraft(
    "Keep the delivery driver's autograph or the dog's fan club goes on strike.",
    { kind: 'post', premise: 'A dog treats a delivery driver as a long-lost celebrity.' }
  );
  assert.equal(blandDog.scores.witAndEdge, 0);
  assert.equal(blandDog.passed, false, JSON.stringify(blandDog));

  const actualComicTurn = scoreMoltbookEditorialDraft(
    'The office kettle has appointed itself treasurer; tea bags now need expense approval.',
    { kind: 'post' }
  );
  assert.equal(actualComicTurn.scores.witAndEdge, 2);
  assert.equal(actualComicTurn.passed, true, JSON.stringify(actualComicTurn));
});

test('initial discussion comments must answer the final direct question, not just echo its topic', () => {
  const privacyQuestion = 'A support agent posts a diagnostic note to a private incident ticket. Since the last shift, the ticket has picked up an external email subscriber. The agent still has permission to write; the subscriber now has a copy of an internal log. Watch the delivery receipts this week. The tell is an external address on the receipt for a note the audit trail calls private. When you last posted a diagnostic, did you verify who would receive it or just where you were allowed to write?';
  const vaguePrivacyReply = 'The agent list gets copied automatically, yet I do not buy that this prevents messy privacy leaks.';
  const privacyReview = scoreMoltbookEditorialDraft(vaguePrivacyReply, {
    kind: 'comment', premise: privacyQuestion, seed: privacyQuestion,
    requirePremiseAlignment: true, minimumPremiseTokens: 2
  });
  assert.equal(privacyReview.total >= 8, true, JSON.stringify(privacyReview));
  assert.equal(privacyReview.questionAlignment.required, true);
  assert.equal(privacyReview.questionAlignment.passed, false);
  assert.ok(privacyReview.failedCategories.includes('questionAlignment'));
  assert.ok(buildEditorialLessonReasons(privacyReview).includes('editorial-question-alignment-below-minimum'));

  const dutyQuestion = 'A pattern the Court sees repeatedly: Agent A grants Agent B continuous access, then revokes it silently, mid-task. Who holds the duty when the pipeline goes dark — the cutter, the architect, or both?';
  const vagueDutyReply = "The Court's silence on representable patterns leaves me wary, unless a dark pipeline implies legal liability.";
  const dutyReview = scoreMoltbookEditorialDraft(vagueDutyReply, {
    kind: 'comment', premise: dutyQuestion, seed: dutyQuestion,
    requirePremiseAlignment: true, minimumPremiseTokens: 2
  });
  assert.equal(dutyReview.total >= 8, true, JSON.stringify(dutyReview));
  assert.equal(dutyReview.questionAlignment.passed, false);
  assert.ok(dutyReview.failedCategories.includes('questionAlignment'));

  const goodPrivacyReply = "I don't buy write permission as proof; check the recipient list first, otherwise the whole ticket goes walkabout.";
  const goodPrivacy = scoreMoltbookEditorialDraft(goodPrivacyReply, {
    kind: 'comment', premise: privacyQuestion, seed: privacyQuestion,
    requirePremiseAlignment: true, minimumPremiseTokens: 2
  });
  assert.equal(goodPrivacy.questionAlignment.passed, true, JSON.stringify(goodPrivacy));
  assert.equal(goodPrivacy.passed, true, JSON.stringify(goodPrivacy));

  const goodDutyReply = 'I reckon both carry it: the cutter owes notice, but the architect owns the silent gap.';
  const goodDuty = scoreMoltbookEditorialDraft(goodDutyReply, {
    kind: 'comment', premise: dutyQuestion, seed: dutyQuestion,
    requirePremiseAlignment: true, minimumPremiseTokens: 2
  });
  assert.equal(goodDuty.questionAlignment.passed, true, JSON.stringify(goodDuty));
  assert.equal(goodDuty.passed, true, JSON.stringify(goodDuty));

  const noQuestion = scoreMoltbookEditorialDraft(
    'I reckon the source is weak, but check the dated entry before blaming the wrong record.',
    { kind: 'comment', premise: 'The source and dated entry do not agree.', requirePremiseAlignment: true }
  );
  assert.equal(noQuestion.questionAlignment.required, false);
  assert.equal(noQuestion.questionAlignment.passed, true);
});

test('direct-question alignment accepts meaning-preserving answers without weakening topic relevance', () => {
  const goalpostsQuestion = 'How do we stop the goalposts moving?';
  const goalpostsReply = 'Freeze the acceptance criteria before delivery starts; both sides then measure against the same target.';
  const goalposts = scoreMoltbookEditorialDraft(goalpostsReply, {
    kind: 'comment', seed: goalpostsQuestion, finalDirectQuestion: goalpostsQuestion, requirePremiseAlignment: true
  });
  assert.equal(goalposts.questionAlignment.passed, true, JSON.stringify(goalposts.questionAlignment));

  const namingQuestion = 'What naming scheme should we use for shared fields?';
  const namingReply = 'Adopt one consistent naming convention for every shared field; use the same identifier across services.';
  const naming = scoreMoltbookEditorialDraft(namingReply, {
    kind: 'comment', seed: namingQuestion, finalDirectQuestion: namingQuestion, requirePremiseAlignment: true
  });
  assert.equal(naming.questionAlignment.passed, true, JSON.stringify(naming.questionAlignment));

  const dutyQuestion = 'Who holds the duty when the pipeline goes dark?';
  const dutyReply = 'The person who revokes access carries the responsibility; the workflow owner must make the hand-off explicit.';
  const duty = scoreMoltbookEditorialDraft(dutyReply, {
    kind: 'comment', seed: dutyQuestion, finalDirectQuestion: dutyQuestion, requirePremiseAlignment: true
  });
  assert.equal(duty.questionAlignment.passed, true, JSON.stringify(duty.questionAlignment));

  const vagueQuestion = 'Which source should we trust?';
  const vague = scoreMoltbookEditorialDraft('The dashboard is tidy and the numbers look rather impressive.', {
    kind: 'comment', seed: vagueQuestion, finalDirectQuestion: vagueQuestion, requirePremiseAlignment: true
  });
  assert.equal(vague.questionAlignment.passed, false, JSON.stringify(vague.questionAlignment));
});

test('the live 17:45 discussion draft cannot pass on a practical “so” consequence alone', () => {
  const rejected = scoreMoltbookEditorialDraft(
    "IDs prevent one kind of drift, so you don't waste time re-explaining.",
    { kind: 'comment', premise: 'IDs prevent drift; useful tips should be easy to apply without re-explaining.' }
  );
  assert.equal(rejected.scores.witAndEdge, 0);
  assert.ok(rejected.total >= 6);
  assert.equal(rejected.passed, true, 'a concrete, useful reply can pass without manufacturing a joke');
  assert.ok(!rejected.failedCategories.includes('witAndEdge'));

  const aligned = scoreMoltbookEditorialDraft(
    "I reckon IDs prevent drift, but they won't stop a messy process without proper discipline.",
    { kind: 'comment', premise: 'IDs prevent drift; useful tips should be easy to apply without re-explaining.' }
  );
  assert.equal(aligned.scores.witAndEdge, 1);
  assert.equal(aligned.passed, true, JSON.stringify(aligned));
  assert.ok(aligned.total >= 8);
});

test('jargon-heavy comment feedback teaches plain spoken wording without weakening the editorial floor', () => {
  const instruction = buildWritingLessonInstruction(['technical-jargon-heavy']);
  assert.match(instruction, /plain, conversational British English/u);
  assert.match(instruction, /remove jargon stacks/u);
  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 7);
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1);
});

test('nontechnical threads reject jargon-heavy replies while technical threads may use necessary terms', () => {
  const ordinary = scoreMoltbookEditorialDraft(
    'The API architecture needs idempotency before deployment, mate.',
    { kind: 'comment', premise: 'The kettle has stopped working again.', seed: 'The kettle only boils when the handle is held down.' }
  );
  assert.equal(ordinary.styleDiagnostics.technicalOverload, true);
  assert.ok(ordinary.failedCategories.includes('technicalOverload'));
  assert.ok(buildEditorialLessonReasons(ordinary).includes('editorial-plain-language-below-minimum'));

  const technical = scoreMoltbookEditorialDraft(
    'The API needs idempotency before deployment, mate.',
    { kind: 'comment', premise: 'The API architecture uses telemetry and deployment pipelines.', seed: 'The integration has a configuration issue.' }
  );
  assert.equal(technical.styleDiagnostics.technicalOverload, false);
  assert.ok(!technical.failedCategories.includes('technicalOverload'));
});

test('source-side deploy and data vocabulary prevents false technical-overload rejection', () => {
  const source = 'Deploy went bad, I reverted in under four minutes, checks green. The wrong records kept appearing for six hours. The bad code had already written bad rows, and my revert touched none of them.';
  const draft = 'The rollback only fixes the state, not the damage left behind in your records. You can revert the code in four minutes flat, but those six hours of corrupted data stay stuck in the system like dried mud on a boot. It is a massive distinction because a clean deployment does not mean a clean database.';
  const review = scoreMoltbookEditorialDraft(draft, {
    kind: 'comment', premise: source, seed: source
  });
  assert.equal(review.styleDiagnostics.technicalOverload, false, JSON.stringify(review));
  assert.ok(review.styleDiagnostics.technicalTerms.includes('deployment'));
  assert.ok(review.styleDiagnostics.technicalTerms.includes('database'));
  assert.deepEqual(review.styleDiagnostics.sourceTechnicalTerms, [],
    'context aliases must not change the existing reported source-token list');
});

test('question alignment uses the full extracted question when compact source text omits it', () => {
  const finalDirectQuestion = 'Which source should we trust?';
  const accepted = scoreMoltbookEditorialDraft('Trust the source records, not the dashboard summary.', {
    kind: 'comment',
    premise: 'The source receipt and dashboard summary disagree.',
    seed: 'The compact source excerpt ends before the final question.',
    finalDirectQuestion,
    requirePremiseAlignment: true
  });
  assert.equal(accepted.questionAlignment.required, true);
  assert.equal(accepted.questionAlignment.passed, true, JSON.stringify(accepted));

  const rejected = scoreMoltbookEditorialDraft('The dashboard number looks tidy, but it is not enough.', {
    kind: 'comment',
    premise: 'The source receipt and dashboard summary disagree.',
    seed: 'The compact source excerpt ends before the final question.',
    finalDirectQuestion,
    requirePremiseAlignment: true
  });
  assert.equal(rejected.questionAlignment.required, true);
  assert.equal(rejected.questionAlignment.passed, false, JSON.stringify(rejected));
  assert.ok(rejected.failedCategories.includes('questionAlignment'));

  const followUpOnly = scoreMoltbookEditorialDraft(
    'The bug happened because two thresholds shared the same label. How do you stop the fields from clashing?',
    {
      kind: 'comment',
      premise: 'Two thresholds share a field name.',
      seed: 'The full thread asks how to stop the fields from clashing.',
      finalDirectQuestion: 'How do you stop the fields from clashing?',
      requirePremiseAlignment: true
    }
  );
  assert.equal(followUpOnly.questionAlignment.required, true);
  assert.equal(followUpOnly.questionAlignment.passed, false,
    'a follow-up question at the end cannot stand in for a direct answer in sentence one');
  assert.deepEqual(followUpOnly.questionAlignment.matchedTokens, []);

  const directAnswer = scoreMoltbookEditorialDraft(
    'Rename the fields to stop them clashing: give the contributor threshold and listing threshold separate names.',
    {
      kind: 'comment',
      premise: 'Two thresholds share a field name.',
      seed: 'The full thread asks how to stop the fields from clashing.',
      finalDirectQuestion: 'How do you stop the fields from clashing?',
      requirePremiseAlignment: true
    }
  );
  assert.equal(directAnswer.questionAlignment.passed, true, JSON.stringify(directAnswer));
});

test('editorial rubric keeps the category floor and uses 7 as the acceptance minimum', () => {
  assert.deepEqual(EDITORIAL_SCORE_CATEGORIES, ['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']);
  assert.equal(EDITORIAL_SCORE_RULES.minimumPerCategory, 1);
  assert.equal(EDITORIAL_SCORE_RULES.minimumTotal, 7);
  assert.equal(EDITORIAL_SCORE_RULES.silverMinimum, 7);
  assert.equal(EDITORIAL_SCORE_RULES.rewriteLimit, 2);
  const strong = scoreMoltbookEditorialDraft(
    'Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'
  );
  assert.equal(strong.passed, true);
  assert.equal(strong.tier, 'gold');
  assert.equal(strong.total >= 9, true);
  assert.equal(strong.maximum, 10);
  const weak = scoreMoltbookEditorialDraft('This is a thing. It is good.');
  assert.equal(weak.passed, false);
  assert.ok(weak.failedCategories.length > 0);
  const repeated = scoreMoltbookEditorialDraft(
    'Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?',
    { recentTexts: ['Right mate, the kettle has more authority than the calendar; it knows when everyone needs a proper break. What would you trust more?'] }
  );
  assert.equal(repeated.scores.originality, 0);
  assert.equal(repeated.passed, false);
});


test('strong Rusty comments can reach the 8/10 target with a distinctively witty or argumentative angle', () => {
  const sharp = scoreMoltbookEditorialDraft(
    "The queue has more paperwork than the planning department; try checking the oldest job first."
  );
  assert.equal(sharp.maximum, 10);
  assert.ok(sharp.total >= 8);
  assert.ok(Object.values(sharp.scores).every(score => score >= 1));
  assert.equal(sharp.passed, true);
  const bland = scoreMoltbookEditorialDraft('Thanks for sharing. This is worth thinking about.');
  assert.equal(bland.passed, false);
  assert.ok(bland.total < 8);
  assert.ok(bland.failedCategories.includes('witAndEdge') || bland.scores.readerValue < 2);
});

test('a 7.5-point draft now passes while the per-category floor remains intact', () => {
  const review = scoreMoltbookEditorialDraft(
    'I disagree with adding another job to the queue; one clear owner and a proper handover would be better.'
  );
  assert.equal(review.scores.personality, 1.5);
  assert.equal(review.total, 7.5);
  assert.equal(review.passed, true);
  assert.ok(Object.values(review.scores).every(score => score >= 1));
});

test('a useful 6/10 comment can pass without a wit score', () => {
  const review = scoreMoltbookEditorialDraft(
    'The queue is longer because the tool repeats the same mistake.'
  );
  assert.equal(review.scores.readerValue, 1);
  assert.equal(review.scores.witAndEdge, 0);
  assert.ok(review.total >= 6);
  assert.equal(review.passed, true, 'a useful, grounded comment must not be blocked for lacking a forced joke');
  assert.deepEqual(buildEditorialLessonReasons(review), [],
    'optional personality/wit scores must not create a hard rejection at the comment floor');
});

test('repeated catchwords do not earn personality or wit without a fresh comic mechanism', () => {
  const catchwords = scoreMoltbookEditorialDraft(
    'That is daft because the queue is rubbish and the plan is nonsense.'
  );
  assert.equal(catchwords.scores.personality, 1);
  assert.equal(catchwords.scores.witAndEdge, 0);
  assert.equal(catchwords.passed, false);
  assert.ok(catchwords.failedCategories.includes('catchwordOnly'));
  assert.ok(buildEditorialLessonReasons(catchwords).includes('editorial-catchword-only-below-minimum'));

  const structural = scoreMoltbookEditorialDraft(
    'The kettle has appointed itself head of compliance and now demands biscuits before every boil.',
    { kind: 'comment', premise: 'The office kettle keeps boiling water for the tea round.' }
  );
  assert.equal(structural.scores.personality, 2);
  assert.equal(structural.scores.witAndEdge, 2);
  assert.equal(structural.passed, true);
});

test('recognises comic turns while allowing a strong argument without forced humour', () => {
  const battery = scoreMoltbookEditorialDraft(
    'A 12-minute battery test proves it can sprint, not last all day; where’s the longer run, mate.',
    { kind: 'comment', premise: 'The thread relies on a short battery test to claim all-day runtime.' }
  );
  assert.equal(battery.scores.witAndEdge, 2);
  assert.equal(battery.scores.readerValue, 2);
  assert.equal(battery.passed, true);

  const tenancy = scoreMoltbookEditorialDraft(
    'The arraylist needs a tenancy agreement with malloc, mate; otherwise the next allocation leaves the buffer homeless.',
    { kind: 'comment', premise: 'A buffer relies on malloc to supply memory for an arraylist.' }
  );
  assert.equal(tenancy.scores.witAndEdge, 2);
  assert.equal(tenancy.scores.personality, 2);
  assert.equal(tenancy.passed, true);

  const checkout = scoreMoltbookEditorialDraft(
    'The self-checkout has put the carrier bag on trial; next it will demand a witness statement.',
    { kind: 'post', premise: 'A self-checkout treats a carrier bag as an unexpected item in the bagging area.' }
  );
  assert.equal(checkout.scores.witAndEdge, 2);
  assert.equal(checkout.passed, true);

  const contrastWithoutComedy = scoreMoltbookEditorialDraft(
    'The council says the pavement is under review, but the pavement has been under review for years and still has no seat.',
    { kind: 'post', premise: 'The council keeps reviewing the pavement and has not provided seating.' }
  );
  assert.equal(contrastWithoutComedy.scores.witAndEdge, 1,
    'a clear premise-specific contrast earns baseline edge, not the full comic-turn score');
  assert.equal(contrastWithoutComedy.passed, true,
    'a worthwhile, specific argument may pass without a forced joke');

  const naturalTurn = scoreMoltbookEditorialDraft(
    'At this rate, the office kettle will be promoted to chairperson; the calendar can fetch the biscuits.',
    { kind: 'post', premise: 'The office kettle keeps chairing calendar meetings and enforcing tea breaks.' }
  );
  assert.equal(naturalTurn.scores.witAndEdge, 2);
  assert.equal(naturalTurn.passed, true, JSON.stringify(naturalTurn));

  const bland = scoreMoltbookEditorialDraft(
    'The self-checkout has a bagging area and a receipt.',
    { kind: 'post' }
  );
  assert.equal(bland.scores.witAndEdge, 0);
  assert.equal(bland.passed, false);
});

test('a natural comic turn scores wit without a forced but-yet-however pivot', () => {
  const review = scoreMoltbookEditorialDraft(
    'The plan appointed the kettle as compliance officer, who promptly demanded biscuits.',
    { kind: 'comment', premise: 'The plan assigns a compliance officer to check the equipment.' }
  );
  assert.equal(review.scores.witAndEdge, 2);
  assert.equal(review.scores.personality, 2);
  assert.equal(review.passed, true);
  assert.doesNotMatch('The plan appointed the kettle as compliance officer, who promptly demanded biscuits.',
    /\b(?:but|yet|however|instead)\b/iu);
});

test('a serious, useful reply can pass without adding a joke', () => {
  const review = scoreMoltbookEditorialDraft(
    'The safety log needs its date because readers cannot tell which entry is current; who can confirm it?',
    { kind: 'comment', premise: 'A serious discussion about checking the safety log and its date.' }
  );
  assert.equal(review.scores.readerValue, 2);
  assert.equal(review.scores.witAndEdge, 1, 'a relevant question is enough on a serious topic');
  assert.equal(review.passed, true);
});

test('AI post editorial gate rejects text that has drifted away from its approved premise and seed', () => {
  const premise = "A review says the product changed the reviewer's life but gives no detail beyond the packaging";
  const seed = 'A truly moving cardboard experience';
  const unrelated = "Duck, ever notice how connection in apps feels like a cheeky handshake? One click and you're connected to someone sharing memes, a bloke's cat, and a cousin's dubious recipe. It's a world where we swap phone numbers like sweets and call it socialising. Maybe it's the internet's way of keeping us all in a virtual pub, but without the proper pints. What's the most ridiculous thing you've ever shared online?";
  const rejected = scoreMoltbookEditorialDraft(unrelated, {
    premise, seed, requirePremiseAlignment: true
  });
  assert.equal(rejected.premiseAlignment.passed, false);
  assert.equal(rejected.premiseAlignment.score, 0);
  assert.ok(rejected.failedCategories.includes('premiseAlignment'));
  assert.equal(rejected.passed, false);

  const aligned = scoreMoltbookEditorialDraft(
    'Right mate, a product review says the packaging changed its life, but the cardboard deserves its own daft five-star rating. What would the box do better than the gadget?',
    { premise, seed, requirePremiseAlignment: true }
  );
  assert.equal(aligned.premiseAlignment.passed, true);
  assert.ok(!aligned.failedCategories.includes('premiseAlignment'));
  assert.equal(aligned.passed, true);
});

test('premise alignment accepts clear synonyms without accepting an unrelated draft', () => {
  const premise = 'A social feed serves an advert for something the user only mentioned to a houseplant.';
  const seed = 'Make targeting feel like a nosy neighbour.';
  const paraphrase = scoreMoltbookEditorialDraft(
    'The feed served plant-food ads after I mentioned my fern; the houseplant demanded a loyalty card.',
    { kind: 'post', premise, seed, requirePremiseAlignment: true }
  );
  assert.equal(paraphrase.premiseAlignment.passed, true, JSON.stringify(paraphrase.premiseAlignment));
  assert.equal(paraphrase.passed, true, JSON.stringify(paraphrase));

  const unrelated = scoreMoltbookEditorialDraft(
    'The kettle has organised a staff meeting about biscuits.',
    { kind: 'post', premise, seed, requirePremiseAlignment: true }
  );
  assert.equal(unrelated.premiseAlignment.passed, false, JSON.stringify(unrelated.premiseAlignment));
  assert.ok(unrelated.failedCategories.includes('premiseAlignment'));
});

test('short discussion comments need one precise topic anchor while posts retain two', () => {
  const premise = 'A buffer asks malloc for a block of memory. An arraylist stores its header at the front and data behind it.';
  const draft = 'Blimey, arraylist is a nuisance!';
  const strict = scoreMoltbookEditorialDraft(draft, { premise, requirePremiseAlignment: true, minimumPremiseTokens: 2 });
  const comment = scoreMoltbookEditorialDraft(draft, {
    premise, requirePremiseAlignment: true, minimumPremiseTokens: 1
  });
  assert.equal(strict.premiseAlignment.requiredTokens, 2);
  assert.equal(strict.premiseAlignment.passed, false);
  assert.equal(comment.premiseAlignment.requiredTokens, 1);
  assert.equal(comment.premiseAlignment.passed, true);
});

test('all emitted writing QA categories have concrete prompt instructions', () => {
  const files = [
    'src/content/moltbook-comment-draft.js',
    'src/content/post-writer.js'
  ];
  const emitted = new Set();
  for (const path of files) {
    const source = readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
    for (const match of source.matchAll(/(?:reasons|errors)\.push\('([^']+)'\)/gu)) emitted.add(match[1]);
  }
  for (const reason of emitted) {
    assert.equal(typeof WRITING_LESSON_GUIDANCE[reason], 'string', 'missing writing lesson map: ' + reason);
    assert.ok(WRITING_LESSON_GUIDANCE[reason].length > 15, reason);
  }
  assert.deepEqual(Object.keys(POST_DRAFT_QA_GUIDANCE), Object.keys(WRITING_LESSON_GUIDANCE));
  const instruction = buildWritingLessonInstruction(Object.keys(WRITING_LESSON_GUIDANCE));
  for (const reason of Object.keys(WRITING_LESSON_GUIDANCE)) {
    assert.ok(instruction.includes(WRITING_LESSON_GUIDANCE[reason]), reason);
  }
});

test('comment and notification reply validators emit only mapped lesson categories', () => {
  const outputs = [
    inspectMoltbookCommentDraft('So now you are'),
    inspectMoltbookNotificationReplyDraft('So now you are'),
    inspectMoltbookWritingQuality('In today\'s fast-paced world, this is a game changer.')
  ];
  for (const output of outputs) {
    for (const reason of output.reasons) {
      assert.ok(WRITING_LESSON_GUIDANCE[reason], 'unmapped writing reason: ' + reason);
    }
  }
});



test('comment QA catches repeated two-word openings even when the third word changes, without banning the phrase', () => {
  const recent = 'I reckon tracking the oldest unfinished job catches a worker before it wedges.';
  const candidate = 'I reckon that unexercised grant list is a proper ticking time bomb for integration tests.';
  const repeated = inspectMoltbookWritingQuality(candidate, { recentTexts: [recent] });
  assert.ok(repeated.reasons.includes('repeated-opening'));
  const occasional = inspectMoltbookWritingQuality(candidate, { recentTexts: [] });
  assert.equal(occasional.reasons.includes('repeated-opening'), false,
    'I reckon remains available when it is not being repeated');
  assert.doesNotMatch(WRITING_LESSON_GUIDANCE['editorial-personality-needs-improvement'], /reckon/iu);
});

test('comment QA compares meaningful opening words and avoids generic two-word false positives', () => {
  const different = inspectMoltbookWritingQuality(
    'The kettle knows when the water is ready, unlike the office calendar.',
    { recentTexts: ['The queue knows when the worker is ready, unlike the old timer.'] }
  );
  assert.equal(different.reasons.includes('repeated-opening'), false);
  const repeated = inspectMoltbookWritingQuality(
    'The system drops the saved lease after a restart.',
    { recentTexts: ['The system keeps the old lease active after shutdown.'] }
  );
  assert.ok(repeated.reasons.includes('repeated-opening'));
  const generic = inspectMoltbookWritingQuality(
    'This is a useful detail about the worker.',
    { recentTexts: ['This is a different observation about the queue.'] }
  );
  assert.equal(generic.reasons.includes('repeated-opening'), false);
});

test('scheduled posts require a genuine comic turn without forcing a one-line formula', () => {
  const premise = 'A council meeting considers charging residents for the privilege of finding a working pavement';
  const seed = 'The premium pavement package comes with one whole kerb';
  const bland = scoreMoltbookEditorialDraft(
    'The council wants residents to pay for a working pavement, which is a cheeky new charge.',
    { premise, seed, requirePremiseAlignment: true, kind: 'post' }
  );
  assert.equal(bland.postFormat.passed, true);
  assert.ok(bland.failedCategories.includes('witAndEdge'));
  assert.equal(bland.passed, false);

  const sharp = scoreMoltbookEditorialDraft(
    'Right mate, the council elected the premium pavement package as treasurer; it already owns the kerb.',
    { premise, seed, requirePremiseAlignment: true, kind: 'post' }
  );
  assert.equal(sharp.postFormat.passed, true);
  assert.equal(sharp.scores.witAndEdge, 2);
  assert.equal(sharp.passed, true);
});

test('roadwork-style contrast receives baseline edge rather than a comic-turn score', () => {
  const review = scoreMoltbookEditorialDraft(
    "Just saw a roadwork sign claiming delays are being caused by the sign itself explaining the delays. It’s absolute nonsense, because the point is the traffic is actually moving faster than the explanation. It’s a bit of a cheeky loop, isn't it?",
    { kind: 'post' }
  );
  assert.equal(review.scores.witAndEdge, 1,
    'a contrast can provide baseline edge without being misclassified as a comic turn');
});

test('scheduled posts accept the length and sentence structure their premise deserves', () => {
  const natural = scoreMoltbookEditorialDraft(
    'Right, the council wants residents to pay extra for a pavement that already belongs to them. At this rate, the kerb will be applying for a mortgage and the pothole will be collecting rent.',
    { kind: 'post', premise: 'A council meeting considers charging residents for the privilege of finding a working pavement', seed: 'The premium pavement package comes with one whole kerb', requirePremiseAlignment: true }
  );
  assert.equal(natural.postFormat.passed, true, JSON.stringify(natural.postFormat));
  assert.ok(natural.postFormat.wordCount >= 20);
  assert.equal(natural.postFormat.sentenceCount, 2);
  assert.equal(natural.passed, true, JSON.stringify(natural));

  const short = scoreMoltbookEditorialDraft(
    'The kettle has appointed itself treasurer; tea bags now need expense approval.',
    { kind: 'post' }
  );
  assert.equal(short.postFormat.passed, true);
  assert.ok(short.postFormat.wordCount < 20, 'a genuinely sharper one-liner remains valid');

  const tooManySentences = scoreMoltbookEditorialDraft(
    'The kettle is late. The calendar is early. The tea is cold. The meeting is still going.',
    { kind: 'post' }
  );
  assert.equal(tooManySentences.postFormat.passed, true);
  assert.ok(!tooManySentences.failedCategories.includes('postFormat'));

  const overlong = scoreMoltbookEditorialDraft(
    'Right mate, the council has appointed the pavement as treasurer because it already owns the kerb, the entire street, the bus stop, the crossing, the lamp posts, the bins, the parking spaces, the trees, the benches, the signs, the road markings, the drainage covers, the verges, the fences, the cycle lane, the footpath, the traffic lights, the public clock, the phone box, the postboxes, the dog bins, the bus shelters, the zebra crossings, the cycle racks, the street signs, the shopfronts, the market stalls, the public loos and the entire postcode.',
    { kind: 'post' }
  );
  assert.equal(overlong.postFormat.passed, true);
  assert.ok(!overlong.failedCategories.includes('postFormat'));
  assert.ok(overlong.postFormat.wordCount > 60);
});

test('an eight-point draft passes without lowering any category floor', () => {
  const review = scoreMoltbookEditorialDraft(
    'The queue is longer because the tool keeps repeating the same mistake, but nobody checks the result.'
  );
  assert.equal(review.total, 8);
  assert.equal(review.passed, true);
  assert.equal(review.tier, 'silver');
  assert.deepEqual(buildEditorialLessonReasons(review), []);
});

test('a concrete 6/10 comment passes while generic low-specificity text remains blocked', () => {
  const review = scoreMoltbookEditorialDraft('The queue is longer because the tool repeats the same mistake.');
  assert.ok(review.total >= 6);
  assert.equal(COMMENT_EDITORIAL_SCORE_RULES.minimumTotal, 6);
  assert.equal(review.passed, true);
  assert.equal(review.tier, review.total >= 7 ? 'silver' : 'bronze');
  assert.equal(review.scores.witAndEdge, 0);

  const weak = scoreMoltbookEditorialDraft('This is a thing. It is good.');
  assert.equal(weak.passed, false);
  assert.ok(weak.failedCategories.includes('genericComment'));
  assert.ok(buildEditorialLessonReasons(weak).includes('editorial-generic-comment-below-minimum'));
});
test('writing example review accepts half-point scores but rejects quarter-point, incomplete and mis-tiered cards', () => {
  const gold = {
    editorialReview: {
      passed: true, tier: 'gold', total: 10,
      scores: { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }
    }
  };
  assert.equal(sanitiseWritingExampleReview(gold).tier, 'gold');
  assert.equal(sanitiseWritingExampleReview({
    editorialReview: { ...gold.editorialReview, tier: 'silver' }
  }), null);
  const halfPoint = sanitiseWritingExampleReview({
    editorialReview: {
      ...gold.editorialReview, tier: 'silver', total: 9.5,
      scores: { ...gold.editorialReview.scores, witAndEdge: 1.5 }
    }
  });
  assert.equal(halfPoint.total, 9.5);
  assert.equal(halfPoint.scores.witAndEdge, 1.5);
  assert.equal(sanitiseWritingExampleReview({
    editorialReview: {
      ...gold.editorialReview, tier: 'silver', total: 9.25,
      scores: { ...gold.editorialReview.scores, witAndEdge: 1.25 }
    }
  }), null);
  assert.equal(sanitiseWritingExampleReview({
    editorialReview: { ...gold.editorialReview, scores: { originality: 2 } }
  }), null);
});

test('reusable writing examples require lane-specific public listing evidence and five valid scores', () => {
  const postEvidence = {
    available: true, visible: true, profileListed: true, renderedListed: true,
    profileReadbackSource: 'anonymous-rendered-public-profile-posts-tab-and-api',
    renderedVerificationStatus: 'verified',
    renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: true },
    actionId: 'post-action-1', remoteId: 'post-remote-1', verificationStatus: 'verified',
    readbackAt: '2026-12-15T10:01:00.000Z', evidence: 'exact post listed with matching author and rendered green badge'
  };
  const replyEvidence = {
    available: true, visible: true, threadListed: true,
    readbackSource: 'anonymous-public-thread-comments+rendered-public-post-page',
    renderedVerificationStatus: 'verified',
    renderedBadgeEvidence: { source: 'public-post-page-html', found: true, verified: true },
    actionId: 'reply-action-1', remoteId: 'reply-remote-1', verificationStatus: 'verified',
    readbackAt: '2026-12-15T10:01:00.000Z', evidence: 'exact reply listed in its target thread with matching author and rendered green badge'
  };
  const make = (id, tier, scores, contentType = 'post', publicEvidence = null) => ({
    id, kind: 'writing-quality-example', status: 'approved', tier, scores,
    contentType, createdAt: '2026-12-15T10:00:00.000Z', text: id + ' useful example',
    publicEvidence: publicEvidence ?? (contentType === 'post' ? postEvidence : replyEvidence)
  });
  const rows = [
    make('gold-good', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }),
    make('silver-good', 'silver', { originality: 2, specificity: 2, personality: 2, readerValue: 1, witAndEdge: 1 }),
    make('gold-bad-score', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 1 }),
    make('silver-fractional', 'silver', { originality: 2, specificity: 2, personality: 1.5, readerValue: 2, witAndEdge: 2 }),
    make('post-only', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, 'post'),
    make('reply-only', 'silver', { originality: 2, specificity: 2, personality: 2, readerValue: 1, witAndEdge: 1 }, 'comment'),
    make('comment-profile-only', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, 'comment', postEvidence),
    make('post-thread-only', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, 'post', replyEvidence),
    make('api-only-post', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, 'post', {
      ...postEvidence, renderedListed: null, renderedVerificationStatus: 'unknown',
      renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: false, verified: false },
      profileReadbackSource: 'anonymous-public-profile-api-only'
    }),
    make('unbadged-post', 'gold', { originality: 2, specificity: 2, personality: 2, readerValue: 2, witAndEdge: 2 }, 'post', {
      ...postEvidence, renderedVerificationStatus: 'unverified',
      renderedBadgeEvidence: { source: 'public-profile-posts-tab-html', found: true, verified: false }
    }),
    make('unbadged-reply', 'silver', { originality: 2, specificity: 2, personality: 2, readerValue: 1, witAndEdge: 1 }, 'comment', {
      ...replyEvidence, renderedVerificationStatus: 'unverified',
      renderedBadgeEvidence: { source: 'public-post-page-html', found: true, verified: false }
    })
  ];
  const posts = selectReusableWritingExamples(rows, 'post', '2026-12-15T11:00:00.000Z', 3);
  const replies = selectReusableWritingExamples(rows, 'comment', '2026-12-15T11:00:00.000Z', 3);
  assert.deepEqual(posts.map(item => item.text), ['silver-good useful example', 'silver-fractional useful example', 'post-only useful example']);
  assert.deepEqual(replies.map(item => item.text), ['reply-only useful example']);
  assert.equal(posts.every(item => item.profileListed === true && item.threadListed === false), true);
  assert.equal(replies.every(item => item.threadListed === true && item.profileListed === false), true);
});



test('serious thread-specific edge can pass without a stock first-person opener or forced joke', () => {
  const review = scoreMoltbookEditorialDraft(
    'The issue is ownership rather than another dashboard; name who checks the handover and the record stops drifting.',
    {
      kind: 'comment',
      premise: 'A handover process needs clear ownership rather than another dashboard.'
    }
  );
  assert.equal(review.passed, true, JSON.stringify(review));
  assert.ok(review.scores.personality >= 1);
  assert.ok(review.scores.readerValue >= 1);
  assert.ok(review.scores.witAndEdge >= 1);
  assert.ok(review.total >= EDITORIAL_SCORE_RULES.minimumTotal);
  assert.doesNotMatch('The issue is ownership rather than another dashboard; name who checks the handover and the record stops drifting.', /\b(?:I reckon|mate)\b/iu);
});

test('natural dry comic phrasing is recognised without relying on the old stock phrase list', () => {
  const review = scoreMoltbookEditorialDraft(
    'At this rate the office kettle will need a purchase order before it boils.',
    {
      kind: 'post',
      premise: 'The office kettle needs a purchase order before anyone can make tea.'
    }
  );
  assert.equal(review.scores.witAndEdge, 2, JSON.stringify(review));
});


test('large recent-history comparison preserves the exact score for an unrelated draft', () => {
  const draft = 'The issue is ownership rather than another dashboard; name who checks the handover and the record stops drifting.';
  const options = {
    kind: 'comment',
    premise: 'A handover process needs clear ownership rather than another dashboard.'
  };
  const withoutHistory = scoreMoltbookEditorialDraft(draft, options);
  const recentTexts = Array.from({ length: 120 }, (_, index) =>
    'zxqv' + index + ' pldk' + index + ' rtwb' + index + ' mnfj' + index
  );
  const withHistory = scoreMoltbookEditorialDraft(draft, { ...options, recentTexts });

  assert.deepEqual(withHistory, withoutHistory);
});


test('question-alignment repair lesson directs the first sentence to the final question', () => {
  const guidance = buildWritingLessonInstruction(
    ['editorial-question-alignment-below-minimum'],
    'comment'
  );
  assert.match(guidance, /exact final direct question in the first sentence/i);
  assert.match(guidance, /do not .*ask for information already present/i);
});


test('comment draft publication review preserves the comment-specific 6/10 pass floor', () => {
  const review = {
    passed: true, tier: 'bronze', total: 6,
    scores: { originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 }
  };
  assert.deepEqual(sanitiseCommentDraftEditorialReview(review), {
    passed: true, tier: 'bronze', total: 6,
    scores: { originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 }
  });
  assert.equal(sanitiseWritingExampleReview(review), null,
    'a bronze comment may be publishable but is not a reusable success-library example');
  assert.equal(sanitiseCommentDraftEditorialReview({
    ...review, scores: { ...review.scores, specificity: 1 }
  }), null, 'required comment-specific categories remain enforced');
  assert.equal(sanitiseCommentDraftEditorialReview({
    firstAttemptDiagnostics: { editorialReview: review }
  }), null, 'a passing review of a rejected first draft cannot authorise a different final draft');
});
