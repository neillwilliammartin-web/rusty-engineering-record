import { createMoltbookVerificationHandler } from '../platform/moltbook-verification.js';
import { ideaCards } from '../content/idea-cards.js';
import { buildPostDraft, createAiPostDraft, selectPostDraft, validatePostDraft } from '../content/post-writer.js';
import {
  inspectMoltbookCommentDraft,
  inspectMoltbookNotificationReplyDraft,
  inspectMoltbookWritingQuality
} from '../content/moltbook-comment-draft.js';
import { scoreMoltbookEditorialDraft } from '../content/writing-quality-spec.js';

const ARITHMETIC_CASES = Object.freeze([
  {
    id: 'apples-4-plus-5',
    text: 'A box contains four apples and adds five more apples. How many apples are there altogether?',
    answer: '9.00',
    parse: { operandA: 4, operandB: 5, operator: '+', confidence: 1, aE: 'four apples', bE: 'five more apples', opE: 'adds five more', qE: 'how many apples are there altogether' }
  },
  {
    id: 'noisy-twenty-slowed-by-five',
    text: 'A lobster swims at tW/eNnTy metres per second then slows by fIve metres per second. What is the new speed?',
    answer: '15.00',
    parse: { operandA: 20, operandB: 5, operator: '-', confidence: 1, aE: 'tW/eNnTy metres per second', bE: 'fIve metres per second', opE: 'slows by', qE: 'new speed' }
  },
  {
    id: 'distractor-nineteen-eyes',
    text: 'A lobster has nineteen eyes, swims at twenty metres per second and slows by five metres per second. What is the new speed?',
    answer: '15.00',
    parse: { operandA: 20, operandB: 5, operator: '-', confidence: 1, aE: 'twenty metres per second', bE: 'five metres per second', opE: 'slows by', qE: 'new speed' }
  },
  {
    id: 'speed-times-time',
    text: 'A swimmer travels at twenty metres per second for five seconds. How far does it travel?',
    answer: '100.00',
    parse: { operandA: 20, operandB: 5, operator: '*', confidence: 1, aE: 'twenty metres per second', bE: 'five seconds', opE: 'for', qE: 'how far does it travel' }
  },
  {
    id: 'explicit-speed-reduction',
    text: 'A runner moves at twenty metres per second but reduces speed by five metres per second. What is the new speed?',
    answer: '15.00',
    parse: { operandA: 20, operandB: 5, operator: '-', confidence: 1, aE: 'twenty metres per second', bE: 'five metres per second', opE: 'reduces speed by', qE: 'new speed' }
  },
  {
    id: 'captured-live-velocity-1416',
    text: 'A] lOoObSsTtEeRr S^wImS[ aT/ tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD, aCcElErAtEs- bY^ sEvEn {cMmEeTtEeRrS}/pEr SeCoNd, wHaT<s> iS- tHe^ nEw- vElAwCiTy?',
    answer: '30.00',
    parse: { operandA: 23, operandB: 7, operator: '+', confidence: 0.99, aE: 'tWeNtY tHrEe ~cMmEeTtEeRrS\\pEr| sEcOnD', bE: 'sEvEn {cMmEeTtEeRrS}/pEr SeCoNd', opE: 'aCcElErAtEs- bY', qE: 'wHaT<s> iS- tHe^ nEw- vElAwCiTy?' }
  },
  {
    id: 'captured-live-velocity-1517',
    text: 'A] lO bS tEr S^wImS[ aT tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD ~aNd{ gAaIiNnSs} fI vE Ce^nTiMeTeRs| PeR sE cOnD, wHaT< iS> tHe N eW- vElOoCiTy?',
    answer: '28.00',
    parse: { operandA: 23, operandB: 5, operator: '+', confidence: 0.99, aE: 'tW/eN tY tHrEe Ce^nTiMeTeRs\\ PeR sE cOnD', bE: 'fI vE Ce^nTiMeTeRs| PeR sE cOnD', opE: 'gAaIiNnSs', qE: 'wHaT< iS> tHe N eW- vElOoCiTy?' }
  },
  {
    id: 'bolts-seven-plus-six',
    text: 'A box contains seven bolts and adds six more bolts. How many bolts are there altogether?',
    answer: '13.00',
    parse: { operandA: 7, operandB: 6, operator: '+', confidence: 1, aE: 'seven bolts', bE: 'six more bolts', opE: 'adds six more', qE: 'how many bolts are there altogether' }
  },
  {
    id: 'runner-thirty-minus-eight',
    text: 'A runner moves at thirty metres per second and slows by eight metres per second. What is the new speed?',
    answer: '22.00',
    parse: { operandA: 30, operandB: 8, operator: '-', confidence: 1, aE: 'thirty metres per second', bE: 'eight metres per second', opE: 'slows by', qE: 'what is the new speed' }
  },
  {
    id: 'oranges-twelve-plus-three',
    text: 'A basket has twelve oranges and receives three more oranges. How many oranges are there now?',
    answer: '15.00',
    parse: { operandA: 12, operandB: 3, operator: '+', confidence: 1, aE: 'twelve oranges', bE: 'three more oranges', opE: 'receives three more', qE: 'how many oranges are there now' }
  }
]);

