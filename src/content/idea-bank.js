const REQUIRED_FIELDS = ['id', 'kind', 'premise', 'angle', 'jokeMechanism', 'openingPattern', 'structure', 'category', 'topics', 'vocabularyTags', 'postThemes', 'seed'];

const NORMALISED_CREATIVE_TEXT_CACHE = new Map();
const MAX_NORMALISED_CREATIVE_TEXT_CACHE_ENTRIES = 1024;
const MAX_CACHEABLE_CREATIVE_TEXT_LENGTH = 512;

export function normaliseCreativeText(value = '') {
  const source = String(value);
  // Keep the shared cache bounded in both entry count and input size. Long or
  // unusual text follows the exact uncached path and is never retained.
  if (source.length > MAX_CACHEABLE_CREATIVE_TEXT_LENGTH) {
    return normaliseCreativeTextUncached(source);
  }
  const cached = NORMALISED_CREATIVE_TEXT_CACHE.get(source);
  if (cached !== undefined) return cached;
  const normalised = normaliseCreativeTextUncached(source);
  if (NORMALISED_CREATIVE_TEXT_CACHE.size >= MAX_NORMALISED_CREATIVE_TEXT_CACHE_ENTRIES) {
    NORMALISED_CREATIVE_TEXT_CACHE.delete(NORMALISED_CREATIVE_TEXT_CACHE.keys().next().value);
  }
  NORMALISED_CREATIVE_TEXT_CACHE.set(source, normalised);
  return normalised;
}

function normaliseCreativeTextUncached(source) {
  return source
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(town hall|local officials|council meeting|council)\b/g, 'council')
    .replace(/\b(vip|luxury|premium|membership|subscription)\b/g, 'premium')
    .replace(/\b(road craters?|road holes?|craters?|potholes?)\b/g, 'pothole')
    .replace(/\b(official announcement|press release|public notice)\b/g, 'announcement')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wordSet(value) {
  const ignored = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'into', 'about', 'like', 'when', 'your', 'their', 'they', 'have', 'just', 'then', 'than', 'after', 'before', 'over', 'under', 'into', 'local']);
  return new Set(normaliseCreativeText(value).split(' ').filter((word) => word.length > 2 && !ignored.has(word)));
}

function setSimilarity(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const value of a) if (b.has(value)) shared += 1;
  return shared / (a.size + b.size - shared);
}

function textSimilarity(left, right) {
  return setSimilarity(wordSet(left), wordSet(right));
}

function fingerprintOf(record) {
  return record?.creativeFingerprint || record || {};
}

function materialSignature(record) {
  const source = fingerprintOf(record);
  return ['premise', 'angle', 'jokeMechanism', 'openingPattern', 'structure']
    .map(field => normaliseCreativeText(source[field]))
    .join('|');
}

const preparedCache = new WeakMap();
function prepareFingerprint(record) {
  const source = fingerprintOf(record);
  if (source && typeof source === 'object' && preparedCache.has(source)) return preparedCache.get(source);
  const prepared = {
    premise: wordSet(source.premise),
    angle: wordSet(source.angle),
    jokeMechanism: wordSet(source.jokeMechanism),
    openingPattern: wordSet(source.openingPattern),
    structure: wordSet(source.structure),
    topics: new Set((source.topics ?? []).map(normaliseCreativeText).filter(Boolean)),
    vocabularyTags: new Set((source.vocabularyTags ?? []).map(normaliseCreativeText).filter(Boolean)),
  };
  if (source && typeof source === 'object') preparedCache.set(source, prepared);
  return prepared;
}

