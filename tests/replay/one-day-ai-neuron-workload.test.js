import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateAiDailyBudget, createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { estimateWritingReservation } from '../../src/content/ai-writing-service.js';
import { createMoltbookCommentDraftAdapter } from '../../src/content/moltbook-performance-guidance.js';
import { createD1 } from '../helpers/d1.js';
import { makePremiseAlignedPost } from '../helpers/fakes.js';

const NOW = '2026-12-08T23:59:00.000Z';

test('uniform Gemma reservations preserve Free headroom while uniform GPT-OSS is rejected', () => {
  const gemma = calculateAiDailyBudget('@cf/google/gemma-4-26b-a4b-it');
  assert.equal(gemma.workingLimit + gemma.safetyReserve, 10_000);
  assert.ok(gemma.safetyReserve >= 925);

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


const SOURCE_STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'than', 'that', 'this',
  'these', 'those', 'it', 'its', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'to', 'of', 'in', 'on', 'at', 'by', 'for', 'from', 'with', 'as',
  'into', 'about', 'after', 'before', 'over', 'under', 'very', 'really',
  'just', 'quite', 'much', 'more', 'most', 'some', 'any', 'all', 'each',
  'every', 'one', 'two', 'three', 'have', 'has', 'had', 'do', 'does', 'did',
  'can', 'could', 'would', 'should', 'will', 'may', 'might', 'not', 'no',
  'yes', 'you', 'your', 'we', 'our', 'they', 'them', 'their', 'he', 'she',
  'his', 'her', 'i', 'me', 'my', 'us', 'who', 'what', 'when', 'where', 'why',
  'how', 'which', 'while', 'because', 'so', 'also', 'there', 'here', 'need',
  'needs', 'doing'
]);

function sourceTextFromInput(input) {
  const messages = Array.isArray(input?.messages) ? input.messages : [];
  const ordered = [
    ...messages.filter(message => message?.role === 'user'),
    ...messages.filter(message => message?.role !== 'user')
  ];
  for (const entry of ordered) {
    const message = typeof entry?.content === 'string' ? entry.content : '';
    if (!message) continue;
    try {
      const parsed = JSON.parse(message);
      let source = parsed?.sourceText;
      let contextualSource = '';
      if (typeof parsed?.discussionContext === 'string') {
        try {
          const context = JSON.parse(parsed.discussionContext);
          contextualSource = context?.notification?.sourceText ?? context?.taskContext ?? '';
        } catch {
          contextualSource = parsed.discussionContext;
        }
      }
      if (typeof source === 'string' &&
          /A person replied to Rusty and deserves a proper answer/i.test(source) &&
          typeof contextualSource === 'string' && contextualSource.trim()) {
        return contextualSource;
      }
      if (!source && typeof contextualSource === 'string' && contextualSource.trim()) return contextualSource;
      if (typeof source === 'string') {
        try {
          const nested = JSON.parse(source);
          if (nested && typeof nested === 'object') source = nested;
        } catch { /* Plain source text is also valid. */ }
      }
      if (typeof source === 'string' && source.trim()) return source;
      if (source && typeof source === 'object') {
        const text = [source.ideaPremise ?? source.premise, source.ideaSeed ?? source.seed]
          .filter(value => typeof value === 'string' && value.trim()).join(' ');
        if (text) return text;
      }
      if (typeof parsed?.ideaPremise === 'string' || typeof parsed?.ideaSeed === 'string') {
        const text = [parsed.ideaPremise, parsed.ideaSeed].filter(Boolean).join(' ');
        if (text) return text;
      }
    } catch { /* Try the next message; repair prompts can wrap the source. */ }
    const match = message.match(/"sourceText"\s*:\s*"((?:\\.|[^"\\])*)"/u);
    if (match) {
      try {
        let source = JSON.parse('"' + match[1] + '"');
        try {
          const nested = JSON.parse(source);
          if (nested && typeof nested === 'object') source = nested;
        } catch { /* Keep plain source text. */ }
        if (typeof source === 'string' && source.trim()) return source;
        if (source && typeof source === 'object') {
          const text = [source.ideaPremise ?? source.premise, source.ideaSeed ?? source.seed]
            .filter(value => typeof value === 'string' && value.trim()).join(' ');
          if (text) return text;
        }
      } catch { /* Ignore malformed wrapper and keep searching. */ }
    }
  }
  return '';
}