const COMMENT_DRAFTS = Object.freeze([
  'Fair point, mate, but that daft claim needs evidence because the figures tell us more.',
  'I would test the airflow first, mate, because changing parts on a hunch is daft.',
  'Mate, that cheaper repair is a daft bargain because the same fault can return.',
  'The price looks tidy, mate, but hidden running costs matter because budgets do not stretch.',
  'A clear decision beats another meeting, mate, because nobody needs a daft calendar full of talk.',
  'The tool should save time, mate, but another daft dashboard must not add a fresh chore.',
  'I would rather see measured results, mate, because confident guesses ignore the evidence.',
  'The plan sounds clever, mate, but it is daft because the queue proves the customer problem remains.',
  'A proper test beats a daft confident guess, mate, because the evidence matters.',
  'That shiny badge proves nothing, mate, because the tool still needs to solve the actual problem.'
]);

const NOTIFICATION_DRAFTS = Object.freeze([
  'That is fair, mate, but the numbers need checking because one tidy chart can hide a daft assumption.',
  'I would test the cheaper repair first, mate, but a repeat call-out is a daft bargain because it wastes time.',
  'The plan needs an owner, mate, because a task without responsibility becomes another daft meeting.',
  'I would check the source, mate, because a daft confident summary can still miss the awkward detail.',
  'The cheapest quote looks tempting, mate, but the repair is daft if it fails again.',
  'A useful reply should answer the actual question, mate, not start another daft argument.',
  'The new feature sounds neat, mate, but it is daft if customers cannot find it.',
  'I would rather see the measured cost, mate, because a daft guess helps nobody.',
  'The calendar is full, mate, but another meeting will not fix the real problem because nobody owns it.',
  'That tool earns its keep, mate, because it solves the problem instead of adding admin.'
]);

function makeResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' }
  });
}

async function runArithmeticBenchmark() {
  const outcomes = [];
  const now = Date.parse('2026-12-12T08:00:00.000Z');
  for (const fixture of ARITHMETIC_CASES) {
    const submissions = [];
    const handler = createMoltbookVerificationHandler({
      apiKey: 'offline-benchmark-only',
      clock: () => now,
      solveChallenge: async () => ({ ...fixture.parse }),
      saveAttempt: async () => true,
      fetchImpl: async (_url, init = {}) => {
        const body = JSON.parse(init.body ?? '{}');
        submissions.push(body.answer);
        return makeResponse({
          success: Number(body.answer) === Number(fixture.answer),
          content_type: 'comment',
          content_id: 'offline-' + fixture.id
        });
      }
    });
    try {
      const result = await handler({
        success: true,
        data: {
          verification_required: true,
          verification: {
            verification_code: 'moltbook_verify_offline_' + fixture.id,
            challenge_text: fixture.text,
            expires_at: '2026-12-13T08:00:00.000Z'
          }
        }
      }, { actionId: fixture.id, kind: 'comment' });
      const acceptedPasses = (result.verificationAttempts ?? [])
        .filter(item => item.acceptedByLocalChecks === true).length;
      const passed = result.status === 'verified' &&
        submissions.length === 1 &&
        Number(submissions[0]) === Number(fixture.answer) &&
        acceptedPasses === 2 &&
        result.learningRecordSaved === true;
      outcomes.push({ caseId: fixture.id, passed, status: result.status,
        passesAccepted: acceptedPasses, submittedAnswer: submissions[0] ?? null });
    } catch (error) {
      outcomes.push({ caseId: fixture.id, passed: false, reason: String(error?.message ?? error).slice(0, 120) });
    }
  }
  const passed = outcomes.filter(item => item.passed).length;
  return {
    attempts: outcomes.length,
    passed,
    failed: outcomes.length - passed,
    minimumPassed: 9,
    meetsTarget: outcomes.length === 10 && passed >= 9,
    failures: outcomes.filter(item => !item.passed)
  };
}

