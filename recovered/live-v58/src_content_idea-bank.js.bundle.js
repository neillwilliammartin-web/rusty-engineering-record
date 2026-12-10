function normaliseCreativeText(value = "") {
  return String(value).toLowerCase().replace(/&/g, " and ").replace(/\b(town hall|local officials|council meeting|council)\b/g, "council").replace(/\b(vip|luxury|premium|membership|subscription)\b/g, "premium").replace(/\b(road craters?|road holes?|craters?|potholes?)\b/g, "pothole").replace(/\b(official announcement|press release|public notice)\b/g, "announcement").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}
__name(normaliseCreativeText, "normaliseCreativeText");
function wordSet(value) {
  const ignored = /* @__PURE__ */ new Set(["the", "and", "for", "with", "that", "this", "from", "into", "about", "like", "when", "your", "their", "they", "have", "just", "then", "than", "after", "before", "over", "under", "into", "local"]);
  return new Set(normaliseCreativeText(value).split(" ").filter((word) => word.length > 2 && !ignored.has(word)));
}
__name(wordSet, "wordSet");
function setSimilarity(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const value of a) if (b.has(value)) shared += 1;
  return shared / (a.size + b.size - shared);
}
__name(setSimilarity, "setSimilarity");
function fingerprintOf(record) {
  return record?.creativeFingerprint || record || {};
}
__name(fingerprintOf, "fingerprintOf");
var preparedCache = /* @__PURE__ */ new WeakMap();
function prepareFingerprint(record) {
  const source = fingerprintOf(record);
  if (source && typeof source === "object" && preparedCache.has(source)) return preparedCache.get(source);
  const prepared = {
    premise: wordSet(source.premise),
    angle: wordSet(source.angle),
    jokeMechanism: wordSet(source.jokeMechanism),
    openingPattern: wordSet(source.openingPattern),
    structure: wordSet(source.structure),
    topics: new Set((source.topics ?? []).map(normaliseCreativeText).filter(Boolean)),
    vocabularyTags: new Set((source.vocabularyTags ?? []).map(normaliseCreativeText).filter(Boolean))
  };
  if (source && typeof source === "object") preparedCache.set(source, prepared);
  return prepared;
}
__name(prepareFingerprint, "prepareFingerprint");
function scorePrepared(candidate, history) {
  let highest = 0;
  for (const previous of history) {
    const score = setSimilarity(candidate.premise, previous.premise) * 0.26 + setSimilarity(candidate.angle, previous.angle) * 0.08 + setSimilarity(candidate.jokeMechanism, previous.jokeMechanism) * 0.17 + setSimilarity(candidate.openingPattern, previous.openingPattern) * 0.12 + setSimilarity(candidate.structure, previous.structure) * 0.17 + setSimilarity(candidate.topics, previous.topics) * 0.14 + setSimilarity(candidate.vocabularyTags, previous.vocabularyTags) * 0.06;
    highest = Math.max(highest, score);
  }
  return Number(highest.toFixed(4));
}
__name(scorePrepared, "scorePrepared");
function selectFreshIdea(cards, history = [], { maximumSimilarity = 0.64, excludedCardIds = [], theme = null, similarityHistoryLimit = 100 } = {}) {
  const excluded = /* @__PURE__ */ new Set([...excludedCardIds, ...history.map((item) => item.cardId).filter(Boolean)]);
  if (!Number.isInteger(similarityHistoryLimit) || similarityHistoryLimit < 1) throw new TypeError("similarityHistoryLimit must be a positive integer");
  const preparedHistory = history.slice(0, similarityHistoryLimit).map(prepareFingerprint);
  const ranked = cards.filter((card2) => !excluded.has(card2.id)).filter((card2) => !theme || card2.postThemes?.includes(theme)).map((card2, index) => ({ card: card2, index, repetitionScore: scorePrepared(prepareFingerprint(card2), preparedHistory) })).filter((item) => item.repetitionScore < maximumSimilarity).sort((a, b) => a.repetitionScore - b.repetitionScore || a.index - b.index);
  if (!ranked.length) return null;
  const { card, repetitionScore } = ranked[0];
  return { card, repetitionScore };
}
__name(selectFreshIdea, "selectFreshIdea");