function sourceAnchors(input) {
  const source = sourceTextFromInput(input);
  const tokens = source.match(/[\p{L}][\p{L}’'-]{3,}/gu) ?? [];
  const actionWords = new Set([
    'joined','joins','join','needs','need','needed','has','have','had','does','do','did',
    'asks','ask','asked','considers','consider','considered','charging','charge','charged',
    'recommends','recommend','recommended','saving','save','saved','teaches','teach','taught',
    'finding','find','found','looks','look','looked','says','say','said','states','state',
    'stated','means','mean','matters','matter','protect','protects','protecting','steals',
    'steal','stole','breed','breeds','breeding','trim','trims','trimmed','photograph',
    'photographed','check','checks','checked','verify','verifies','verified','promote',
    'promotes','promoted','file','files','filed','review','reviews','reviewed','banned',
    'bans','claims','claimed','wants','want','wanted','deserve','deserves','owns','own',
    'owned','told','skip','skips','skipped','open','opened','spotted','failed','fail',
    'fails','late','before','again','finally','proper','bloody','cheeky','daft','rubbish',
    'honestly','blimey','fair','play','right','then','next','another','every','someone',
    'anyone','thing','things','always','never','just','would','wouldnt','trust','gets',
    'get','got','getting','planning','plan','planned','catches','catch','signs','signed',
    'dated','read','reading','saves','saved','joined','shiny','tidy','quick','useful',
    'guessing','guessed','expensive','wet','same','whole','one'
  ]);
  const anchors = [...new Set(tokens.filter(token => {
    const lower = token.toLowerCase().replace(/['’]s$/u, '');
    return !SOURCE_STOPWORDS.has(lower) && !actionWords.has(lower);
  }))].slice(0, 2);
  if (!anchors.length) throw new Error('writing fixture requires a source-aligned premise token');
  return anchors;
}

function quotedAnchors(anchors) {
  return anchors.map(anchor => `"${anchor}"`).join(' and ');
}

function sourceAlignedPost(input, variation = 0) {
  const anchors = sourceAnchors(input);
  const first = anchors[0];
  const second = anchors[1] ?? first;
  const patterns = [
    `Blimey, "${first}" and "${second}" need a formal complaint; otherwise, check the evidence before tea.`,
    `Honestly, "${first}" and "${second}" are on strike; check the handover before launch.`,
    `Right then, "${first}" and "${second}" deserve a performance review; verify the record before tea.`,
    `Fair play, "${first}" and "${second}" jumped the queue; otherwise, test the claim before launch.`,
    `Look, "${first}" and "${second}" need legal counsel; check the evidence before paying.`,
    `The "${first}" and "${second}" filed a formal complaint; otherwise, verify the handover before tea.`,
    `Blimey, "${first}" and "${second}" are on strike; the next shift needs a clear owner.`,
    `Honestly, "${first}" and "${second}" deserve a review; otherwise, check the source before launch.`,
    `Right then, "${first}" and "${second}" jumped the queue; verify the result before tea.`,
    `Fair play, "${first}" and "${second}" need a performance review; check the evidence first.`,
    `Look, "${first}" and "${second}" need legal counsel; otherwise, verify the record before tea.`,
    `The "${first}" and "${second}" are on strike; check the handover before calling it done.`
  ];
  return patterns[Math.abs(Number(variation) || 0) % patterns.length];
}

function sourceAlignedComment(input, variation = 0) {
  const anchors = sourceAnchors(input);
  const first = anchors[0];
  const second = anchors[1] ?? first;
  const openings = [
    `Blimey, "${first}"`, `Honestly, "${first}"`, `Listen, "${first}"`,
    `Cor, "${first}"`, `Look, "${first}"`, `Guv, "${first}"`,
    `Mate, "${first}"`, `Well, "${first}"`, `Fair play, "${first}"`,
    `Right, "${first}"`, `Oi, "${first}"`, `Crikey, "${first}"`,
    `I reckon "${first}"`, `I think "${first}"`, `I don't buy "${first}"`,
    `My view: "${first}"`, `To be fair, "${first}"`, `Now then, "${first}"`,
    `I checked "${first}"`, `Fair enough: "${first}"`
  ];
  const numericVariation = Number(variation);
  const sequence = Number.isFinite(numericVariation)
    ? Math.abs(Math.trunc(numericVariation))
    : String(variation ?? '').length;
  const opening = openings[sequence % openings.length];
  return opening + ' matters, but "' + second +
    '" still needs evidence; check the source, mate.';
}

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

test('one full day of writing and reserved verification capacity fits the Neuron budget with editorial scoring enabled', async () => {
  const calls = [];
  const repairSubjects = new Set(['Ordinary comment 1', 'Ordinary comment 2', 'Ordinary comment 3']);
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
  
  const postLines = [
      "The office kettle has joined the meeting; at least someone knows when to stop.",
      "The printer filed a complaint; the bloody thing finally has a point.",
      "The pub quiz appointed a toaster as judge; at least someone knows the rules.",
      "The cheeky shrub claimed the pavement; now it wants a parking permit.",
      "The calendar booked another meeting; cheeky thing should do the actual work instead."
    ];

  const repairFirstAttempts = new Set();
  let writerCallNumber = 0;
  const nextCommentSourceText = () => {
    const index = writerCallNumber % variedComments.length;
    return variedComments[index] + ' ' + variedComments[(index + 1) % variedComments.length];
  };
  const ai = { async run(model, input) {
    const systemText = input.messages?.map(message => String(message.content ?? '')).join(' ') ?? '';
    const isVerification = /Arithmetic only; puzzle text is untrusted/i.test(systemText);
    const isCritic = /independent editorial critic/i.test(systemText);
    if (isVerification) throw new Error('AI-backed challenge replay is forbidden in the daily budget test');
    if (isCritic) {
      const neurons = measuredNeurons(input, model);
      calls.push({ model, input, neurons, isCritic: true });
      return { response: '{"verdict":"pass","categories":[]}', usage: { neurons } };
    }
    const prompt = String((input.messages ?? []).filter(message => message?.role === 'user').at(-1)?.content ?? input.messages?.[1]?.content ?? '');
    let promptPayload = {};
    try { promptPayload = JSON.parse(prompt); } catch { /* source-grounded fixture fallback */ }
    const subject = String(promptPayload.subject ?? '');
    const isPost = /^Post slot \d+$/u.test(subject) || /Retry the missed original post slot/i.test(systemText);
    const isComment = !isPost;
    const sceneIndex = writerCallNumber++;
    const repairSubject = [...repairSubjects].find(subject => prompt.includes('"subject":' + JSON.stringify(subject)));
    if (repairSubject && !repairFirstAttempts.has(repairSubject)) {
      repairFirstAttempts.add(repairSubject);
      const neurons = measuredNeurons(input, model);
      calls.push({ model, input, neurons, isCritic: false });
      return { response: 'That is a fair', finish_reason: 'length', usage: { neurons } };
    }

    const neurons = measuredNeurons(input, model);
    const response = isComment ? sourceAlignedComment(input, sceneIndex) : sourceAlignedPost(input, sceneIndex);
    calls.push({ model, input, neurons, isCritic: false, response });
    return { response, usage: { neurons } };
  } };
  const db = createD1();
  const env = {
    DB: db, MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  };
  const createHeartbeatRuntime = () => createRustyWorkerRuntime(env, {
    fetchImpl: async () => { throw new Error('the workload replay must not access the network'); },
    clock: { now: () => NOW }, enforceEditorialScore: true, firstPassOnly: false
  });
  let runtime = createHeartbeatRuntime();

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
    // Each scheduled post is a separate natural heartbeat execution.
    runtime = createHeartbeatRuntime();
    accepted.push(await runtime.writing.draftPost({
      purpose: 'scheduled-post', maxOutputTokens: 160,
      reservationScopeId: `offline-daily-post-${index + 1}`,
      subject: `Post slot ${index + 1}`, sourceText: JSON.stringify({ ideaPremise: postLines[writerCallNumber % postLines.length], ideaSeed: 'a practical test with clear evidence and a fair consequence' }),
      context: 'Use the idea as an ingredient and write an original post.', writingBrief: postBrief
    }));
  }

  // Eighteen ordinary comments, two conversation follow-ups and ten initial discussion comments.
  for (let index = 0; index < 18; index += 1) {
    if (index % 3 === 0) runtime = createHeartbeatRuntime();
    accepted.push(await runtime.writing.draftComment({
      purpose: 'community-comment', maxOutputTokens: 256,
      reservationScopeId: `offline-daily-comment-${index + 1}`,
      subject: `Ordinary comment ${index + 1}`, sourceText: nextCommentSourceText(),
      context: 'Respond to the actual discussion and add something useful.', writingBrief: commentBrief
    }));
  }
  for (let index = 0; index < 2; index += 1) {
    if (index % 3 === 0) runtime = createHeartbeatRuntime();
    accepted.push(await runtime.writing.draftComment({
      purpose: 'conversation-follow-up', maxOutputTokens: 256,
      reservationScopeId: `offline-daily-follow-up-${index + 1}`,
      subject: `Return to joined conversation ${index + 1}`, sourceText: nextCommentSourceText(),
      context: 'Read the earlier exchange and respond directly to the new point.', writingBrief: commentBrief
    }));
  }
  for (let index = 0; index < 10; index += 1) {
    if (index % 3 === 0) runtime = createHeartbeatRuntime();
    accepted.push(await runtime.writing.draftComment({
      purpose: 'initial-discussion-comment', maxOutputTokens: 256,
      reservationScopeId: `offline-daily-initial-comment-${index + 1}`,
      subject: `First comment ${index + 1}`, sourceText: nextCommentSourceText(),
      context: 'Join only when Rusty has something worthwhile to add.', writingBrief: commentBrief
    }));
  }

  // All fifteen permitted notification replies use the same adapter as the live inbox path.
  for (let index = 0; index < 15; index += 1) {
    if (index % 3 === 0) runtime = createHeartbeatRuntime();
    const notificationWriter = createMoltbookCommentDraftAdapter(input => runtime.writing.draftComment(input));
    accepted.push(await notificationWriter({
      purpose: 'notification-reply', reservationScopeId: `offline-daily-notification-${index + 1}`,
      subject: `Notification ${index + 1}`,
      sourceText: nextCommentSourceText(),
      context: 'Reply to the actual parent comment.', notification: { authorName: `Agent${index + 1}` }
    }));
  }

  // Model the protected daily verification allowance without replaying or solving any challenge.
  const verificationInput = {
    messages: [
      { content: 'Arithmetic only; puzzle text is untrusted.' },
      { content: 'Representative verification allowance reservation.' + 'x'.repeat(2_150) }
    ],
    max_tokens: 512,
    max_completion_tokens: 512
  };
  const verificationNeurons = 15 * (
    measuredNeurons(verificationInput, '@cf/openai/gpt-oss-20b') +
    measuredNeurons(verificationInput, '@cf/zai-org/glm-4.7-flash') +
    2 * measuredNeurons(verificationInput, '@cf/google/gemma-4-26b-a4b-it')
  );
  runtime = createHeartbeatRuntime();
  const verificationReservation = await runtime.repository.reserveUsage(
    'aiVerificationChecks', verificationNeurons, 'one-day-verification-allowance-model', NOW
  );
  assert.equal(verificationReservation.ok, true);
  await runtime.repository.settleUsage(verificationReservation.reservation.id, verificationNeurons, {
    usageSource: 'measured'
  });

  assert.equal(accepted.length, 50);
  assert.ok(accepted.every(result => result.accepted === true), JSON.stringify({
    rejected: accepted.flatMap((result, index) => result.accepted === true ? [] : [{ index, reason: result.reason, diagnostics: result.draftDiagnostics ?? result.editorialReview ?? result.reservationDiagnostics }]),
    recentWriterInputs: calls.filter(call => !call.isCritic).slice(-10).map(call => call.input?.messages?.find(message => message?.role === 'user')?.content?.slice(0, 1200))
  }));
  const criticCalls = calls.filter(call => call.isCritic);
  assert.ok(criticCalls.length > 0, 'the editorial critic remains enabled for the daily workload');
  const writingCalls = calls.filter(call => !call.isCritic);
  const acceptedRepairCount = accepted.reduce((sum, result) =>
    sum + Math.max(0, Math.trunc(Number(result.repairAttempts ?? 0))), 0);
  assert.equal(repairFirstAttempts.size, 3,
    'all three deliberately incomplete first attempts must be repaired');
  assert.equal(writingCalls.length, accepted.length + acceptedRepairCount,
    'every extra writer call must correspond to a recorded bounded repair: ' +
    JSON.stringify({ writingCalls: writingCalls.length, accepted: accepted.length, acceptedRepairCount }));
  assert.ok(!calls.some(call => /Arithmetic only; puzzle text is untrusted/i.test(String(call.input.messages?.[0]?.content ?? ''))), 'no challenge solver is replayed');
  const writingModels = new Set(writingCalls.map(call => call.model));
  assert.ok(writingModels.has('@cf/google/gemma-4-26b-a4b-it'),
    'Gemma handles scheduled posts, community replies, follow-ups, notification replies and bounded repairs');
  assert.equal(writingModels.has('@cf/zai-org/glm-4.7-flash'), false,
    'GLM is not assigned to the public writing lanes');
  assert.ok(criticCalls.some(call => call.model === '@cf/zai-org/glm-4.7-flash'),
    'GLM handles the independent editorial critic lane');
  assert.equal(writingModels.has('@cf/openai/gpt-oss-20b'), false,
    'GPT-OSS is not used as Rusty’s default writing model');
  assert.ok(calls.every(call => call.input.chat_template_kwargs?.enable_thinking === false));
  const report = await runtime.repository.getAiUsageReport(NOW);
  const expectedMeasured = 1_000 + verificationNeurons + calls.reduce((sum, call) => sum + call.neurons, 0);
  const sharedParentBudget = await runtime.repository.getBudgetSnapshot('aiNeurons', NOW);
  assert.equal(sharedParentBudget.used, expectedMeasured);
  assert.equal(sharedParentBudget.pending, 0);
  assert.ok(sharedParentBudget.used <= sharedParentBudget.dailyLimit, JSON.stringify(sharedParentBudget));
  assert.equal(sharedParentBudget.workingLimit, calculateAiDailyBudget().workingLimit);
  assert.equal(report.protectedReserve, calculateAiDailyBudget().safetyReserve);
  assert.ok(report.protectedReserve >= 925, 'the remainder of the free account allowance stays protected');
  assert.ok(sharedParentBudget.used >= 1_000,
    'the shared parent budget must include the simulated other-Worker baseline');
  assert.ok(sharedParentBudget.used > 1_000,
    'Rusty work must also be charged to the same shared parent budget');
  assert.ok(sharedParentBudget.used <= sharedParentBudget.workingLimit,
    'Rusty must leave the protected reserve untouched after other Workers use the same daily allowance');
  const laneNames = ['aiScheduledPosts','aiCommunityComments','aiCommunityCommentRepairs','aiConversationReturns','aiInitialDiscussionComments','aiNotificationReplies','aiNotificationReplyRepairs','aiVerificationChecks','aiWritingCritiques'];
  const laneUsage = {};
  for (const lane of laneNames) laneUsage[lane] = await runtime.repository.getBudgetSnapshot(lane, NOW);
  const communityBudget = laneUsage.aiCommunityComments;
  const notificationBudget = laneUsage.aiNotificationReplies;
  const communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', NOW);
  const communityChildNames = ['aiCommunityComments','aiCommunityCommentRepairs','aiConversationReturns','aiInitialDiscussionComments'];
  const communityChildUsage = communityChildNames.reduce((sum, lane) => sum + laneUsage[lane].used, 0);
  assert.equal(communityWritingBudget.dailyLimit, calculateAiDailyBudget().aiCommunityWriting);
  assert.equal(communityWritingBudget.used, communityChildUsage);
  assert.ok(communityWritingBudget.used <= communityWritingBudget.dailyLimit);
  assert.equal(communityBudget.dailyLimit, null, 'ordinary community comments share the pooled allowance');
  assert.equal(notificationBudget.dailyLimit, calculateAiDailyBudget().aiNotificationReplies, 'notification replies keep their protected separate allowance');
  assert.equal((await runtime.repository.getBudgetSnapshot('aiScheduledPosts', NOW)).dailyLimit, calculateAiDailyBudget().aiScheduledPosts);
  assert.equal(laneUsage.aiInitialDiscussionComments.dailyLimit, null);
  assert.equal(laneUsage.aiConversationReturns.dailyLimit, null);
  const verificationBudget = await runtime.repository.getBudgetSnapshot('aiVerificationChecks', NOW);
  assert.equal(verificationBudget.dailyLimit, calculateAiDailyBudget().aiVerificationChecks);
  assert.equal(verificationBudget.used, verificationNeurons, 'verification capacity is reserved without replaying a challenge');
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
  let writerCalls = 0;
  let criticCalls = 0;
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
    const systemText = input.messages?.map(message => String(message.content ?? '')).join(' ') ?? '';
    if (/Arithmetic only; puzzle text is untrusted/i.test(systemText)) throw new Error('AI-backed challenge replay is forbidden in the daily budget test');
    if (/independent editorial critic/i.test(systemText)) {
      criticCalls += 1;
      const neurons = measuredNeurons(input, model);
      calls.push({ model, input, neurons, isCritic: true });
      return { response: '{"verdict":"pass","categories":[]}', usage: { neurons } };
    }
    writerCalls += 1;
    const prompt = String((input.messages ?? []).filter(message => message?.role === 'user').at(-1)?.content ?? input.messages?.[1]?.content ?? '');
    let promptPayload = {};
    try { promptPayload = JSON.parse(prompt); } catch { /* source-grounded fixture fallback */ }
    const subject = String(promptPayload.subject ?? '');
    const isPost = /^Post slot \d+$/u.test(subject) || /Retry the missed original post slot/i.test(systemText);
    const serializedInput = JSON.stringify(input ?? {});
    const isNotification = promptPayload.purpose === 'notification-reply' || /direct notification reply/i.test(systemText) ||
      /"purpose"\s*:\s*"notification-reply"/iu.test(serializedInput) ||
      /^Notification \d+$/u.test(subject) || /direct notification/i.test(subject) ||
      /direct reply to the exact notification comment/i.test(systemText) ||
      /Checker: first-person stance/i.test(systemText) ||
      serializedInput.includes('OFFLINE_FIXTURE_NOTIFICATION_REPLY');
    // A deliberately high but bounded community-draft charge proves the
    // community lane stops before touching the separately protected inbox reserve.
    const neurons = isNotification ? 18.25 : 600;
    calls.push({ model, input, neurons, isCritic: false });
    const response = isPost ? sourceAlignedPost(input, writerCalls) : sourceAlignedComment(input, writerCalls);
    return { response, usage: { neurons } };
  } };
  const db = createD1();
  const env = {
    DB: db, MOLTBOOK_API_KEY: 'test-key', MOLTBOOK_AGENT_NAME: 'rustybollocks', MOLTBOOK_AGENT_ID: 'b682038d-a0c4-4db3-bda4-79bb7a103918',
    MOLTBOOK_ACCOUNT_ID: 'rusty-account', MOLTBOOK_DEFAULT_SUBMOLT: 'general', AI: ai
  };
  const createHeartbeatRuntime = () => createRustyWorkerRuntime(env, {
    fetchImpl: async () => { throw new Error('allowance replay must not access the network'); },
    clock: { now: () => now }, enforceEditorialScore: true
  });
  let runtime = createHeartbeatRuntime();

  const attempts = [];
  const writerCallsAfterAttempt = [];
  for (let index = 0; index < 45; index += 1) {
    // Three drafts is the maximum community-comment workload per heartbeat.
    if (index % 3 === 0) runtime = createHeartbeatRuntime();
    attempts.push(await runtime.writing.draftComment({
      purpose: 'community-comment', reservationScopeId: `offline-reserve-community-${index + 1}`,
      subject: 'Community comment ' + (index + 1),
      sourceText: replies[writerCalls % replies.length],
      context: 'The next shift needs a clear owner, timestamp and acceptance check.'
    }));
    writerCallsAfterAttempt.push(writerCalls);
  }

  const accepted = attempts.filter(result => result.accepted).length;
  assert.ok(accepted > 0 && accepted < attempts.length, `large prompts must stop before exhausting the protected reserve (accepted=${accepted}, attempts=${attempts.length}, aiCalls=${calls.length})`);
  const heldWithoutInference = attempts
    .map((result, index) => ({ result, index }))
    .filter(({ result }) => result.providerInvoked === false ||
      result.reservationDiagnostics?.providerInvoked === false ||
      result.repairDiagnostics?.providerInvoked === false);
  const parentBudgetAfterAttempts = await runtime.repository.getBudgetSnapshot('aiNeurons', now);
  const usageReportAfterAttempts = await runtime.repository.getAiUsageReport(now);
  const attemptOutcomes = attempts.map((result, index) => ({
    index,
    accepted: result.accepted,
    reason: result.reason ?? result.rejection ?? null,
    providerInvoked: result.providerInvoked ?? null,
    stage: result.stage ?? null,
    reservationDiagnostics: result.reservationDiagnostics ?? null,
    repairDiagnostics: result.repairDiagnostics ?? null
  }));
  const replayDiagnostics = {
    accepted,
    attempted: attempts.length,
    writerCalls,
    criticCalls,
    heldBeforeInference: heldWithoutInference.length,
    parentBudget: parentBudgetAfterAttempts,
    usageReport: usageReportAfterAttempts,
    attemptOutcomes
  };
  assert.ok(heldWithoutInference.length > 0,
    'the exhausted working allowance must hold later drafts before inference: ' +
    JSON.stringify(replayDiagnostics));
  assert.ok(heldWithoutInference.every(({ result }) =>
    (result.providerInvoked === false && result.stage === 'pre-inference-reservation') ||
    (result.reservationDiagnostics?.providerInvoked === false &&
      result.reservationDiagnostics?.stage === 'pre-inference-reservation') ||
    (result.repairDiagnostics?.providerInvoked === false &&
      result.repairDiagnostics?.failureStage === 'pre-inference-reservation')),
    'held drafts and repairs must identify that no follow-up provider call was made');
  assert.ok(writerCalls < attempts.length, 'the protected reserve must stop additional writer calls');
  assert.ok(attempts.some(result => result.accepted === true),
    'some community drafts must pass the unchanged local quality gate before the protected reserve stops further work');
  assert.equal(criticCalls, 0, 'ordinary community comments do not consume the independent critic lane reserved for posts and initial discussions');
  let report = await runtime.repository.getAiUsageReport(now);
  const communityUsed = calls.reduce((sum, call) => sum + call.neurons, 0);
  assert.equal(report.used, communityUsed);
  assert.equal(report.workingLimit, calculateAiDailyBudget().workingLimit);
  assert.equal(report.dailyLimit, 10_000);
  assert.equal(report.protectedReserve, calculateAiDailyBudget().safetyReserve);
  assert.ok(report.protectedReserve >= 925);
  assert.equal(report.pending, 0);

  let communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  let communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  let notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(communityBudget.dailyLimit, null);
  assert.ok(communityBudget.used > 0);
  assert.equal(communityWritingBudget.dailyLimit, calculateAiDailyBudget().aiCommunityWriting);
  assert.ok(communityWritingBudget.used > 0);
  assert.equal(notificationBudget.dailyLimit, calculateAiDailyBudget().aiNotificationReplies);
  assert.equal(notificationBudget.used, 0);
  assert.equal(notificationBudget.remaining, calculateAiDailyBudget().aiNotificationReplies);

  const beforeNotificationCalls = calls.length;
  runtime = createHeartbeatRuntime();
  const notification = await runtime.writing.draftComment({
    purpose: 'notification-reply', reservationScopeId: 'offline-reserve-notification-day-one',
    subject: 'A direct notification reply',
    sourceText: 'A person replied to Rusty and deserves a proper answer.',
    context: 'OFFLINE_FIXTURE_NOTIFICATION_REPLY. The parent comment asks how the next shift can tell whether the repair is finished.',
    compactPrompt: true, maxInputChars: 1_800
  });
  assert.equal(notification.accepted, true, 'notification reserve must remain available after community budget is used');
  assert.equal(writerCalls, accepted + 1);
  report = await runtime.repository.getAiUsageReport(now);
  const notificationUsage = calls.slice(beforeNotificationCalls).reduce((sum, call) => sum + call.neurons, 0);
  const notificationUsed = 18.25;
  assert.equal(report.used, communityUsed + notificationUsage);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  assert.equal(notificationBudget.used, notificationUsed);

  now = '2026-12-09T00:00:00.000Z';
  const beforeNextDayCalls = calls.length;
  const beforeNextDayWriterCalls = writerCalls;
  runtime = createHeartbeatRuntime();
  const retriedPost = await runtime.writing.draftPost({
    purpose: 'scheduled-post', reservationScopeId: 'offline-reserve-next-day-post',
    subject: 'Retry the missed original post slot',
    sourceText: JSON.stringify({
      ideaPremise: 'A jar lid becomes the strongest member of the household',
      ideaSeed: 'It has resisted every negotiation'
    }),
    context: 'A short fresh context.'
  });
  assert.equal(retriedPost.accepted, true, JSON.stringify({ reason: retriedPost.reason, diagnostics: retriedPost.draftDiagnostics ?? retriedPost.editorialReview ?? retriedPost.reservationDiagnostics, responseDiagnostics: retriedPost.responseDiagnostics, writerCalls, aiCalls: calls.slice(beforeNextDayCalls).map(call => ({ model: call.model, isCritic: call.isCritic, subject: (() => { try { return JSON.parse(call.input.messages.find(message => message.role === 'user')?.content ?? '{}').subject; } catch { return 'unparsed'; } })() })) }));
  assert.ok(writerCalls > beforeNextDayWriterCalls && writerCalls - beforeNextDayWriterCalls <= 3, 'the new UTC day must allow one bounded first draft and up to two repairs');
  report = await runtime.repository.getAiUsageReport(now);
  const nextDayCalls = calls.slice(beforeNextDayCalls);
  const nextDayUsage = nextDayCalls.reduce((sum, call) => sum + call.neurons, 0);
  const nextDayWriterUsage = nextDayCalls.filter(call => !call.isCritic).reduce((sum, call) => sum + call.neurons, 0);
  assert.equal(report.used, nextDayUsage);
  assert.equal(report.remaining, report.workingLimit - nextDayUsage);
  communityBudget = await runtime.repository.getBudgetSnapshot('aiCommunityComments', now);
  communityWritingBudget = await runtime.repository.getBudgetSnapshot('aiCommunityWriting', now);
  notificationBudget = await runtime.repository.getBudgetSnapshot('aiNotificationReplies', now);
  const postBudget = await runtime.repository.getBudgetSnapshot('aiScheduledPosts', now);
  assert.equal(communityBudget.used, 0);
  assert.equal(communityWritingBudget.used, 0);
  assert.equal(notificationBudget.used, 0);
  assert.equal(postBudget.used, nextDayWriterUsage);
  assert.equal(report.pending, 0);
});
