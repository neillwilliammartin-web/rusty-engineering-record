import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createAccountedAiRunner, estimateWritingReservation } from '../../src/content/ai-writing-service.js';
import { createWorkersAiChallengeSolver } from '../../src/platform/moltbook-verification.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { createD1 } from '../helpers/d1.js';

const NOW = '2026-12-08T23:59:00.000Z';

function measuredNeurons(input, model = '@cf/openai/gpt-oss-120b') {
  const chars = (input.messages ?? []).reduce((sum, message) => sum + String(message.content ?? '').length, 0);
  const inputTokens = Math.ceil(chars / 4);
  const responseTokens = input.max_tokens ?? 120;
  const inputRate = model === '@cf/google/gemma-4-26b-a4b-it' ? 0.009091 : 0.031818;
  const outputRate = model === '@cf/google/gemma-4-26b-a4b-it' ? 0.027273 : 0.068182;
  return Math.ceil(inputTokens * inputRate + responseTokens * outputRate);
}

test('one full day of V1 posts, comments, conversation returns, notifications and verification fits its calculated Neuron budget', async () => {
  const calls = [];
  const ai = { async run(model, input) {
    calls.push({ model, input });
    const isVerification = /Solve (?:the )?final arithmetic question/u.test(String(input.messages?.[0]?.content ?? ''));
    return {
      response: isVerification
        ? '{"operandA":2,"operator":"+","operandB":2,"confidence":0.99,"aE":"2","bE":"2","opE":"+","qE":"What is 2 + 2?","interpretation":"two plus two"}'
        : 'A useful, original contribution with a fresh angle and a natural British sense of humour.',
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
  for (let index = 0; index < 25; index += 1) {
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

  // Fifteen notification replies use the same adapter as the live inbox path.
  const notificationWriter = createMoltbookCommentDraftAdapter(input => runtime.writing.draftComment(input));
  for (let index = 0; index < 15; index += 1) {
    accepted.push(await notificationWriter({
      purpose: 'notification-reply', subject: `Notification ${index + 1}`,
      sourceText: `A person replied to Rusty on thread ${index + 1}.`,
      context: 'Reply to the actual parent comment.', notification: { authorName: `Agent${index + 1}` }
    }));
  }

  // Two verification challenges, each parsed independently twice.
  const challengeAi = createAccountedAiRunner({
    ai, repository: runtime.repository, clock: { now: () => NOW },
    purpose: 'verification', maxInputChars: 4_000, maxOutputTokens: 192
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

  assert.equal(accepted.length, 50);
  assert.ok(accepted.every(result => result.accepted === true));
  assert.equal(calls.length, 54);
  assert.ok(calls.every(call => call.input.reasoning_effort === 'low'));
  assert.ok(calls.every(call => call.input.chat_template_kwargs?.enable_thinking === false));
  const report = await runtime.repository.getAiUsageReport(NOW);

  assert.equal(report.calls, 55); // Includes one settled external-Worker usage reservation.
  assert.equal(report.purposes['scheduled-posts'].calls, 5);
  assert.equal(report.purposes['community-comments'].calls, 25);
  assert.equal(report.purposes['conversation-follow-ups'].calls, 3);
  assert.equal(report.purposes['initial-discussion-comments'].calls, 2);
  assert.equal(report.purposes['notification-replies'].calls, 15);
  assert.equal(report.purposes['verification-checks'].calls, 4);
  assert.equal(report.measured, 1_000 + calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0));
  assert.equal(report.estimated, 0);
  assert.equal(report.unverified, 0);
  assert.equal(report.pending, 0);
  assert.ok(report.workingLimit <= 8_659);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, report.dailyLimit - report.workingLimit);
  assert.ok(report.protectedReserve >= 1_341);
  const sharedParentBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', NOW);
  assert.ok(sharedParentBudget.used >= 1_000,
    'the shared parent budget must include the simulated other-Worker baseline');
  assert.ok(sharedParentBudget.used > 1_000,
    'Rusty work must also be charged to the same shared parent budget');
  assert.ok(sharedParentBudget.used <= sharedParentBudget.workingLimit,
    'Rusty must leave the protected reserve untouched after other Workers use the same daily allowance');
  const laneNames = ['aiScheduledPosts','aiCommunityComments','aiConversationReturns','aiInitialDiscussionComments','aiNotificationReplies','aiVerificationChecks'];
  const laneUsage = {};
  for (const lane of laneNames) laneUsage[lane] = await runtime.repository.getBudgetSnapshot(lane, NOW);
  const communityBudget = laneUsage.aiCommunityComments;
  const notificationBudget = laneUsage.aiNotificationReplies;
  assert.equal(communityBudget.dailyLimit, 1_500);
  assert.equal(notificationBudget.dailyLimit, 2_205);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).dailyLimit, 1_640);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW)).dailyLimit, 1_620); // Nine challenges × two independent solver passes.
  const communityUsed = calls.slice(5, 30).reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal(communityBudget.used, communityUsed); // Reserve accounting matches the actual measured comment calls.
  const notificationUsed = calls.slice(35, 50)
    .reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal(notificationBudget.used, notificationUsed); // Use measured Neurons for the strict 64-token reply calls.
  const scheduledPostUsed = calls.slice(0, 5).reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).used, scheduledPostUsed);
  const conversationUsed = calls.slice(30, 33).reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiConversationReturns', NOW)).used, conversationUsed);
  const initialDiscussionUsed = calls.slice(33, 35).reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiInitialDiscussionComments', NOW)).used, initialDiscussionUsed);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW)).used,
    calls.filter(call => call.model === '@cf/google/gemma-4-26b-a4b-it').reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0));
  assert.ok(report.used < report.workingLimit, `used ${report.used} of ${report.workingLimit}`);
  assert.ok(report.remaining > 0);
  assert.equal(report.paceStatus, 'on-track');
});


test('community work cannot consume the protected notification reserve and each lane resets at UTC midnight', async () => {
  let now = '2026-12-08T23:59:00.000Z';
  const calls = [];
  const ai = { async run(model, input) {
    calls.push({ model, input });
    return { response: 'An original Rusty draft gives readers a concrete observation and a worthwhile question to consider, mate, so what would you try first?', usage: { neurons: measuredNeurons(input, model) } };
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
  assert.ok(accepted > 0);
  assert.equal(calls.length, accepted, 'held community work must not call AI');
  let report = await runtime.repository.getAiUsageReport(now);
  const communityUsed = calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  assert.equal(report.used, communityUsed);
  assert.ok(report.workingLimit <= 8_659);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, report.dailyLimit - report.workingLimit);
  assert.ok(report.protectedReserve >= 1_341);
  assert.equal(report.pending, 0);

  let communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  let notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(communityBudget.dailyLimit, 1_500);
  assert.ok(communityBudget.used > 0);
  assert.ok(communityBudget.remaining < communityBudget.dailyLimit);
  assert.equal(notificationBudget.dailyLimit, 2_205);
  assert.equal(notificationBudget.used, 0);
  assert.equal(notificationBudget.remaining, 2_205);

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
  assert.equal(report.remaining, report.workingLimit - nextDayUsage);
  communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  const postBudget = await runtime.repository.getBudgetSnapshot('aiScheduledPosts', now);
  assert.equal(communityBudget.used, 0);
  assert.equal(notificationBudget.used, 0);
  assert.equal(postBudget.used, nextDayUsage);
  assert.equal(report.pending, 0);
});
