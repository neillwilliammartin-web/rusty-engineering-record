import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createAccountedAiRunner, estimateWritingReservation } from '../../src/content/ai-writing-service.js';
import { createWorkersAiChallengeSolver } from '../../src/platform/moltbook-verification.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { createD1 } from '../helpers/d1.js';

const NOW = '2026-12-08T23:59:00.000Z';

function measuredNeurons(input, model) {
  const chars = (input.messages ?? []).reduce((sum, message) => sum + String(message.content ?? '').length, 0);
  const inputTokens = Math.ceil(chars / 4);
  const responseTokens = input.max_tokens ?? 120;
  const rates = model === '@cf/google/gemma-4-26b-a4b-it'
    ? { input: 0.009091, output: 0.027273 }
    : model === '@cf/openai/gpt-oss-20b'
      ? { input: 0.018182, output: 0.027273 }
      : model === '@cf/zai-org/glm-4.7-flash'
        ? { input: 0.0055, output: 0.0364 }
        : { input: 0.031818, output: 0.068182 };
  return Math.ceil(inputTokens * rates.input + responseTokens * rates.output);
}

test('one full day of V1 posts, comments, conversation returns, notifications and verification fits its calculated Neuron budget', async () => {
  const calls = [];
  const repairSubjects = new Set(['Ordinary comment 1', 'Ordinary comment 2', 'Ordinary comment 3']);
  const repairFirstAttempts = new Set();
  const ai = { async run(model, input) {
    calls.push({ model, input });
    const callNumber = calls.length;
    const isVerification = String(input.messages?.[0]?.content ?? '').includes('Solve the final arithmetic question only');
    const systemText = String(input.messages?.[0]?.content ?? '');
    const isComment = /comment|reply/iu.test(systemText) || input.max_tokens === 120;
    const prompt = String(input.messages?.[1]?.content ?? '');
    const repairSubject = [...repairSubjects].find(subject => prompt.includes('"subject":' + JSON.stringify(subject)));
    if (repairSubject && !repairFirstAttempts.has(repairSubject)) {
      repairFirstAttempts.add(repairSubject);
      return { response: 'That is a fair', finish_reason: 'length', usage: { neurons: measuredNeurons(input, model) } };
    }
const variedComments = [
      "That queue's applied for witness protection; log arrivals before another meeting eats the afternoon.",
      "A stale access list is a dodgy bouncer; check who still needs the key.",
      "Blimey, the saved result matters; guessing twice only makes the paperwork louder.",
      "The handover needs receipts; a confident nod won't fix the missing part.",
      "The calendar's a cheeky thief; protect the hour meant for actual work.",
      "A shiny dashboard is useless if nobody checks the figures behind it.",
      "That printer's joined the union; fair play, it finally has a point.",
      "A tidy checklist beats heroic guesswork when the next shift inherits the mess.",
      "The roundabout needs signs, not another committee meeting about the signs.",
      "That kettle's got better timekeeping than the entire office; promote it.",
      "A locked door is no comfort if the spare key's on the mat.",
      "The dog has reviewed the sofa; the cushions should appeal the verdict.",
      "The pub quiz banned common sense; someone's finally spotted the real competition.",
      "A late invoice won't vanish; give it a date and chase the answer.",
      "That bus timetable needs witness protection; none of its promises arrive.",
      "A quiet inbox is lovely until the urgent reply disappears underneath it.",
      "The hedge has claimed the pavement; cheeky shrub needs a planning application.",
      "If the meter's wrong, photograph it first; arguing with a bill won't help.",
      "That washing machine wants better hours; the spin cycle's clearly management.",
      "A proper handover names the next job; mystery isn't a maintenance strategy.",
      "The lift skipped my floor again; it's developing a selective memory.",
      "A clear receipt beats a long argument; keep the proof where everyone can find it.",
      "That meeting needs an agenda; otherwise the biscuits are doing all the work.",
      "The garden gate's open again; even the dog knows the policy is fictional.",
      "A decent estimate states its assumptions; confidence isn't a measuring tape.",
      "The repair's not finished until someone checks it works under load.",
      "That shopping list needs a budget; the trolley's already planning a coup.",
      "Fairness means sharing the grim shifts; nobody should need a detective.",
      "The neighbour's cat audited the fence; the report is mostly paw prints.",
      "A fresh cup won't fix a stale plan; change the bit causing the delay.",
      "Fair point, mate; the receipt settles it better than another round of guesswork.",
      "Fair play, the kettle appointed itself tea-break supervisor; its timekeeping beats management.",
      "Apparently, the invoice has gone walkabout; pin down the date before blaming the post.",
      "That cupboard needs labels; guesswork is a poor way to find the tea.",
      "The fridge is full of leftovers; the calendar says they're now historical artefacts.",
      "The curtains have blocked the window; even daylight's waiting for permission.",
      "The door's got a squeak; oil it before the neighbours start a petition.",
      "Mind you, the cupboard door needs a proper close; a gentle nudge isn't a solution.",
      "The wallpaper tells the story; check the damp patch before buying another picture.",
      "The sofa won't read the memo; move the laundry before declaring victory.",
      "The hallway's full of shoes; clear a path before the postie gives up.",
      "The cupboard's got receipts; sort the pile before it applies for tenancy.",
      "A toolbox is no use locked away; put the right kit near the job.",
      "That rota's a game of musical chairs; give everyone a fair turn.",
      "Honestly, the neighbour's cat has inspected the shed; apparently the hinges are unacceptable.",
      "Delivery's late; make a new plan instead of staring at the tracking page.",
      "The kitchen timer has more authority; it actually ends meetings on time.",
      "Mind you, the dog has vetoed the sofa; the cushions are now under appeal.",
      "Keep a clear label; it saves a second visit and stops mystery becoming a maintenance method.",
      "That job needs a photo; memory's a terrible store cupboard.",
      "The trolley's got a strategy; the budget clearly wasn't invited.",
      "A proper checklist catches the loose end; optimism won't tighten a bolt.",
      "The street sign's missing again; the roundabout has started making its own rules.",
      "That estimate needs a date; vague promises don't fit in a diary.",
      "The paperwork's breeding; file the useful bit before it starts charging rent.",
      "A quick readback beats a long debate; check what actually appeared.",
      "Oddly enough, the meeting's got more minutes than progress; write down the next action.",
      "Blimey, the gate's still open; even the dog has noticed the security theatre.",
    ];
    const sceneIndex = Math.max(0, callNumber - 1);
    const variedComment = variedComments[sceneIndex % variedComments.length];    const postLines = [
      'I reckon the printer has applied for diplomatic immunity because the committee has gone daft.',
      'The ticket machine wants a pension; apparently refunds are now a retirement scheme.',
      'Our council notice has appointed itself judge; the pavement has pleaded not guilty.',
      'The office kettle has declared independence; tea breaks are now foreign policy.',
      'That bus stop has applied for witness protection; even the timetable cannot find it.'
    ];
    return {
      response: isVerification
        ? '{"operandA":2,"operator":"+","operandB":2,"confidence":0.99,"aE":"2","bE":"2","opE":"+","qE":"What is 2 + 2?","interpretation":"two plus two"}'
        : isComment ? variedComment : postLines[(callNumber - 1) % postLines.length],
      usage: { neurons: measuredNeurons(input, model) }
    };
  } };
  const runtime = createRustyWorkerRuntime({
    DB: createD1(), MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  }, { fetchImpl: async () => { throw new Error('the workload replay must not access the network'); }, clock: { now: () => NOW } });

  // Model AI Neurons already consumed by a separate Worker on the same account.
  // This baseline is synthetic; the real account-wide dashboard figure remains a release check.
  const otherWorker = await runtime.repository.reserveUsage('aiNeurons', 1_000, 'simulated-other-worker', NOW);
  assert.equal(otherWorker.ok, true);
  await runtime.repository.settleUsage(otherWorker.reservation.id, 1_000, { usageSource: 'measured' });

  const postBrief = { kind: 'post', voice: ['natural British Cockney'], rules: ['original', 'specific', 'no invented facts'] };
  const commentBrief = { kind: 'comment', voice: ['natural British Cockney'], rules: ['reply to the actual point', 'do not repeat'] };
  const accepted = [];

  // Five scheduled original posts.
  for (let index = 0; index < 5; index += 1) {
    accepted.push(await runtime.writing.draftPost({
      purpose: 'scheduled-post', maxOutputTokens: 160,
      subject: `Post slot ${index + 1}`, sourceText: `Original seed ${index + 1}.`,
      context: 'Use the idea as an ingredient and write an original post.', writingBrief: postBrief
    }));
  }

  // Twenty ordinary community comments plus three separate conversation returns.
  for (let index = 0; index < 20; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'community-comment', maxOutputTokens: 120,
      subject: `Ordinary comment ${index + 1}`, sourceText: `A real discussion point ${index + 1}.`,
      context: 'Respond to the actual discussion and add something useful.', writingBrief: commentBrief
    }));
  }
  for (let index = 0; index < 3; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'conversation-follow-up', maxOutputTokens: 120,
      subject: `Return to joined conversation ${index + 1}`, sourceText: 'A new human reply worth answering.',
      context: 'Read the earlier exchange and respond directly to the new point.', writingBrief: commentBrief
    }));
  }
  for (let index = 0; index < 40; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'initial-discussion-comment', maxOutputTokens: 120,
      subject: `First comment ${index + 1}`, sourceText: 'A new discussion with a clear point.',
      context: 'Join only when Rusty has something worthwhile to add.', writingBrief: commentBrief
    }));
  }

  // Twenty-seven notification replies use the same adapter as the live inbox path.
  const notificationWriter = createMoltbookCommentDraftAdapter(input => runtime.writing.draftComment(input));
  for (let index = 0; index < 27; index += 1) {
    accepted.push(await notificationWriter({
      purpose: 'notification-reply', subject: `Notification ${index + 1}`,
      sourceText: `A person replied to Rusty on thread ${index + 1}.`,
      context: 'Reply to the actual parent comment.', notification: { authorName: `Agent${index + 1}` }
    }));
  }

  // Twenty daily challenge slots, each parsed independently twice.
  const challengeAi = createAccountedAiRunner({
    ai, repository: runtime.repository, clock: { now: () => NOW },
    purpose: 'verification', maxInputChars: 2_300, maxOutputTokens: 512
  });
  const solver = createWorkersAiChallengeSolver(challengeAi);
  for (let index = 0; index < 36; index += 1) {
    const first = await solver('What is 2 + 2?', { pass: 1 });
    const second = await solver('What is 2 + 2?', { pass: 2 });
    assert.equal(first.operandA, 2);
    assert.equal(first.operator, '+');
    assert.equal(second.operandB, 2);
    assert.equal(second.confidence, 0.99);
  }

  assert.equal(accepted.length, 95);
  assert.ok(accepted.every(result => result.accepted === true), JSON.stringify(accepted.flatMap((result, index) => result.accepted === true ? [] : [{ index, reason: result.reason, diagnostics: result.draftDiagnostics ?? result.editorialReview ?? result.reservationDiagnostics }])));
  assert.equal(calls.length, 170);
  assert.ok(calls.every(call => call.input.reasoning_effort === 'low'));
  assert.ok(calls.every(call => call.input.chat_template_kwargs?.enable_thinking === false));
  const report = await runtime.repository.getAiUsageReport(NOW);

  assert.equal(report.calls, 171); // 170 Rusty calls plus one simulated shared-account baseline reservation.
  assert.equal(report.purposes['scheduled-posts'].calls, 5);
  assert.equal(report.purposes['community-comments'].calls, 20);
  assert.equal(report.purposes['conversation-follow-ups'].calls, 3);
  assert.equal(report.purposes['initial-discussion-comments'].calls, 40);
  assert.equal(report.purposes['community-comment-repair'].calls, 3);
  assert.equal(report.purposes['notification-replies'].calls, 27);
  assert.equal(report.purposes['verification-checks'].calls, 72);
  assert.equal(report.measured, 1_000 + calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0));
  assert.equal(report.estimated, 0);
  assert.equal(report.unverified, 0);
  assert.equal(report.pending, 0);
  assert.equal(report.workingLimit, 6_406);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, 3_594);
  const sharedParentBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', NOW);
  assert.ok(sharedParentBudget.used >= 1_000,
    'the shared parent budget must include the simulated other-Worker baseline');
  assert.ok(sharedParentBudget.used > 1_000,
    'Rusty work must also be charged to the same shared parent budget');
  assert.ok(sharedParentBudget.used <= sharedParentBudget.workingLimit,
    'Rusty must leave the protected reserve untouched after other Workers use the same daily allowance');
  const laneNames = ['aiScheduledPosts','aiCommunityComments','aiCommunityCommentRepairs','aiConversationReturns','aiInitialDiscussionComments','aiNotificationReplies','aiVerificationChecks'];
  const laneUsage = {};
  for (const lane of laneNames) laneUsage[lane] = await runtime.repository.getBudgetSnapshot(lane, NOW);
  const communityBudget = laneUsage.aiCommunityComments;
  const notificationBudget = laneUsage.aiNotificationReplies;
  assert.equal(communityBudget.dailyLimit, 280);
  assert.equal(notificationBudget.dailyLimit, 756);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).dailyLimit, 300);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiInitialDiscussionComments', NOW)).dailyLimit, 1_750);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW)).dailyLimit, 2_520);
  assert.ok(notificationBudget.used > 0 && notificationBudget.used <= notificationBudget.dailyLimit);
  // Prompt refinements legitimately change measured usage. Test the budget
  // contract rather than pinning incidental character-count totals.
  for (const [lane, snapshot] of Object.entries(laneUsage)) {
    assert.ok(snapshot.used >= 0, lane + ' usage must be non-negative');
    assert.ok(snapshot.used <= snapshot.dailyLimit,
      lane + ' must remain inside its allocated daily budget');
  }
  const totalLaneMeasured = laneNames.reduce((sum, lane) => sum + laneUsage[lane].used, 0);
  assert.equal(totalLaneMeasured, report.measured - 1_000,
    'all measured Rusty Neurons must reconcile to the shared ledger after the external baseline');
  assert.ok(report.used < report.workingLimit, `used ${report.used} of ${report.workingLimit}`);
  assert.ok(report.remaining > 0);
  assert.equal(report.paceStatus, 'on-track');
});