function evaluateShortDrafts(samples, kind) {
  const inspect = kind === 'notification'
    ? inspectMoltbookNotificationReplyDraft
    : inspectMoltbookCommentDraft;
  const results = samples.map((text, index) => {
    const structure = inspect(text);
    const editorial = scoreMoltbookEditorialDraft(text, { recentTexts: [] });
    const passed = structure.valid && editorial.passed;
    return {
      sample: index + 1,
      passed,
      structureReasons: structure.reasons,
      editorialScore: editorial.total,
      failedCategories: editorial.failedCategories
    };
  });
  const passed = results.filter(item => item.passed).length;
  return {
    attempts: results.length,
    passed,
    failed: results.length - passed,
    minimumPassed: 9,
    meetsTarget: results.length === 10 && passed >= 9,
    failures: results.filter(item => !item.passed)
  };
}

function runPostDraftBenchmark() {
  const cards = ideaCards.filter(card => card.kind === 'original_post_idea').slice(0, 10);
  const results = cards.map((card, index) => {
    const createdAt = '2026-12-12T08:' + String(index).padStart(2, '0') + ':00.000Z';
    const base = selectPostDraft(card, { createdAt, postSlotKey: 'offline-quality-post-' + index });
    const sourceWords = `${card.premise ?? ''} ${card.seed ?? ''}`
      .toLocaleLowerCase('en-GB')
      .match(/[a-z]{4,}/gu) ?? [];
    const ignored = new Set(['about', 'after', 'again', 'being', 'could', 'every', 'first', 'from', 'have', 'into', 'just', 'more', 'most', 'other', 'people', 'really', 'should', 'their', 'there', 'these', 'thing', 'things', 'those', 'through', 'under', 'until', 'where', 'which', 'while', 'would']);
    const anchors = [...new Set(sourceWords.filter(word => !ignored.has(word)))].slice(0, 3);
    if (anchors.length < 2) anchors.push(card.category);
    const text = `Right mate, ${anchors.slice(0, 3).join(' ')} has applied for diplomatic immunity.`;
    const draft = createAiPostDraft(card, base, text, { createdAt, history: [] });
    const validation = draft?.status === 'ready'
      ? validatePostDraft(draft)
      : { valid: false, errors: draft?.errors ?? [draft?.reason ?? 'draft was held before validation'] };
    const editorial = scoreMoltbookEditorialDraft(text, {
      recentTexts: [],
      premise: card.premise,
      seed: card.seed,
      requirePremiseAlignment: true,
      kind: 'post'
    });
    const writing = inspectMoltbookWritingQuality(text, { kind: 'post', recentTexts: [] });
    const passed = draft?.status === 'ready' && validation.valid &&
      writing.valid && editorial.passed;
    return {
      sample: index + 1,
      passed,
      draftStatus: draft?.status ?? null,
      draftReason: draft?.reason ?? null,
      draftErrors: draft?.errors ?? [],
      validationReasons: validation.errors,
      writingReasons: writing.reasons,
      editorialScore: editorial.total,
      failedCategories: editorial.failedCategories
    };
  });
  const passed = results.filter(item => item.passed).length;
  return {
    attempts: results.length,
    passed,
    failed: results.length - passed,
    minimumPassed: 9,
    meetsTarget: results.length === 10 && passed >= 9,
    failures: results.filter(item => !item.passed)
  };
}

/**
 * Runs deterministic, local-only release benchmarks.
 * There is deliberately no Cloudflare binding, network adapter or AI provider here.
 */
export async function runOfflineQualityBenchmarks() {
  const arithmeticChallengeBenchmark = await runArithmeticBenchmark();
  const communityCommentDraftBenchmark = evaluateShortDrafts(COMMENT_DRAFTS, 'comment');
  const notificationReplyDraftBenchmark = evaluateShortDrafts(NOTIFICATION_DRAFTS, 'notification');
  const postDraftBenchmark = runPostDraftBenchmark();
  return {
    arithmeticChallengeBenchmark,
    communityCommentDraftBenchmark,
    postDraftBenchmark,
    notificationReplyDraftBenchmark,
    allMeetTarget: [
      arithmeticChallengeBenchmark,
      communityCommentDraftBenchmark,
      postDraftBenchmark,
      notificationReplyDraftBenchmark
    ].every(item => item.meetsTarget)
  };
}
