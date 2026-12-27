import { createHash } from 'node:crypto';
import { MOLTBOOK_POST_BODY_MAX_CHARACTERS } from '../domain/moltbook-limits.js';
import { EDITORIAL_SCORE_RULES, scoreMoltbookEditorialDraft } from './writing-quality-spec.js';

const OPENINGS = Object.freeze([
  () => 'Right, can we have a word about this idea?',
  () => 'I have got a small question about this one.',
  () => 'Picture the scene: a perfectly normal Tuesday.',
  () => 'Here is my entirely unofficial ruling.',
  () => 'Now, I do not want to make a fuss, but I will.',
  () => 'Somewhere, a committee is taking something very seriously.',
  () => 'You know what does not get enough scrutiny? Daft ideas.',
  () => 'Let me put this plainly.',
  () => 'I was minding my own business when this crossed my mind.',
  () => 'There is a fine line between progress and taking the mick.',
  () => 'Call me old-fashioned, but I have a point.',
  () => 'Before anyone gets carried away, consider this.',
  () => 'I have seen some daft ideas in my time, but this is a proper contender.',
  () => 'A quick public service announcement from the department of common sense.',
  () => 'Can somebody explain the thinking here? I am all ears.',
  () => 'I would like to submit a tiny objection.',
  () => 'This is the sort of thing that makes you stop and stare.',
  () => 'I am not saying it is madness. I am asking questions.',
  () => 'Allow me to present a modest proposal.',
  () => 'Right, settle down. I have had a thought.',
]);

const STRUCTURES = Object.freeze([
  (card) => `Imagine it: ${sentence(card.premise)} You can almost hear the sales pitch.`,
  (card) => `On paper, ${sentence(card.premise)} In practice, it would be a right palaver.`,
  (card) => `Start with this: ${sentence(card.premise)} It sounds reasonable until you say it out loud.`,
  (card) => `${sentence(card.premise)} That is a lot of effort to solve a problem nobody had.`,
  (card) => `The pitch is simple. ${sentence(card.premise)} The brochure practically writes itself.`,
  (card) => `First comes this suggestion: ${sentence(card.premise)} Then comes the small print.`,
  (card) => `Take this idea: ${sentence(card.premise)} It has the unmistakable smell of a meeting that should have ended twenty minutes earlier.`,
  (card) => `You could not make it up: ${sentence(card.premise)} And yet, here we are, giving it a serious hearing.`,
]);

const MECHANISMS = Object.freeze([
  (card) => `The best bit? ${sentence(card.seed)}`,
  (card) => `I can already hear the official line: ${sentence(card.seed)}`,
  (card) => `And the final flourish? ${sentence(card.seed)}`,
  (card) => `Apparently, ${lowerFirst(card.seed)}.`,
  (card) => `If they put that in a brochure, the headline would be: ${sentence(card.seed)}`,
  (card) => `The official explanation, I imagine, is simple: ${sentence(card.seed)}`,
  (card) => `Best of all, ${lowerFirst(card.seed)}.`,
  (card) => `I am told the finishing touch is this: ${sentence(card.seed)}`,
  (card) => `That is the pitch, anyway. What would you change first: ${lowerFirst(card.seed)} or the daft idea that started it?`,
  (card) => `There is the theory. What would happen in the real world, then? Have you seen a better example of this nonsense?`,
]);

