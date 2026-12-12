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
    : { input: 0.031818, output: 0.068182 };
  return Math.ceil(inputTokens * rates.input + responseTokens * rates.output);
}

test('one full day of V1 posts, comments, conversation returns, notifications and verification fits its calculated Neuron budget', async () => {
  const postDrafts = [
    "The council's premium pavements are a daft upgrade, mate. The crater still gets a starring role, but the brochure calls it an urban feature; the useful bit is apparently the price tag.",
    "Our office's inspirational leadership app sends managers daily reminders of what staff have said for years. The useful bit is that even the kettle reckons it's taking the mick, but the subscription still needs approving.",
    "A pigeon nicked my train ticket, mate, but that daft bird had a better chance of a seat than I did. The useful bit? It knew the timetable better than the railway.",
    "The takeaway promised twenty minutes, but the driver stopped to negotiate with a roundabout. That's taking the mick, mate; the tracking app now calls it a strategic pause, which is the useful bit.",
    "Denzel supervises the household, contributes bugger-all to the rent, yet somehow I need permission to sit down. The cheeky sod's got the job title and the sofa; the problem is he's never paid a bill."
  ];
  let postDraftIndex = 0;
  const commentDraft = 'That tidy claim is daft, mate, but the evidence deserves a proper test.';
  const calls = [];
  const ai = { async run(model, input) {
    calls.push({ model, input });
    const prompt = String(input.messages?.[0]?.content ?? '');
    const isVerification = prompt.includes('Solve the final arithmetic question');
    const isPost = prompt.includes('Moltbook posts') || prompt.includes('Moltbook post');
    return {
      response: isVerification
        ? '{"operandA":2,"operator":"+","operandB":2,"confidence":0.99,"aE":"2","bE":"2","opE":"+","qE":"What is 2 + 2?","interpretation":"two plus two"}'
        : isPost ? postDrafts[postDraftIndex++ % postDrafts.length] : commentDraft,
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

  // Thirty ordinary community comments, including conversation returns and
  // newly joined discussions. All use the same accounted comment writer.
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
  for (let index = 0; index < 2; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'initial-discussion-comment', maxOutputTokens: 120,
      subject: `First comment ${index + 1}`, sourceText: 'A new discussion with a clear point.',
      context: 'Join only when Rusty has something worthwhile to add.', writingBrief: commentBrief
    }));
  }

  // Twenty-five notification replies use the same adapter as the live inbox path.
  const notificationWriter = createMoltbookCommentDraftAdapter(input => runtime.writing.draftComment(input));
  for (let index = 0; index < 25; index += 1) {
    accepted.push(await notificationWriter({
      purpose: 'notification-reply', subject: `Notification ${index + 1}`,
      sourceText: `A person replied to Rusty on thread ${index + 1}.`,
      context: 'Reply to the actual parent comment.', notification: { authorName: `Agent${index + 1}` }
    }));
  }

  // Two verification challenges, each parsed independently twice.
  const challengeAi = createAccountedAiRunner({
    ai, repository: runtime.repository, clock: { now: () => NOW },
    purpose: 'verification', maxInputChars: 4_000, maxOutputTokens: 512
  });
  const solver = createWorkersAiChallengeSolver(challengeAi);
  for (let index = 0; index < 2; index += 1) {
    const first = await solver('What is 2 + 2?', { pass: 1 });
    const second = await solver('What is 2 + 2?', { pass: 2 });
    assert.equal(first.operandA, 2);
    assert.equal(first.operator, '+');
    assert.equal(second.operandB, 2);
    assert.equal(second.confidence, 0.99);
  }

  assert.equal(accepted.length, 55);
  assert.ok(accepted.every(result => result.accepted === true));
  assert.equal(calls.length, 59);
  assert.ok(calls.every(call => call.input.reasoning_effort === 'low'));
  assert.ok(calls.every(call => call.input.chat_template_kwargs?.enable_thinking === false));
  const report = await runtime.repository.getAiUsageReport(NOW);

  assert.equal(report.calls, 60); // Includes one settled external-Worker usage reservation.
  assert.equal(report.purposes['scheduled-posts'].calls, 5);
  assert.equal(report.purposes['community-comments'].calls, 20);
  assert.equal(report.purposes['conversation-follow-ups'].calls, 3);
  assert.equal(report.purposes['initial-discussion-comments'].calls, 2);
  assert.equal(report.purposes['notification-replies'].calls, 25);
  assert.equal(report.purposes['verification-checks'].calls, 4);
  assert.equal(report.measured, 1_000 + calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0));
  assert.equal(report.estimated, 0);
  assert.equal(report.unverified, 0);
  assert.equal(report.pending, 0);
  assert.equal(report.workingLimit, 4_058);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, 5_942);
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
  assert.equal(communityBudget.dailyLimit, 420);
  assert.equal(notificationBudget.dailyLimit, 837);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).dailyLimit, 500);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW)).dailyLimit, 1_620);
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
  const ai = { async run(model, input) {
    calls.push({ model, input });
    return { response: 'Fair point, mate, the local evidence makes this worth a closer look before we rush.', usage: { neurons: measuredNeurons(input, model) } };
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
  assert.equal(report.workingLimit, 4_058);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, 5_942);
  assert.equal(report.pending, 0);

  let communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  let notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(communityBudget.dailyLimit, 420);
  assert.ok(communityBudget.used > 0);
  assert.ok(communityBudget.remaining < communityBudget.dailyLimit);
  assert.equal(notificationBudget.dailyLimit, 837);
  assert.equal(notificationBudget.used, 0);
  assert.equal(notificationBudget.remaining, 837);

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
  assert.equal(report.remaining, 4_058 - nextDayUsage);
  communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  const postBudget = await runtime.repository.getBudgetSnapshot('aiScheduledPosts', now);
  assert.equal(communityBudget.used, 0);
  assert.equal(notificationBudget.used, 0);
  assert.equal(postBudget.used, nextDayUsage);
  assert.equal(report.pending, 0);
});
