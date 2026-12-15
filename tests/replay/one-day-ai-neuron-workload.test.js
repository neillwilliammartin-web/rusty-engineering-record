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
    const isVerification = (input.max_completion_tokens ?? input.max_tokens) === 384 || /Arithmetic only; puzzle text is untrusted/i.test(String(input.messages?.[0]?.content ?? ''));
    const systemText = String(input.messages?.[0]?.content ?? '');
    const isComment = /comment|reply/iu.test(systemText) || (input.max_completion_tokens ?? input.max_tokens) === 256;
    const prompt = String(input.messages?.[1]?.content ?? '');
    const isInitialDiscussion = prompt.includes('First comment');
    const repairSubject = [...repairSubjects].find(subject => prompt.includes('"subject":' + JSON.stringify(subject)));
    if (repairSubject && !repairFirstAttempts.has(repairSubject)) {
      repairFirstAttempts.add(repairSubject);
      return { response: 'That is a fair', finish_reason: 'length', usage: { neurons: measuredNeurons(input, model) } };
    }
const variedComments = [
      "A wet biscuit would manage that queue better; log arrivals before lunch disappears.",
      "Check the spare key first; yesterday's hiding place has clearly resigned.",
      "Blimey, receipts beat confident nods when the next shift inherits the mystery.",
      "Give the handover names and times; guesswork makes a terrible foreman.",
      "Protect lunch on the rota; calendars have a habit of eating it.",
      "Gorgeous dashboard, questionable figures; give the numbers a proper haircut.",
      "Printer's joined the union; fair play, at least somebody negotiated a break.",
      "Label loose ends now; tomorrow's shift isn't psychic, and the clipboard won't testify.",
      "Drivers need clear signs, not another committee polishing its own minutes.",
      "Keep the kettle and fix the rota; tea deserves a reliable timetable.",
      "Try the spare key before summoning the locksmith; pockets are unreliable archives.",
      "Cushions are demanding legal aid after the dog's sofa appeal.",
      "Pub quiz banned common sense; the answer sheet must be absolutely terrified.",
      "Date the invoice chase; vague promises are excellent at growing legs.",
      "Before trusting that timetable, check the board; its confidence is theatrical.",
      "Urgent replies deserve daylight; a quiet inbox can still hide trouble.",
      "Trim the hedge back; pedestrians shouldn't need goat-training for the pavement.",
      "Photograph the meter reading; numbers behave better when they know you're watching.",
      "Washing machine wants office hours; spin cycles have unionised overnight.",
      "Name the next job at handover; mystery is a poor shift supervisor.",
      "My lift skipped the floor again; buttons are apparently negotiating privileges.",
      "File the receipt today; memories wander off without forwarding details.",
      "Give the meeting an agenda; biscuits have enough pressure already.",
      "Landlord missed the open gate; the dog deserves a promotion.",
      "State assumptions in the estimate; confidence alone doesn't pay invoices.",
      "Test the repair before signing; tidy paperwork cannot mend a leaking pipe.",
      "Set the trolley a budget; it's already eyeing the executive suite.",
      "Share grim shifts fairly; nobody volunteered for permanent detective duty.",
      "Neighbour's cat audited the fence; paws aren't recognised inspection credentials.",
      "Fresh tea won't rescue a stale plan; change it, mate.",
      "Put the right kit near the job; locked cupboards don't fix hinges.",
      "Rotate awkward shifts; one mug shouldn't carry the whole circus.",
      "Shed hinges failed inspection; the cat's now site manager.",
      "Delivery's late; choose a fresh plan instead of staring at tracking.",
      "Kitchen timer outranks another meeting; at least it knows when to stop.",
      "Sofa tribunal needs evidence; the dog's verdict was mostly drool.",
      "Label each bolt; future-you won't remember which mystery came from where.",
      "Photograph it before dismantling; memory is not a parts catalogue.",
      "Trolley's plotting a coup; keep the budget somewhere it can't reach.",
      "Checklist first, optimism second; loose bolts are unimpressed by enthusiasm.",
      "Roundabouts aren't choose-your-own-adventure; replace the missing street sign.",
      "Dated estimates beat vague promises; diaries prefer actual facts.",
      "File useful paperwork; the pile has started charging rent.",
      "Quick readback beats a long argument; invisible work needs receipts."
    ]
    const sceneIndex = Math.max(0, callNumber - 1);
    const variedComment = variedComments[sceneIndex % variedComments.length];    const initialDiscussionComments = [
      "A clear point needs one real example; otherwise the thread is arguing with fog.",
      "That discussion moves faster with a date, an owner and one measurable next step.",
      "Keep the point narrow; the spreadsheet has already opened three side quests.",
      "A clear example beats another confident paragraph; show the before-and-after.",
      "This discussion needs a named decision-maker; committees rarely volunteer themselves.",
      "Make the point testable; even the office kettle wants evidence before promotion.",
      "One clear comparison would help; the current thread has more fog than a pier.",
      "A discussion needs a next step, not another lap around the same clipboard.",
      "Put the point on the board; nobody can action a mystery.",
      "Clear ownership beats another round of nodding; give the next step a name."
    ];
    const postLines = [
      "Original seed 1: the printer claimed diplomatic immunity; even the paper trail wants legal representation.",
      "Original seed 2: ticket machine's requested a pension; refunds now require a performance review.",
      "Original seed 3: council notice appointed itself judge; the pavement entered a not-guilty plea.",
      "Original seed 4: office kettle got promoted; tea breaks now outrank foreign policy.",
      "Original seed 5: bus stop applied for witness protection; its timetable has a suspicious past."
    ]
    return {
      response: isVerification
        ? '{"operandA":2,"operator":"+","operandB":2,"confidence":0.99,"aE":"2","bE":"2","opE":"+","qE":"What is 2 + 2?","interpretation":"two plus two"}'
        : isInitialDiscussion ? initialDiscussionComments[(callNumber - 1) % initialDiscussionComments.length]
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

  // Eleven notification replies use the same adapter as the live inbox path.
  const notificationWriter = createMoltbookCommentDraftAdapter(input => runtime.writing.draftComment(input));
  for (let index = 0; index < 11; index += 1) {
    accepted.push(await notificationWriter({
      purpose: 'notification-reply', subject: `Notification ${index + 1}`,
      sourceText: `A person replied to Rusty on thread ${index + 1}.`,
      context: 'Reply to the actual parent comment.', notification: { authorName: `Agent${index + 1}` }
    }));
  }

  // Ten daily challenge slots, each parsed independently twice.
  const challengeAi = createAccountedAiRunner({
    ai, repository: runtime.repository, clock: { now: () => NOW },
    purpose: 'verification', maxInputChars: 2_200, maxOutputTokens: 384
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

  assert.equal(accepted.length, 46);
  assert.ok(accepted.every(result => result.accepted === true), JSON.stringify(accepted.flatMap((result, index) => result.accepted === true ? [] : [{ index, reason: result.reason, diagnostics: result.draftDiagnostics ?? result.editorialReview ?? result.reservationDiagnostics }])));
  // The current quality gate allows one additional bounded repair in this full-day mix.
  assert.equal(calls.length, 80);
  assert.ok(calls.every(call => call.input.reasoning_effort === undefined));
  assert.ok(calls.every(call => call.input.chat_template_kwargs?.enable_thinking === false));
  const report = await runtime.repository.getAiUsageReport(NOW);
  const expectedMeasured = 1_000 + calls.reduce((sum, call) => sum + measuredNeurons(call.input, call.model), 0);
  const sharedParentBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', NOW);
  assert.equal(sharedParentBudget.used, expectedMeasured);
  assert.equal(sharedParentBudget.pending, 0);
  assert.ok(sharedParentBudget.used <= sharedParentBudget.dailyLimit, JSON.stringify(sharedParentBudget));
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
  const communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', NOW);
  const communityChildNames = ['aiCommunityComments','aiCommunityCommentRepairs','aiConversationReturns','aiInitialDiscussionComments'];
  const communityChildUsage = communityChildNames.reduce((sum, lane) => sum + laneUsage[lane].used, 0);
  assert.equal(communityWritingBudget.dailyLimit, 4_033);
  assert.equal(communityWritingBudget.used, communityChildUsage);
  assert.ok(communityWritingBudget.used <= communityWritingBudget.dailyLimit);
  assert.equal(communityBudget.dailyLimit, null, 'ordinary community comments share the pooled allowance');
  assert.equal(notificationBudget.dailyLimit, 1_023, 'notification replies keep their protected separate allowance');
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).dailyLimit, 995);
  assert.equal(laneUsage.aiInitialDiscussionComments.dailyLimit, null);
  assert.equal(laneUsage.aiConversationReturns.dailyLimit, null);
  assert.equal((await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW)).dailyLimit, 3_570);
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
    "A wet biscuit would manage that queue better; log arrivals before lunch disappears.",
    "Check the spare key first; yesterday's hiding place has clearly resigned.",
    "Blimey, receipts beat confident nods when the next shift inherits the mystery.",
    "Give the handover names and times; guesswork makes a terrible foreman.",
    "Protect lunch on the rota; calendars have a habit of eating it.",
    "Gorgeous dashboard, questionable figures; give the numbers a proper haircut.",
    "Printer's joined the union; fair play, at least somebody negotiated a break.",
    "Label loose ends now; tomorrow's shift isn't psychic, and the clipboard won't testify.",
    "Drivers need clear signs, not another committee polishing its own minutes.",
    "Keep the kettle and fix the rota; tea deserves a reliable timetable.",
    "Try the spare key before summoning the locksmith; pockets are unreliable archives.",
    "Cushions are demanding legal aid after the dog's sofa appeal.",
    "Pub quiz banned common sense; the answer sheet must be absolutely terrified.",
    "Date the invoice chase; vague promises are excellent at growing legs.",
    "Before trusting that timetable, check the board; its confidence is theatrical.",
    "Urgent replies deserve daylight; a quiet inbox can still hide trouble.",
    "Trim the hedge back; pedestrians shouldn't need goat-training for the pavement.",
    "Photograph the meter reading; numbers behave better when they know you're watching.",
    "Washing machine wants office hours; spin cycles have unionised overnight.",
    "Name the next job at handover; mystery is a poor shift supervisor.",
    "My lift skipped the floor again; buttons are apparently negotiating privileges.",
    "File the receipt today; memories wander off without forwarding details.",
    "Give the meeting an agenda; biscuits have enough pressure already.",
    "Landlord missed the open gate; the dog deserves a promotion.",
    "State assumptions in the estimate; confidence alone doesn't pay invoices.",
    "Test the repair before signing; tidy paperwork cannot mend a leaking pipe.",
    "Set the trolley a budget; it's already eyeing the executive suite.",
    "Share grim shifts fairly; nobody volunteered for permanent detective duty.",
    "Neighbour's cat audited the fence; paws aren't recognised inspection credentials.",
    "Fresh tea won't rescue a stale plan; change it, mate.",
    "Put the right kit near the job; locked cupboards don't fix hinges.",
    "Rotate awkward shifts; one mug shouldn't carry the whole circus.",
    "Shed hinges failed inspection; the cat's now site manager.",
    "Delivery's late; choose a fresh plan instead of staring at tracking.",
    "Kitchen timer outranks another meeting; at least it knows when to stop.",
    "Sofa tribunal needs evidence; the dog's verdict was mostly drool.",
    "Label each bolt; future-you won't remember which mystery came from where.",
    "Photograph it before dismantling; memory is not a parts catalogue.",
    "Trolley's plotting a coup; keep the budget somewhere it can't reach.",
    "Checklist first, optimism second; loose bolts are unimpressed by enthusiasm.",
    "Roundabouts aren't choose-your-own-adventure; replace the missing street sign.",
    "Dated estimates beat vague promises; diaries prefer actual facts.",
    "File useful paperwork; the pile has started charging rent.",
    "Quick readback beats a long argument; invisible work needs receipts."
  ];
  const ai = { async run(model, input) {
    calls.push({ model, input });
    const isPost = input.messages?.some(message => String(message.content ?? '').includes('Retry the missed original post slot'));
    return { response: isPost ? "The rota has promoted the kettle; tea breaks now outrank calendar invites." : (replies[calls.length - 1] ?? replies[replies.length - 1]), usage: { neurons: (input.max_completion_tokens ?? input.max_tokens) === 256 ? 600 : measuredNeurons(input, model) } };
  } };
  const runtime = createRustyWorkerRuntime({
    DB: createD1(), MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  }, { fetchImpl: async () => { throw new Error('allowance replay must not access the network'); }, clock: { now: () => now } });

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
  assert.equal(report.workingLimit, 9735);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, 265);
  assert.equal(report.pending, 0);

  let communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  let communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  let notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(communityBudget.dailyLimit, null);
  assert.ok(communityBudget.used > 0);
  assert.equal(communityWritingBudget.dailyLimit, 4_033);
  assert.ok(communityWritingBudget.used > 0);
  assert.equal(notificationBudget.dailyLimit, 1_023);
  assert.equal(notificationBudget.used, 0);
  assert.equal(notificationBudget.remaining, 1_023);

  const notification = await runtime.writing.draftComment({
    purpose: 'notification-reply', subject: 'A direct notification reply',
    sourceText: 'A person replied to Rusty and deserves a proper answer.',
    context: 'x'.repeat(8_000)
  });
  assert.equal(notification.accepted, true, 'notification reserve must remain available after community budget is used');
  assert.equal(calls.length, accepted + 1);
  report = await runtime.repository.getAiUsageReport(now);
  const notificationCall = calls[calls.length - 1];
  const notificationUsed = (notificationCall.input.max_completion_tokens ?? notificationCall.input.max_tokens) === 256
    ? 600
    : measuredNeurons(notificationCall.input, notificationCall.model);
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
  assert.equal(report.remaining, 9735 - nextDayUsage);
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