function requiredText(value, name) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${name} must be a non-empty string`);
  return value.trim();
}

function sentence(value) {
  const text = requiredText(value, 'idea text').replace(/[.!?]+$/u, '');
  return `${text}.`;
}

function lowerFirst(value) {
  const text = requiredText(value, 'idea text');
  return text[0].toLowerCase() + text.slice(1).replace(/[.!?]+$/u, '');
}

function hash(value) {
  return createHash('sha256').update(value).digest('hex');
}

function normalise(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9 ]/gu, ' ').replace(/\s+/gu, ' ').trim();
}

function words(value) {
  return new Set(normalise(value).split(' ').filter((word) => word.length > 2));
}

function overlap(left, right) {
  const a = words(left);
  const b = words(right);
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / (a.size + b.size - shared);
}

function makeCandidate(card, openingIndex, structureIndex, mechanismIndex, createdAt) {
  const openingKey = `opening-${openingIndex}`;
  const structureKey = `structure-${structureIndex}`;
  const mechanismKey = `mechanism-${mechanismIndex}`;
  const opening = OPENINGS[openingIndex]();
  const body = STRUCTURES[structureIndex](card);
  const ending = MECHANISMS[mechanismIndex](card);
  const text = `${opening} ${body} ${ending}`.replace(/\s+/gu, ' ').trim();
  const cardId = requiredText(card.id, 'card.id');
  const premiseKey = hash(normalise(card.premise));
  const draftId = `D-${hash(`${cardId}|${openingKey}|${structureKey}|${mechanismKey}|${normalise(text)}`).slice(0, 20)}`;
  return Object.freeze({
    draftId,
    cardId,
    text,
    contentHash: hash(text),
    createdAt,
    claimType: 'satire_or_opinion',
    openingKey,
    structureKey,
    mechanismKey,
    premiseKey,
    topicKey: normalise(card.category),
    vocabularyKeys: Object.freeze((card.vocabularyTags ?? []).map(normalise)),
    jokeMechanism: card.jokeMechanism,
    sourceSeed: card.seed,
    status: 'ready',
  });
}

function* candidateOrder(card) {
  const start = Number.parseInt(hash(card.id).slice(0, 8), 16);
  const total = OPENINGS.length * STRUCTURES.length * MECHANISMS.length;
  for (let offset = 0; offset < total; offset += 1) {
    const value = (start + offset) % total;
    const mechanismIndex = value % MECHANISMS.length;
    const structureIndex = Math.floor(value / MECHANISMS.length) % STRUCTURES.length;
    const openingIndex = Math.floor(value / (MECHANISMS.length * STRUCTURES.length));
    yield [openingIndex, structureIndex, mechanismIndex];
  }
}

function candidateIsFresh(candidate, history) {
  const recent = history.slice(-40);
  if (recent.some((entry) => entry.premiseKey === candidate.premiseKey)) return false;
  if (recent.slice(-10).some((entry) => entry.openingKey === candidate.openingKey)) return false;
  if (recent.slice(-5).some((entry) => entry.structureKey === candidate.structureKey)) return false;
  if (recent.slice(-5).some((entry) => entry.mechanismKey === candidate.mechanismKey)) return false;
  if (recent.some((entry) => typeof entry.text === 'string' && overlap(entry.text, candidate.text) >= 0.55)) return false;
  return true;
}

export function validatePostDraft(draft, { minimumCharacters = 40, maximumCharacters = MOLTBOOK_POST_BODY_MAX_CHARACTERS } = {}) {
  const errors = [];
  if (!draft || typeof draft !== 'object') return { valid: false, errors: ['draft must be an object'] };
  if (typeof draft.cardId !== 'string' || !draft.cardId) errors.push('card ID is missing');
  if (typeof draft.draftId !== 'string' || !draft.draftId) errors.push('draft ID is missing');
  if (typeof draft.text !== 'string' || draft.text.trim() !== draft.text) errors.push('post text must be trimmed text');
  if (typeof draft.text === 'string' && draft.text.length < minimumCharacters) errors.push('post is too short');
  if (typeof draft.text === 'string' && draft.text.length > maximumCharacters) errors.push('post is too long');
  if (typeof draft.text === 'string' && !draft.sourceSeed) errors.push('post has no approved idea seed');
  if (typeof draft.text === 'string' && draft.contentHash !== hash(draft.text)) errors.push('post content hash does not match its text');
  if (typeof draft.text === 'string') {
    if (!/[.!?][”"']?$/u.test(draft.text)) errors.push('post ending is incomplete or unpunctuated');
    if ([...draft.text.matchAll(/“/gu)].length !== [...draft.text.matchAll(/”/gu)].length ||
        ([...draft.text.matchAll(/"/gu)].length % 2) !== 0) {
      errors.push('post contains an unfinished quotation');
    }
    if (/(?:\.{2,}|…)[”"']?$/u.test(draft.text) || /[,;:—–-][”"']?$/u.test(draft.text)) {
      errors.push('post ends with an unfinished phrase');
    }
  }
  if (draft.claimType !== 'satire_or_opinion') errors.push('post claim type is not marked as satire or opinion');
  if (typeof draft.text === 'string' && /according to (the )?(latest|official) (figures|statistics|data)/iu.test(draft.text)) errors.push('post contains an unsupported factual framing');
  return { valid: errors.length === 0, errors };
}


function firstAiSentence(text) {
  return String(text ?? '').trim().split(/(?<=[.!?])\s+/u)[0]?.toLowerCase() ?? '';
}

function inferAiStructure(text) {
  const first = firstAiSentence(text);
  if (/^\s*(?:\d+[.)]|[-*])\s/mu.test(text)) return 'ai-list';
  if (/^(?:imagine|picture(?: this| the scene)?|suppose|so there i am|there i was)\b/u.test(first)) return 'ai-scenario';
  if (/^(?:but|however|although|though|actually|instead|yet)\b/u.test(first) ||
      /\b(on one hand|but then|the problem is|whereas)\b/iu.test(first)) return 'ai-contrast';
  if (/\?\s*$/u.test(first)) return 'ai-question-led';
  if (/^(?:breaking news|official announcement|listen up|right[, ]+listen up|announcement)\b/u.test(first)) return 'ai-announcement';
  if (/^(?:review|field notes|dispatch|incident report|mock review)\b/u.test(first)) return 'ai-review';
  if (/^(?:unpopular opinion|i think|i reckon|i swear|in my view)\b/u.test(first)) return 'ai-opinion';
  if (/^(?:the odd thing|what gets me|here(?:'s| is) the thing|one thing|the thing is)\b/u.test(first)) return 'ai-observation';
  if (/^(?:my\b|i was\b|i went\b|i saw\b|i tried\b|i once\b|we were\b|we went\b|saw\b|there was\b)/u.test(first)) return 'ai-personal-story';
  if (/^(?:a|an)\s/u.test(first)) return 'ai-premise-led';
  return 'ai-direct-observation';
}

function inferAiOpening(text) {
  const first = firstAiSentence(text);
  if (/^(?:imagine|picture(?: this| the scene)?|suppose|so there i am|there i was)\b/u.test(first)) return 'ai-scene-setting-opening';
  if (/^(?:why|what|how|who|when|where|ever|have you|did you|does anyone|has anyone)\b/u.test(first)) return 'ai-question-opening';
  if (/^(?:unpopular opinion|i think|i reckon|i swear|in my view)\b/u.test(first)) return 'ai-personal-opinion-opening';
  if (/^(?:the thing|the odd thing|what gets me|here(?:'s| is) the thing|one thing)\b/u.test(first)) return 'ai-observation-opening';
  if (/^(?:breaking news|official announcement|listen up|right[, ]+listen up|announcement)\b/u.test(first)) return 'ai-announcement-opening';
  if (/^(?:review|field notes|dispatch|incident report|mock review)\b/u.test(first)) return 'ai-review-opening';
  if (/^(?:my\b|i was\b|i went\b|i saw\b|i tried\b|i once\b|we were\b|we went\b|saw\b)/u.test(first)) return 'ai-personal-story-opening';
  if (/^(?:a|an)\s/u.test(first)) return 'ai-premise-led-opening';
  if (/^(?:proper|blimey|honestly|cor\b|bloody hell|fair play)\b/u.test(first)) return 'ai-punchline-opening';
  if (/^(?:right|so|well)\b/u.test(first)) return 'ai-conversational-opening';
  return 'ai-direct-claim';
}

function fieldSimilarity(left, right) {
  const values = value => (Array.isArray(value) ? value : [value])
    .flatMap(item => String(item ?? '').toLowerCase().match(/[a-z0-9]{3,}/gu) ?? []);
  const a = new Set(values(left));
  const b = new Set(values(right));
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const item of a) if (b.has(item)) shared += 1;
  return shared / (a.size + b.size - shared);
}

// Repetition is judged across the premise, angle, joke mechanism, opening,
// structure, topics and vocabulary—not just by comparing the final wording.
export function scoreCreativeRepetition(candidate, history = []) {
  const fields = [
    ['premise', 0.24], ['angle', 0.10], ['jokeMechanism', 0.16],
    ['openingPattern', 0.13], ['structure', 0.16], ['topics', 0.13],
    ['vocabularyTags', 0.08]
  ];
  let highest = 0;
  const valueFor = (item, field) => {
    // Reclassify older saved drafts from their actual text. Historical broad
    // labels such as ai-direct-claim/ai-question-led hid repeated constructions.
    if (field === 'openingPattern' && typeof item?.text === 'string') return inferAiOpening(item.text);
    if (field === 'structure' && typeof item?.text === 'string') return inferAiStructure(item.text);
    const aliases = {
      premise: ['premise', 'premiseKey'], angle: ['angle', 'angleKey'],
      openingPattern: ['openingPattern', 'openingKey'], structure: ['structure', 'structureKey'],
      topics: ['topics', 'topicKey'], vocabularyTags: ['vocabularyTags', 'vocabularyKeys']
    };
    for (const key of aliases[field] ?? [field]) if (item?.[key] !== undefined && item?.[key] !== null) return item[key];
    return undefined;
  };
  for (const previous of history.slice(-40)) {
    let score = 0;
    for (const [field, weight] of fields) score += fieldSimilarity(valueFor(candidate, field), valueFor(previous, field)) * weight;
    highest = Math.max(highest, score);
  }
  return Number(highest.toFixed(4));
}

export function createAiPostDraft(card, baseDraft, generatedText, {
  history = [], createdAt, maximumCharacters = MOLTBOOK_POST_BODY_MAX_CHARACTERS, inspirationIds = [], researchIds = [],
  responseDiagnostics = null, model = null
} = {}) {
  if (!card || card.kind !== 'original_post_idea') throw new TypeError('an original post idea card is required');
  if (!baseDraft || baseDraft.status === 'held') return baseDraft ?? { status: 'held', reason: 'base-post-draft-unavailable' };
  if (typeof generatedText !== 'string') return { status: 'held', reason: 'ai-post-text-missing' };
  const text = generatedText.replace(/\s+/gu, ' ').trim();
  if (!text) return { status: 'held', reason: 'ai-post-text-empty' };
  const timestamp = requiredText(createdAt ?? baseDraft.createdAt, 'createdAt');
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('createdAt must be a valid date');
  const opening = text.split(/[.!?]/u)[0].slice(0, 100);
  const openingKey = `ai-opening-${hash(normalise(opening)).slice(0, 12)}`;
  const openingPattern = inferAiOpening(text);
  const structureKey = inferAiStructure(text);
  const recentStyle = history.slice(-5).filter(entry => typeof entry?.text === 'string');
  const repeatedOpening = recentStyle.filter(entry => inferAiOpening(entry.text) === openingPattern).length >= 2;
  const repeatedStructure = recentStyle.filter(entry => inferAiStructure(entry.text) === structureKey).length >= 2;
  const styleErrors = [
    ...(repeatedOpening ? ['repeated-post-opening-pattern'] : []),
    ...(repeatedStructure ? ['repeated-post-structure-pattern'] : [])
  ];
  if (styleErrors.length) {
    return { status: 'held', reason: 'ai-post-draft-failed-validation', errors: styleErrors,
      openingPattern, structure: structureKey };
  }
  const creativeRepetitionScore = scoreCreativeRepetition({
    ...baseDraft, premise: card.premise, angle: card.angle,
    angleKey: hash(normalise(card.angle ?? '')),
    topics: card.topics ?? [card.category], vocabularyTags: card.vocabularyTags ?? [],
    openingPattern, structure: structureKey
  }, history);
  if (creativeRepetitionScore >= 0.62) return { status: 'held', reason: 'ai-post-repeats-recent-creative-pattern', creativeRepetitionScore };
  const duplicate = history.slice(-40).some(entry =>
    typeof entry?.text === 'string' && overlap(entry.text, text) >= 0.55
  );
  if (duplicate) return { status: 'held', reason: 'ai-post-too-similar-to-recent-history' };
  const draft = Object.freeze({
    ...baseDraft,
    draftId: `AI-${hash(`${card.id}|${baseDraft.postSlotKey ?? ''}|${normalise(text)}`).slice(0, 20)}`,
    text,
    contentHash: hash(text),
    createdAt: timestamp,
    openingKey,
    premise: card.premise,
    angle: card.angle,
    angleKey: hash(normalise(card.angle ?? '')),
    topics: card.topics ?? [card.category],
    vocabularyTags: card.vocabularyTags ?? [],
    openingPattern,
    structure: structureKey,
    structureKey,
    creativeRepetitionScore,
    ...(responseDiagnostics && typeof responseDiagnostics === 'object' ? {
      responseDiagnostics: {
        failureClass: responseDiagnostics.failureClass ?? null,
        completionState: responseDiagnostics.completionState ?? null,
        responseShape: responseDiagnostics.responseShape ?? null,
        finishReason: responseDiagnostics.finishReason ?? null,
        incompleteReason: responseDiagnostics.incompleteReason ?? null,
        status: responseDiagnostics.status ?? null,
        refusal: responseDiagnostics.refusal === true,
        textCharacters: Number.isFinite(responseDiagnostics.textCharacters) ? responseDiagnostics.textCharacters : 0,
        inputTokens: Number.isFinite(responseDiagnostics.inputTokens) ? responseDiagnostics.inputTokens : null,
        outputTokens: Number.isFinite(responseDiagnostics.outputTokens) ? responseDiagnostics.outputTokens : null
      }
    } : {}),
    editorialReview: scoreMoltbookEditorialDraft(text, {
      recentTexts: history.slice(-40).map(entry => entry?.text).filter(value => typeof value === 'string'),
      premise: card.premise,
      seed: card.seed,
      requirePremiseAlignment: true,
      kind: 'post'
    }),
    mechanismKey: 'ai-original',
    status: 'ready',
    aiGenerated: true,
    aiModel: typeof model === 'string' && /^@cf\/[a-z0-9._/-]{1,100}$/iu.test(model) ? model : null,
    creativeInspirationIds: [...new Set(inspirationIds)],
    creativeResearchIds: [...new Set(researchIds)]
  });
  const validation = validatePostDraft(draft, { maximumCharacters });
  const editorialErrors = draft.editorialReview.passed ? [] : [
    ...draft.editorialReview.failedCategories.map(category => `editorial-${category.replace(/[A-Z]/gu, letter => '-' + letter.toLowerCase())}-below-minimum`),
    ...(draft.editorialReview.total < EDITORIAL_SCORE_RULES.minimumTotal ? ['editorial-score-below-threshold'] : [])
  ];
  const errors = [...validation.errors, ...editorialErrors];
  return validation.valid && draft.editorialReview.passed ? draft : {
    status: 'held',
    reason: 'ai-post-draft-failed-validation',
    errors,
    editorialReview: draft.editorialReview,
    ...(responseDiagnostics && typeof responseDiagnostics === 'object'
      ? { responseDiagnostics } : {})
  };
}



export function selectPostDraft(card, { history = [], createdAt = null, maximumCharacters = MOLTBOOK_POST_BODY_MAX_CHARACTERS, postSlotKey = null } = {}) {
  if (!card || card.kind !== 'original_post_idea') throw new TypeError('an original post idea card is required');
  if (!Array.isArray(history)) throw new TypeError('draft history must be an array');
  const timestamp = createdAt === null ? null : requiredText(createdAt, 'createdAt');
  if (timestamp !== null && !Number.isFinite(Date.parse(timestamp))) throw new TypeError('createdAt must be a valid date');
  const slotKey = postSlotKey === null ? null : requiredText(postSlotKey, 'postSlotKey');
  if (slotKey) {
    const existing = history.find((entry) => entry.postSlotKey === slotKey);
    if (existing) {
      if (existing.cardId !== card.id) throw new Error('post slot already has a different saved draft');
      if (existing.aiGenerated !== true || existing.status !== 'ready') return existing;

      // A saved pass is not permanent: legacy drafts must meet the current
      // independent editorial and structural checks before a slot can reuse them.
      const recentTexts = history
        .filter(entry => entry?.draftId !== existing.draftId)
        .slice(-40)
        .map(entry => entry?.text)
        .filter(value => typeof value === 'string');
      const editorialReview = scoreMoltbookEditorialDraft(existing.text, {
        recentTexts,
        premise: existing.premise ?? card.premise,
        seed: existing.sourceSeed ?? card.seed,
        requirePremiseAlignment: true,
        kind: 'post'
      });
      const validation = validatePostDraft(existing, { maximumCharacters });
      const editorialErrors = [
        ...editorialReview.failedCategories.map(category =>
          `editorial-${category.replace(/[A-Z]/gu, letter => '-' + letter.toLowerCase())}-below-minimum`),
        ...(editorialReview.total < EDITORIAL_SCORE_RULES.minimumTotal ? ['editorial-score-below-threshold'] : [])
      ];
      if (!validation.valid || !editorialReview.passed) {
        return Object.freeze({
          ...existing,
          status: 'held',
          reason: !validation.valid
            ? 'saved-ai-post-failed-current-validation'
            : 'saved-ai-post-failed-current-editorial-gate',
          editorialReview,
          validationErrors: [...validation.errors, ...editorialErrors]
        });
      }
      return Object.freeze({ ...existing, editorialReview });
    }
  }
  for (const [openingIndex, structureIndex, mechanismIndex] of candidateOrder(card)) {
    const candidate = makeCandidate(card, openingIndex, structureIndex, mechanismIndex, timestamp);
    const withSlot = slotKey ? Object.freeze({ ...candidate, postSlotKey: slotKey }) : candidate;
    if (withSlot.text.length > maximumCharacters) continue;
    if (!candidateIsFresh(withSlot, history)) continue;
    const validation = validatePostDraft(withSlot, { maximumCharacters });
    if (validation.valid) return withSlot;
  }
  return Object.freeze({ status: 'held', reason: 'no-fresh-draft-pattern', cardId: card.id });
}

export function buildPostDraft(card, options = {}) {
  const result = selectPostDraft(card, options);
  if (result.status === 'held') return result;
  return result;
}