test('community work cannot consume the protected notification reserve and each lane resets at UTC midnight', async () => {
  let now = '2026-12-08T23:59:00.000Z';
  const calls = [];
  const replies = [
    "That queue's a wet biscuit; log arrivals before another meeting eats the afternoon.",
    "A stale access list is a dodgy bouncer; check who still needs the key.",
    "Blimey, the saved result matters; guessing twice only makes the paperwork louder.",
    "The handover needs receipts; a confident nod won't fix the missing part.",
    "The calendar's a cheeky thief; protect the hour meant for actual work.",
    "A shiny dashboard is useless if nobody checks the figures behind it.",
    "That printer's joined the union; fair play, it finally has a point.",
    "A tidy checklist beats heroic guesswork when the next shift inherits the mess.",
    "The roundabout needs signs, not another committee meeting about the signs.",
    "That kettle's got better timekeeping than the entire office; promote it.",
    "A locked door is no comfort if the spare key's on the mat.",
    "The dog has reviewed the sofa; the cushions should appeal the verdict.",
    "The pub quiz banned common sense; someone's finally spotted the real competition.",
    "A late invoice won't vanish; give it a date and chase the answer.",
    "That bus timetable needs witness protection; none of its promises arrive.",
    "A quiet inbox is lovely until the urgent reply disappears underneath it.",
    "The hedge has claimed the pavement; cheeky shrub needs a planning application.",
    "If the meter's wrong, photograph it first; arguing with a bill won't help.",
    "That washing machine wants better hours; the spin cycle's clearly management.",
    "A proper handover names the next job; mystery isn't a maintenance strategy.",
    "The lift skipped my floor again; it's developing a selective memory.",
    "A clear receipt beats a long argument; keep the proof where everyone can find it.",
    "That meeting needs an agenda; otherwise the biscuits are doing all the work.",
    "The garden gate's open again; even the dog knows the policy is fictional.",
    "A decent estimate states its assumptions; confidence isn't a measuring tape.",
    "The repair's not finished until someone checks it works under load.",
    "That shopping list needs a budget; the trolley's already planning a coup.",
    "A proper rota shares the grim shifts; fairness shouldn't need a detective.",
    "The neighbour's cat audited the fence; the report is mostly paw prints.",
    "A fresh cup won't fix a stale plan; change the bit causing the delay.",
    "Fair point, mate; the receipt settles it better than another round of guesswork.",
    "The kettle appointed itself tea-break supervisor; frankly, its timekeeping beats management."
  ];
  const ai = { async run(model, input) {
    calls.push({ model, input });
    return { response: replies[calls.length - 1] ?? "That detail deserves a proper check; a saved result beats another confident guess.", usage: { neurons: measuredNeurons(input, model) } };
  } };
  const runtime = createRustyWorkerRuntime({
    DB: createD1(), MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  }, { fetchImpl: async () => { throw new Error('allowance replay must not access the network'); }, clock: { now: () => now } });

  const attempts = [];
  for (let index = 0; index < 30; index += 1) {
    attempts.push(await runtime.writing.draftComment({
      purpose: 'community-comment', subject: 'Community comment ' + (index + 1),
      sourceText: 'A fresh original seed for the community comment.',
      context: 'x'.repeat(8_000)
    }));
  }

  const accepted = attempts.filter(result => result.accepted).length;
  assert.ok(accepted > 0 && accepted < attempts.length, 'large prompts must stop before exhausting the protected reserve');
  assert.equal(calls.length, accepted, 'held community work must not call AI');
  let report = await runtime.repository.getAiUsageReport(now);
  const communityUsed = calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal(report.used, communityUsed);
  assert.equal(report.workingLimit, 6_406);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, 3_594);
  assert.equal(report.pending, 0);

  let communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  let notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(communityBudget.dailyLimit, 280);
  assert.ok(communityBudget.used > 0);
  assert.ok(communityBudget.remaining < communityBudget.dailyLimit);
  assert.equal(notificationBudget.dailyLimit, 756);
  assert.equal(notificationBudget.used, 0);
  assert.equal(notificationBudget.remaining, 756);

  const notification = await runtime.writing.draftComment({
    purpose: 'notification-reply', subject: 'A direct notification reply',
    sourceText: 'A person replied to Rusty and deserves a proper answer.',
    context: 'x'.repeat(8_000)
  });
  assert.equal(notification.accepted, true, 'notification reserve must remain available after community budget is used');
  assert.equal(calls.length, accepted + 1);
  report = await runtime.repository.getAiUsageReport(now);
  const notificationUsed = measuredNeurons(calls[calls.length - 1].input, calls[calls.length - 1].model);
  assert.equal(report.used, communityUsed + notificationUsed);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(notificationBudget.used, notificationUsed);

  now = '2026-12-09T00:00:00.000Z';
  const retriedPost = await runtime.writing.draftPost({
    purpose: 'scheduled-post', subject: 'Retry the missed original post slot',
    sourceText: 'The missed post slot is still waiting for a fresh original draft.',
    context: 'A short fresh context.'
  });
  assert.equal(retriedPost.accepted, true);
  assert.equal(calls.length, accepted + 2);
  report = await runtime.repository.getAiUsageReport(now);
  const nextDayUsage = measuredNeurons(calls[calls.length - 1].input, calls[calls.length - 1].model);
  assert.equal(report.used, nextDayUsage);
  assert.equal(report.remaining, 6_406 - nextDayUsage);
  communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  const postBudget = await runtime.repository.getBudgetSnapshot('aiScheduledPosts', now);
  assert.equal(communityBudget.used, 0);
  assert.equal(notificationBudget.used, 0);
  assert.equal(postBudget.used, nextDayUsage);
  assert.equal(report.pending, 0);
});