function scorePrepared(candidate, history, rejectAt = Infinity) {
  let highest = 0;
  for (const previous of history) {
    let score = setSimilarity(candidate.premise, previous.premise) * 0.26;
    // Once the running weighted score reaches the rejection threshold, this
    // candidate cannot be selected. Avoid the remaining set comparisons for
    // obviously repeated ideas; accepted candidates still receive the full,
    // exact score used for ranking.
    if (score >= rejectAt) return Number(score.toFixed(4));
    score += setSimilarity(candidate.angle, previous.angle) * 0.08;
    if (score >= rejectAt) return Number(score.toFixed(4));
    score += setSimilarity(candidate.jokeMechanism, previous.jokeMechanism) * 0.17;
    if (score >= rejectAt) return Number(score.toFixed(4));
    score += setSimilarity(candidate.openingPattern, previous.openingPattern) * 0.12;
    if (score >= rejectAt) return Number(score.toFixed(4));
    score += setSimilarity(candidate.structure, previous.structure) * 0.17;
    if (score >= rejectAt) return Number(score.toFixed(4));
    score += setSimilarity(candidate.topics, previous.topics) * 0.14;
    if (score >= rejectAt) return Number(score.toFixed(4));
    score += setSimilarity(candidate.vocabularyTags, previous.vocabularyTags) * 0.06;
    highest = Math.max(highest, score);
  }
  return Number(highest.toFixed(4));
}

export function scoreRepetition(candidate, history = []) {
  return scorePrepared(prepareFingerprint(candidate), history.map(prepareFingerprint));
}

export function validateIdeaBank(cards, { minimumCards = 300 } = {}) {
  const errors = [];
  if (!Array.isArray(cards)) return { valid: false, errors: ['Idea bank must be a list'] };
  if (cards.length < minimumCards) errors.push(`Idea bank needs at least ${minimumCards} cards; found ${cards.length}`);
  const ids = new Set();
  const premises = new Map();
  const previousPremises = [];
  for (const [index, card] of cards.entries()) {
    for (const field of REQUIRED_FIELDS) {
      if (card?.[field] === undefined || card?.[field] === null || card[field] === '') errors.push(`Card ${index + 1} is missing ${field}`);
    }
    if (card?.kind !== 'original_post_idea') errors.push(`Card ${card?.id || index + 1} is not an original post idea`);
    if (card?.id && ids.has(card.id)) errors.push(`Duplicate card id: ${card.id}`);
    if (card?.id) ids.add(card.id);
    if (card?.premise) {
      const key = normaliseCreativeText(card.premise);
      if (premises.has(key)) errors.push(`Duplicate premise on ${premises.get(key)} and ${card.id || index + 1}`);
      else {
        const similar = previousPremises.find((item) => textSimilarity(card.premise, item.premise) >= 0.35);
        if (similar) errors.push(`Similar premise on ${similar.id} and ${card.id || index + 1}`);
        premises.set(key, card.id || index + 1);
        previousPremises.push({ id: card.id || index + 1, premise: card.premise });
      }
    }
    if (card?.topics && (!Array.isArray(card.topics) || card.topics.length === 0)) errors.push(`Card ${card.id || index + 1} needs topic tags`);
    if (card?.vocabularyTags && (!Array.isArray(card.vocabularyTags) || card.vocabularyTags.length === 0)) errors.push(`Card ${card.id || index + 1} needs vocabulary tags`);
    if (card?.postThemes && (!Array.isArray(card.postThemes) || card.postThemes.length === 0)) errors.push(`Card ${card.id || index + 1} needs post themes`);
  }
  return { valid: errors.length === 0, errors };
}

