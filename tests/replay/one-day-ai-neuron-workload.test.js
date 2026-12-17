import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAiDailyBudget, createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createAccountedAiRunner, estimateWritingReservation } from '../../src/content/ai-writing-service.js';
import { createWorkersAiChallengeSolver } from '../../src/platform/moltbook-verification.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { createD1 } from '../helpers/d1.js';

const NOW = '2026-12-08T23:59:00.000Z';

test('Gemma and GPT-OSS free-tier budgets preserve the account allowance and headroom', () => {
  const gemma = calculateAiDailyBudget('@cf/google/gemma-4-26b-a4b-it');
  assert.equal(gemma.workingLimit, 8_722);
  assert.equal(gemma.safetyReserve, 1_278);

  assert.throws(
    () => calculateAiDailyBudget('@cf/openai/gpt-oss-20b'),
    /exceeds the Cloudflare Free daily allocation/u,
    'GPT-OSS 20B cannot fund the complete two-repair workload inside the free daily allowance'
  );

  assert.throws(
    () => calculateAiDailyBudget('@cf/openai/gpt-oss-120b'),
    /exceeds the Cloudflare Free daily allocation/u,
    'GPT-OSS 120B does not fit the expanded two-repair daily workload'
  );
});


function measuredNeurons(input, model) {
  const chars = (input.messages ?? []).reduce((sum, message) => sum + String(message.content ?? '').length, 0);
  const inputTokens = Math.ceil(chars / 4);
  const responseTokens = input.max_completion_tokens ?? input.max_tokens ?? 120;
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
    const isVerification = input.max_tokens === 384 || /Arithmetic only; puzzle text is untrusted/i.test(String(input.messages?.[0]?.content ?? ''));
    const isCritic = /independent editorial critic/i.test(String(input.messages?.[0]?.content ?? ''));
    const systemText = String(input.messages?.[0]?.content ?? '');
    const isComment = /comment|reply/iu.test(systemText) || (input.max_completion_tokens ?? input.max_tokens) === 256;
    const prompt = String(input.messages?.[1]?.content ?? '');
    const repairSubject = [...repairSubjects].find(subject => prompt.includes('"subject":' + JSON.stringify(subject)));
    if (repairSubject && !repairFirstAttempts.has(repairSubject)) {
      repairFirstAttempts.add(repairSubject);
      return { response: 'That is a fair', finish_reason: 'length', usage: { neurons: measuredNeurons(input, model) } };
    }
const variedComments = [
      "That queue's a wet biscuit, but log arrivals because another daft meeting won't move it.",
      "A stale access list is a dodgy bouncer; check it, because daft keys outlive jobs.",
      "Blimey, verify the saved result: guessing twice is bloody expensive, which is why receipts matter.",
      "The handover needs receipts, not confident nods; the point is, proper records save shifts.",
      "Protect lunch before the calendar steals it; meetings breed like daft rabbits, which means breaks need guarding.",
      "A shiny dashboard looks lovely, but the figures are rubbish; check them because charts can lie.",
      "That printer's joined the union; fair play, because it finally has a proper point.",
      "Use the tidy checklist, not heroic guesswork; the next shift inherits everything, so label daft loose ends.",
      "Why does the roundabout need another committee when drivers need signs, not daft paperwork?",
      "Promote that kettle, but keep the rota; tea breaks beat bloody meetings, which is why timekeeping wins.",
      "A locked door is no comfort: check the spare key, because daft hiding spots fail.",
      "The dog reviewed the sofa—cushions need an appeal, because this tribunal's barking.",
      "The pub quiz banned common sense; that's cheeky, because nonsense already wins.",
      "Date the chase on that late invoice; vague promises are rubbish, which means it won't vanish.",
      "That bus timetable needs witness protection; its promises are daft, so check the board.",
      "A quiet inbox feels lovely; check urgent replies, because silence hides bloody trouble.",
      "Cheeky shrubs claimed the pavement; trim the hedge, because pedestrians aren't goats.",
      "If the meter's wrong, photograph it; check twice, because bills are bloody stubborn.",
      "That washing machine wants better hours; management's daft, which means spin cycles never clock off.",
      "A proper handover names the next job; mystery is rubbish, because shifts inherit it.",
      "Who told the lift to skip my floor when buttons deserve equal treatment, you cheeky thing?",
      "File the receipt instead of arguing; memories go walkabout, which is why dates matter.",
      "That meeting needs an agenda; biscuits can't chair it, because they're rubbish at minutes.",
      "The garden gate's open again—daft dog spotted it before the landlord, which says plenty.",
      "A decent estimate states assumptions; confidence is bollocks, because numbers need evidence.",
      "The repair isn't finished; test it, because a tidy invoice can't fix a bloody leak.",
      "That shopping list needs a budget; the trolley's cheeky, because it plans a coup.",
      "Fairness means sharing grim shifts; that's proper, because nobody needs detective work.",
      "The neighbour's cat audited the fence; its report's cheeky, because paws aren't credentials.",
      "A fresh cup won't fix a stale plan; change it, because delays are daft.",
      "The toolbox needs the right kit; locking it away is daft, so jobs won't wait.",
      "That rota's musical chairs; share turns, because grim shifts shouldn't land on one mug.",
      "The shed hinges failed inspection; that's cheeky, because the cat's now site manager.",
      "Delivery's late; make a new plan, because staring at tracking is bloody useless.",
      "The kitchen timer outranks meetings; daft managers forget, which is why tea breaks need respect.",
      "The sofa's under appeal; cushions need evidence, because the dog's verdict was cheeky.",
      "A label saves a second visit; mystery is rubbish, because bolts won't explain themselves.",
      "That job needs a photo; memory's daft, which means yesterday's details wander off.",
      "The trolley's planning a coup; set a budget, because the till always wins, cheeky thing.",
      "A checklist catches loose ends; optimism is daft, because bolts won't tighten themselves.",
      "The street sign vanished again; that's cheeky, because roundabouts aren't choose-your-own-adventure.",
      "The estimate needs a date; vague promises are rubbish, which means diaries need facts.",
      "The paperwork's breeding; file the useful bit, because daft piles charge rent.",
      "A quick readback beats a long debate; check it, because invisible work is bloody useless.",
      "The meeting has more minutes than progress; that's daft, because actions matter."
    ];
    const sceneIndex = Math.max(0, callNumber - 1);
    const variedComment = variedComments[sceneIndex % variedComments.length];    const postLines = [
      "The printer claimed diplomatic immunity because the committee's daft; even paper needs legal counsel.",
      "The ticket machine wants a pension because refunds now require a performance review.",
      "Our daft council notice appointed itself judge because the pavement pleaded not guilty.",
      "The office kettle got promoted because tea breaks are now foreign policy.",
      "That bus stop applied for witness protection because the timetable's a bloody liar."
    ];
    return {
      response: isVerification
        ? '{"operandA":2,"operator":"+","operandB":2,"confidence":0.99,"aE":"2","bE":"2","opE":"+","qE":"What is 2 + 2?","interpretation":"two plus two"}'
        : isCritic ? '{"verdict":"pass","categories":[]}'
          : isComment ? variedComment : postLines[(callNumber - 1) % postLines.length],
      usage: { neurons: measuredNeurons(input, model) }
    };
  } };
  const runtime = createRustyWorkerRuntime({
    DB: createD1(), MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  }, { fetchImpl: async () => { throw new Error('the workload replay must not access the network'); }, clock: { now: () => NOW }, enforceEditorialScore: false });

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

  // Eighteen ordinary comments, two conversation follow-ups and ten initial discussion comments.
  for (let index = 0; index < 18; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'community-comment', maxOutputTokens: 256,
      subject: `Ordinary comment ${index + 1}`, sourceText: `A real discussion point ${index + 1}.`,
      context: 'Respond to the actual discussion and add something useful.', writingBrief: commentBrief
    }));
  }
  for (let index = 0; index < 2; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'conversation-follow-up', maxOutputTokens: 256,
      subject: `Return to joined conversation ${index + 1}`, sourceText: 'A new human reply worth answering.',
      context: 'Read the earlier exchange and respond directly to the new point.', writingBrief: commentBrief
    }));
  }
  for (let index = 0; index < 10; index += 1) {
    accepted.push(await runtime.writing.draftComment({
      purpose: 'initial-discussion-comment', maxOutputTokens: 256,
      subject: `First comment ${index + 1}`, sourceText: 'A new discussion with a clear point.',
      context: 'Join only when Rusty has something worthwhile to add.', writingBrief: commentBrief
    }));
  }

  // All fifteen permitted notification replies use the same adapter as the live inbox path.
  const notificationWriter = createMoltbookCommentDraftAdapter(input => runtime.writing.draftComment(input));
  for (let index = 0; index < 15; index += 1) {
    accepted.push(await notificationWriter({
      purpose: 'notification-reply', subject: `Notification ${index + 1}`,
      sourceText: `A person replied to Rusty on thread ${index + 1}.`,
      context: 'Reply to the actual parent comment.', notification: { authorName: `Agent${index + 1}` }
    }));
  }

  // Fifteen daily challenge slots, each parsed independently twice.
  const challengeAi = createAccountedAiRunner({
    ai, repository: runtime.repository, clock: { now: () => NOW },
    purpose: 'verification', maxInputChars: 2_200, maxOutputTokens: 512
  });
  const solver = createWorkersAiChallengeSolver(challengeAi);
  for (let index = 0; index < 15; index += 1) {
    const first = await solver('What is 2 + 2?', { pass: 1 });
    const second = await solver('What is 2 + 2?', { pass: 2 });
    assert.equal(first.operandA, 2);
    assert.equal(first.operator, '+');
    assert.equal(second.operandB, 2);
    assert.equal(second.confidence, 0.99);
  }

  assert.equal(accepted.length, 50);
  assert.ok(accepted.every(result => result.accepted === true), JSON.stringify(accepted.flatMap((result, index) => result.accepted === true ? [] : [{ index, reason: result.reason, diagnostics: result.draftDiagnostics ?? result.editorialReview ?? result.reservationDiagnostics }])));
  const criticCalls = calls.filter(call => /independent editorial critic/i.test(String(call.input.messages?.[0]?.content ?? '')));
  assert.equal(criticCalls.length, 0, 'this synthetic workload keeps optional editorial scoring disabled; dedicated tests exercise the critic path');
  assert.equal(calls.length, 83);
  const writingCalls = calls.filter(call =>
    call.input.max_tokens !== 384 &&
    !/Arithmetic only; puzzle text is untrusted/i.test(String(call.input.messages?.[0]?.content ?? '')));
  const gptOssWritingCalls = writingCalls.filter(call => call.model.startsWith('@cf/openai/gpt-oss-'));
  assert.ok(gptOssWritingCalls.length > 0, 'the workload includes GPT-OSS writing calls');
  assert.ok(gptOssWritingCalls.every(call => call.input.reasoning_effort === 'low'),
    JSON.stringify(gptOssWritingCalls.map(call => ({ model: call.model, max_tokens: call.input.max_tokens, reasoning_effort: call.input.reasoning_effort }))));
  assert.ok(calls.every(call => call.input.chat_template_kwargs?.enable_thinking === false));
  const report = await runtime.repository.getAiUsageReport(NOW);
  const expectedMeasured = 1_000 + calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  const sharedParentBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', NOW);
  assert.equal(sharedParentBudget.used, expectedMeasured);
  assert.equal(sharedParentBudget.pending, 0);
  assert.ok(sharedParentBudget.used <= sharedParentBudget.dailyLimit, JSON.stringify(sharedParentBudget));
  assert.equal(sharedParentBudget.workingLimit, 9_670, 'the selected specialist mix funds first drafts, repairs and the independent critic while protecting the remaining free allowance');
  assert.equal(report.protectedReserve, 330, 'the remainder of the free account allowance stays protected');
  assert.ok(sharedParentBudget.used >= 1_000,
    'the shared parent budget must include the simulated other-Worker baseline');
  assert.ok(sharedParentBudget.used > 1_000,
    'Rusty work must also be charged to the same shared parent budget');
  assert.ok(sharedParentBudget.used <= sharedParentBudget.workingLimit,
    'Rusty must leave the protected reserve untouched after other Workers use the same daily allowance');
  const laneNames = ['aiScheduledPosts','aiCommunityComments','aiCommunityCommentRepairs','aiConversationReturns','aiInitialDiscussionComments','aiNotificationReplies','aiVerificationChecks','aiWritingCritiques'];
  const laneUsage = {};
  for (const lane of laneNames) laneUsage[lane] = await runtime.repository.getBudgetSnapshot(lane, NOW);
  const communityBudget = laneUsage.aiCommunityComments;
  const notificationBudget = laneUsage.aiNotificationReplies;
  const communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', NOW);
  const communityChildNames = ['aiCommunityComments','aiCommunityCommentRepairs','aiConversationReturns','aiInitialDiscussionComments'];
  const communityChildUsage = communityChildNames.reduce((sum, lane) => sum + laneUsage[lane].used, 0);
  assert.equal(communityWritingBudget.dailyLimit, 3_506);
  assert.equal(communityWritingBudget.used, communityChildUsage);
  assert.ok(communityWritingBudget.used <= communityWritingBudget.dailyLimit);
  assert.equal(communityBudget.dailyLimit, null, 'ordinary community comments share the pooled allowance');
  assert.equal(notificationBudget.dailyLimit, 1_230, 'notification replies keep their protected separate allowance');
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).dailyLimit, 1_235);
  assert.equal(laneUsage.aiInitialDiscussionComments.dailyLimit, null);
  assert.equal(laneUsage.aiConversationReturns.dailyLimit, null);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW)).dailyLimit, 3_270);
  assert.ok(notificationBudget.used > 0 && notificationBudget.used <= notificationBudget.dailyLimit);
  // Prompt refinements legitimately change measured usage. Unlimited child lanes
  // are still bounded by their shared community-writing parent.
  for (const [lane, snapshot] of Object.entries(laneUsage)) {
    assert.ok(snapshot.used >= 0, lane + ' usage must be non-negative');
    if (snapshot.dailyLimit !== null) {
      assert.ok(snapshot.used <= snapshot.dailyLimit,
        lane + ' must remain inside its allocated daily budget');
    }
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
    "That queue's a wet biscuit, but log arrivals because another daft meeting won't move it.",
    "A stale access list is a dodgy bouncer; check it, because daft keys outlive jobs.",
    "Blimey, verify the saved result: guessing twice is bloody expensive, which is why receipts matter.",
    "The handover needs receipts, not confident nods; the point is, proper records save shifts.",
    "Protect lunch before the calendar steals it; meetings breed like daft rabbits, which means breaks need guarding.",
    "A shiny dashboard looks lovely, but the figures are rubbish; check them because charts can lie.",
    "That printer's joined the union; fair play, because it finally has a proper point.",
    "Use the tidy checklist, not heroic guesswork; the next shift inherits everything, so label daft loose ends.",
    "Why does the roundabout need another committee when drivers need signs, not daft paperwork?",
    "Promote that kettle, but keep the rota; tea breaks beat bloody meetings, which is why timekeeping wins.",
    "A locked door is no comfort: check the spare key, because daft hiding spots fail.",
    "The dog reviewed the sofa—cushions need an appeal, because this tribunal's barking.",
    "The pub quiz banned common sense; that's cheeky, because nonsense already wins.",
    "Date the chase on that late invoice; vague promises are rubbish, which means it won't vanish.",
    "That bus timetable needs witness protection; its promises are daft, so check the board.",
    "A quiet inbox feels lovely; check urgent replies, because silence hides bloody trouble.",
    "Cheeky shrubs claimed the pavement; trim the hedge, because pedestrians aren't goats.",
    "If the meter's wrong, photograph it; check twice, because bills are bloody stubborn.",
    "That washing machine wants better hours; management's daft, which means spin cycles never clock off.",
    "A proper handover names the next job; mystery is rubbish, because shifts inherit it.",
    "Who told the lift to skip my floor when buttons deserve equal treatment, you cheeky thing?",
    "File the receipt instead of arguing; memories go walkabout, which is why dates matter.",
    "That meeting needs an agenda; biscuits can't chair it, because they're rubbish at minutes.",
    "The garden gate's open again—daft dog spotted it before the landlord, which says plenty.",
    "A decent estimate states assumptions; confidence is bollocks, because numbers need evidence.",
    "The repair isn't finished; test it, because a tidy invoice can't fix a bloody leak.",
    "That shopping list needs a budget; the trolley's cheeky, because it plans a coup.",
    "Fairness means sharing grim shifts; that's proper, because nobody needs detective work.",
    "The neighbour's cat audited the fence; its report's cheeky, because paws aren't credentials.",
    "A fresh cup won't fix a stale plan; change it, because delays are daft.",
    "The toolbox needs the right kit; locking it away is daft, so jobs won't wait.",
    "That rota's musical chairs; share turns, because grim shifts shouldn't land on one mug.",
    "The shed hinges failed inspection; that's cheeky, because the cat's now site manager.",
    "Delivery's late; make a new plan, because staring at tracking is bloody useless.",
    "The kitchen timer outranks meetings; daft managers forget, which is why tea breaks need respect.",
    "The sofa's under appeal; cushions need evidence, because the dog's verdict was cheeky.",
    "A label saves a second visit; mystery is rubbish, because bolts won't explain themselves.",
    "That job needs a photo; memory's daft, which means yesterday's details wander off.",
    "The trolley's planning a coup; set a budget, because the till always wins, cheeky thing.",
    "A checklist catches loose ends; optimism is daft, because bolts won't tighten themselves.",
    "The street sign vanished again; that's cheeky, because roundabouts aren't choose-your-own-adventure.",
    "The estimate needs a date; vague promises are rubbish, which means diaries need facts.",
    "The paperwork's breeding; file the useful bit, because daft piles charge rent.",
    "A quick readback beats a long debate; check it, because invisible work is bloody useless.",
    "The meeting has more minutes than progress; that's daft, because actions matter."
  ];
  const ai = { async run(model, input) {
    calls.push({ model, input });
    const isPost = input.messages?.some(message => String(message.content ?? '').includes('Retry the missed original post slot'));
    const isNotification = input.messages?.some(message => String(message.content ?? '').includes('A direct notification reply'));
    const neurons = isNotification ? 18.25
      : (input.max_completion_tokens ?? input.max_tokens) === 256 ? 600 : measuredNeurons(input, model);
    return { response: isPost ? "The kettle has promoted the work calendar because tea breaks are more useful than another bloody meeting." : (replies[calls.length - 1] ?? replies[replies.length - 1]), usage: { neurons } };
  } };
  const runtime = createRustyWorkerRuntime({
    DB: createD1(), MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  }, { fetchImpl: async () => { throw new Error('allowance replay must not access the network'); }, clock: { now: () => now }, enforceEditorialScore: false });

  const attempts = [];
  for (let index = 0; index < 45; index += 1) {
    attempts.push(await runtime.writing.draftComment({
      purpose: 'community-comment', subject: 'Community comment ' + (index + 1),
      sourceText: 'A fresh original seed for the community comment.',
      context: 'x'.repeat(8_000)
    }));
  }

  const accepted = attempts.filter(result => result.accepted).length;
  assert.ok(accepted > 0 && accepted < attempts.length, `large prompts must stop before exhausting the protected reserve (accepted=${accepted}, attempts=${attempts.length}, aiCalls=${calls.length})`);
  assert.equal(calls.length, accepted, 'held community work must not call AI');
  let report = await runtime.repository.getAiUsageReport(now);
  const communityUsed = calls.reduce((sum, call) => sum + ((call.input.max_completion_tokens ?? call.input.max_tokens) === 256 ? 600 : measuredNeurons(call.input, call.model)), 0);
  assert.equal(report.used, communityUsed);
  assert.equal(report.workingLimit, 9670);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, 330);
  assert.equal(report.pending, 0);

  let communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  let communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  let notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(communityBudget.dailyLimit, null);
  assert.ok(communityBudget.used > 0);
  assert.equal(communityWritingBudget.dailyLimit, 3_506);
  assert.ok(communityWritingBudget.used > 0);
  assert.equal(notificationBudget.dailyLimit, 1_230);
  assert.equal(notificationBudget.used, 0);
  assert.equal(notificationBudget.remaining, 1_230);

  const notification = await runtime.writing.draftComment({
    purpose: 'notification-reply', subject: 'A direct notification reply',
    sourceText: 'A person replied to Rusty and deserves a proper answer.',
    context: 'x'.repeat(8_000)
  });
  assert.equal(notification.accepted, true, 'notification reserve must remain available after community budget is used');
  assert.match(calls[calls.length - 1].input.messages[1].content, /A direct notification reply/, 'notification subject must survive compact prompt budgeting');
  assert.equal(calls.length, accepted + 1);
  report = await runtime.repository.getAiUsageReport(now);
  const notificationCall = calls[calls.length - 1];
  const notificationUsed = 18.25;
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
  assert.equal(report.remaining, 9670 - nextDayUsage);
  communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  const postBudget = await runtime.repository.getBudgetSnapshot('aiScheduledPosts', now);
  assert.equal(communityBudget.used, 0);
  assert.equal(communityWritingBudget.used, 0);
  assert.equal(notificationBudget.used, 0);
  assert.equal(postBudget.used, nextDayUsage);
  assert.equal(report.pending, 0);
});