export function selectFreshIdea(cards, history = [], { maximumSimilarity = 0.64, excludedCardIds = [], theme = null, similarityHistoryLimit = 5000, categoryHistoryLimit = 20, categoryCooldown = 5 } = {}) {
  const excluded = new Set([...excludedCardIds, ...history.map((item) => item.cardId).filter(Boolean)]);
  if (!Number.isInteger(similarityHistoryLimit) || similarityHistoryLimit < 1) throw new TypeError('similarityHistoryLimit must be a positive integer');
  if (!Number.isInteger(categoryHistoryLimit) || categoryHistoryLimit < 1) throw new TypeError('categoryHistoryLimit must be a positive integer');
  if (!Number.isInteger(categoryCooldown) || categoryCooldown < 1) throw new TypeError('categoryCooldown must be a positive integer');
  const preparedHistory = history.slice(0, similarityHistoryLimit).map(prepareFingerprint);
  // Exact premises and complete creative constructions stay blocked across
  // the full retained history, even after leaving the recent similarity window.
  const historicalPremises = new Set(history
    .map(item => normaliseCreativeText(fingerprintOf(item).premise))
    .filter(Boolean));
  const historicalMaterial = new Set(history.map(materialSignature).filter(Boolean));
  const cooledCategories = new Set(history.slice(0, categoryCooldown)
    .map((item) => item?.creativeFingerprint?.category ?? item?.category)
    .filter((category) => typeof category === 'string' && category.trim()));
  const recentCategories = history.slice(0, categoryHistoryLimit)
    .map((item) => item?.creativeFingerprint?.category ?? item?.category)
    .filter((category) => typeof category === 'string' && category.trim());
  const categoryUseCounts = new Map();
  for (const category of recentCategories) categoryUseCounts.set(category, (categoryUseCounts.get(category) ?? 0) + 1);
  const ranked = cards
    .filter((card) => !excluded.has(card.id))
    .filter((card) => !historicalPremises.has(normaliseCreativeText(card.premise)))
    .filter((card) => !historicalMaterial.has(materialSignature(card)))
    .filter((card) => !theme || card.postThemes?.includes(theme))
    .map((card, index) => ({
      card, index,
      categoryUseCount: categoryUseCounts.get(card.category) ?? 0,
      categoryCooldownPenalty: cooledCategories.has(card.category) ? 1 : 0,
      repetitionScore: scorePrepared(prepareFingerprint(card), preparedHistory, maximumSimilarity)
    }))
    .filter((item) => item.repetitionScore < maximumSimilarity)
    .sort((a, b) => a.categoryCooldownPenalty - b.categoryCooldownPenalty ||
      a.categoryUseCount - b.categoryUseCount || a.repetitionScore - b.repetitionScore || a.index - b.index);
  if (!ranked.length) return null;
  const { card, repetitionScore, categoryUseCount } = ranked[0];
  return { card, repetitionScore, categoryUseCount };
}

export function createLearningLedger() {
  return { version: 1, entries: [] };
}

export function recordPostOutcome(ledger, card, outcome) {
  if (!ledger || !Array.isArray(ledger.entries)) throw new TypeError('A valid learning ledger is required');
  if (!card?.id) throw new TypeError('A saved idea card is required');
  if (ledger.entries.some((entry) => entry.cardId === card.id)) throw new Error('This idea card has already been used');
  if (outcome?.outcome !== 'published_and_verified') throw new Error('Only a publicly verified post can be recorded as published');
  if (!outcome.postId || !outcome.observedAt || Number.isNaN(Date.parse(outcome.observedAt))) throw new TypeError('A verified post id and observation time are required');
  if (ledger.entries.some((entry) => entry.postId === outcome.postId)) throw new Error('This public post has already been recorded');
  const metrics = ['impressions', 'likes', 'comments', 'replies'];
  const performance = {};
  for (const metric of metrics) {
    if (outcome[metric] === undefined || outcome[metric] === null) continue;
    if (!Number.isFinite(outcome[metric]) || outcome[metric] < 0) throw new RangeError('Performance counts must be non-negative numbers');
    performance[metric] = outcome[metric];
  }
  const entry = {
    cardId: card.id,
    postId: outcome.postId,
    observedAt: outcome.observedAt,
    outcome: 'published_and_verified',
    creativeFingerprint: Object.fromEntries(['premise', 'angle', 'jokeMechanism', 'openingPattern', 'structure', 'category', 'topics', 'vocabularyTags'].map((field) => [field, structuredClone(card[field])])),
    performance,
  };
  return { ...ledger, entries: [...ledger.entries, entry] };
}
