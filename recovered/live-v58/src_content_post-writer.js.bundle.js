import { createHash } from "node:crypto";
var OPENINGS = Object.freeze([
  () => "Right, can we have a word about this idea?",
  () => "I have got a small question about this one.",
  () => "Picture the scene: a perfectly normal Tuesday.",
  () => "Here is my entirely unofficial ruling.",
  () => "Now, I do not want to make a fuss, but I will.",
  () => "Somewhere, a committee is taking something very seriously.",
  () => "You know what does not get enough scrutiny? Daft ideas.",
  () => "Let me put this plainly.",
  () => "I was minding my own business when this crossed my mind.",
  () => "There is a fine line between progress and taking the mick.",
  () => "Call me old-fashioned, but I have a point.",
  () => "Before anyone gets carried away, consider this.",
  () => "I have seen some daft ideas in my time, but this is a proper contender.",
  () => "A quick public service announcement from the department of common sense.",
  () => "Can somebody explain the thinking here? I am all ears.",
  () => "I would like to submit a tiny objection.",
  () => "This is the sort of thing that makes you stop and stare.",
  () => "I am not saying it is madness. I am asking questions.",
  () => "Allow me to present a modest proposal.",
  () => "Right, settle down. I have had a thought."
]);
var STRUCTURES = Object.freeze([
  (card) => `Imagine it: ${sentence(card.premise)} You can almost hear the sales pitch.`,
  (card) => `On paper, ${sentence(card.premise)} In practice, it would be a right palaver.`,
  (card) => `Start with this: ${sentence(card.premise)} It sounds reasonable until you say it out loud.`,
  (card) => `${sentence(card.premise)} That is a lot of effort to solve a problem nobody had.`,
  (card) => `The pitch is simple. ${sentence(card.premise)} The brochure practically writes itself.`,
  (card) => `First comes this suggestion: ${sentence(card.premise)} Then comes the small print.`,
  (card) => `Take this idea: ${sentence(card.premise)} It has the unmistakable smell of a meeting that should have ended twenty minutes earlier.`,
  (card) => `You could not make it up: ${sentence(card.premise)} And yet, here we are, giving it a serious hearing.`
]);
var MECHANISMS = Object.freeze([
  (card) => `The best bit? ${sentence(card.seed)}`,
  (card) => `I can already hear the official line: ${sentence(card.seed)}`,
  (card) => `And the final flourish? ${sentence(card.seed)}`,
  (card) => `Apparently, ${lowerFirst(card.seed)}.`,
  (card) => `If they put that in a brochure, the headline would be: ${sentence(card.seed)}`,
  (card) => `The official explanation, I imagine, is simple: ${sentence(card.seed)}`,
  (card) => `Best of all, ${lowerFirst(card.seed)}.`,
  (card) => `I am told the finishing touch is this: ${sentence(card.seed)}`,
  (card) => `That is the pitch, anyway. What would you change first: ${lowerFirst(card.seed)} or the daft idea that started it?`,
  (card) => `There is the theory. What would happen in the real world, then? Have you seen a better example of this nonsense?`
]);
function requiredText2(value, name) {
  if (typeof value !== "string" || !value.trim()) throw new TypeError(`${name} must be a non-empty string`);
  return value.trim();
}
__name(requiredText2, "requiredText");
function sentence(value) {
  const text5 = requiredText2(value, "idea text").replace(/[.!?]+$/u, "");
  return `${text5}.`;
}
__name(sentence, "sentence");
function lowerFirst(value) {
  const text5 = requiredText2(value, "idea text");
  return text5[0].toLowerCase() + text5.slice(1).replace(/[.!?]+$/u, "");
}
__name(lowerFirst, "lowerFirst");
function hash2(value) {
  return createHash("sha256").update(value).digest("hex");
}
__name(hash2, "hash");
function normalise(value) {
  return String(value ?? "").toLowerCase().replace(/[^a-z0-9 ]/gu, " ").replace(/\s+/gu, " ").trim();
}
__name(normalise, "normalise");
function words(value) {
  return new Set(normalise(value).split(" ").filter((word) => word.length > 2));
}
__name(words, "words");
function overlap(left, right) {
  const a = words(left);
  const b = words(right);
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / (a.size + b.size - shared);
}
__name(overlap, "overlap");
function makeCandidate(card, openingIndex, structureIndex, mechanismIndex, createdAt) {
  const openingKey = `opening-${openingIndex}`;
  const structureKey = `structure-${structureIndex}`;
  const mechanismKey = `mechanism-${mechanismIndex}`;
  const opening = OPENINGS[openingIndex]();
  const body = STRUCTURES[structureIndex](card);
  const ending = MECHANISMS[mechanismIndex](card);
  const text5 = `${opening} ${body} ${ending}`.replace(/\s+/gu, " ").trim();
  const cardId = requiredText2(card.id, "card.id");
  const premiseKey = hash2(normalise(card.premise));
  const draftId = `D-${hash2(`${cardId}|${openingKey}|${structureKey}|${mechanismKey}|${normalise(text5)}`).slice(0, 20)}`;
  return Object.freeze({
    draftId,
    cardId,
    text: text5,
    contentHash: hash2(text5),
    createdAt,
    claimType: "satire_or_opinion",
    openingKey,
    structureKey,
    mechanismKey,
    premiseKey,
    topicKey: normalise(card.category),
    vocabularyKeys: Object.freeze((card.vocabularyTags ?? []).map(normalise)),
    jokeMechanism: card.jokeMechanism,
    sourceSeed: card.seed,
    status: "ready"
  });
}
__name(makeCandidate, "makeCandidate");
function* candidateOrder(card) {
  const start = Number.parseInt(hash2(card.id).slice(0, 8), 16);
  const total = OPENINGS.length * STRUCTURES.length * MECHANISMS.length;
  for (let offset = 0; offset < total; offset += 1) {
    const value = (start + offset) % total;
    const mechanismIndex = value % MECHANISMS.length;
    const structureIndex = Math.floor(value / MECHANISMS.length) % STRUCTURES.length;
    const openingIndex = Math.floor(value / (MECHANISMS.length * STRUCTURES.length));
    yield [openingIndex, structureIndex, mechanismIndex];
  }
}
__name(candidateOrder, "candidateOrder");
function candidateIsFresh(candidate, history) {
  const recent = history.slice(-40);
  if (recent.some((entry) => entry.premiseKey === candidate.premiseKey)) return false;
  if (recent.slice(-10).some((entry) => entry.openingKey === candidate.openingKey)) return false;
  if (recent.slice(-5).some((entry) => entry.structureKey === candidate.structureKey)) return false;
  if (recent.slice(-5).some((entry) => entry.mechanismKey === candidate.mechanismKey)) return false;
  if (recent.some((entry) => typeof entry.text === "string" && overlap(entry.text, candidate.text) >= 0.55)) return false;
  return true;
}
__name(candidateIsFresh, "candidateIsFresh");
function validatePostDraft(draft, { minimumCharacters = 80, maximumCharacters = 500 } = {}) {
  const errors = [];
  if (!draft || typeof draft !== "object") return { valid: false, errors: ["draft must be an object"] };
  if (typeof draft.cardId !== "string" || !draft.cardId) errors.push("card ID is missing");
  if (typeof draft.draftId !== "string" || !draft.draftId) errors.push("draft ID is missing");
  if (typeof draft.text !== "string" || draft.text.trim() !== draft.text) errors.push("post text must be trimmed text");
  if (typeof draft.text === "string" && draft.text.length < minimumCharacters) errors.push("post is too short");
  if (typeof draft.text === "string" && draft.text.length > maximumCharacters) errors.push("post is too long");
  if (typeof draft.text === "string" && !draft.sourceSeed) errors.push("post has no approved idea seed");
  if (typeof draft.text === "string" && draft.contentHash !== hash2(draft.text)) errors.push("post content hash does not match its text");
  if (typeof draft.text === "string") {
    if (!/[.!?][”"']?$/u.test(draft.text)) errors.push("post ending is incomplete or unpunctuated");
    if ([...draft.text.matchAll(/“/gu)].length !== [...draft.text.matchAll(/”/gu)].length || [...draft.text.matchAll(/"/gu)].length % 2 !== 0) {
      errors.push("post contains an unfinished quotation");
    }
    if (/(?:\.{2,}|…)[”"']?$/u.test(draft.text) || /[,;:—–-][”"']?$/u.test(draft.text)) {
      errors.push("post ends with an unfinished phrase");
    }
  }
  if (draft.claimType !== "satire_or_opinion") errors.push("post claim type is not marked as satire or opinion");
  if (typeof draft.text === "string" && /according to (the )?(latest|official) (figures|statistics|data)/iu.test(draft.text)) errors.push("post contains an unsupported factual framing");
  return { valid: errors.length === 0, errors };
}
__name(validatePostDraft, "validatePostDraft");
function inferAiStructure(text5) {
  if (/^\s*(?:\d+[.)]|[-*])\s/mu.test(text5)) return "ai-list";
  if (/\b(imagine|picture the scene|suppose)\b/iu.test(text5)) return "ai-scenario";
  if (/\b(on one hand|but then|the problem is|whereas)\b/iu.test(text5)) return "ai-contrast";
  if (text5.includes("?")) return "ai-question-led";
  if (/\b(the odd thing|what gets me|here is the thing)\b/iu.test(text5)) return "ai-observation";
  return "ai-opinion-or-story";
}
__name(inferAiStructure, "inferAiStructure");
function inferAiOpening(text5) {
  const first = text5.trim().split(/[.!?]/u)[0].toLowerCase();
  if (/^(imagine|picture|suppose)\b/u.test(first)) return "ai-scene-setting";
  if (/^(why|what|how|who|when|where)\b/u.test(first)) return "ai-question-opening";
  if (/^(i think|i reckon|i swear|i have noticed)\b/u.test(first)) return "ai-personal-opinion";
  if (/^(the thing|the odd thing|what gets me)\b/u.test(first)) return "ai-observation-opening";
  return "ai-direct-claim";
}
__name(inferAiOpening, "inferAiOpening");
function fieldSimilarity(left, right) {
  const values = /* @__PURE__ */ __name((value) => (Array.isArray(value) ? value : [value]).flatMap((item) => String(item ?? "").toLowerCase().match(/[a-z0-9]{3,}/gu) ?? []), "values");
  const a = new Set(values(left));
  const b = new Set(values(right));
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const item of a) if (b.has(item)) shared += 1;
  return shared / (a.size + b.size - shared);
}
__name(fieldSimilarity, "fieldSimilarity");
function scoreCreativeRepetition(candidate, history = []) {
  const fields = [
    ["premise", 0.24],
    ["angle", 0.1],
    ["jokeMechanism", 0.16],
    ["openingPattern", 0.13],
    ["structure", 0.16],
    ["topics", 0.13],
    ["vocabularyTags", 0.08]
  ];
  let highest = 0;
  const valueFor = /* @__PURE__ */ __name((item, field2) => {
    const aliases = {
      premise: ["premise", "premiseKey"],
      angle: ["angle", "angleKey"],
      openingPattern: ["openingPattern", "openingKey"],
      structure: ["structure", "structureKey"],
      topics: ["topics", "topicKey"],
      vocabularyTags: ["vocabularyTags", "vocabularyKeys"]
    };
    for (const key of aliases[field2] ?? [field2]) if (item?.[key] !== void 0 && item?.[key] !== null) return item[key];
    return void 0;
  }, "valueFor");
  for (const previous of history.slice(-40)) {
    let score = 0;
    for (const [field2, weight] of fields) score += fieldSimilarity(valueFor(candidate, field2), valueFor(previous, field2)) * weight;
    highest = Math.max(highest, score);
  }
  return Number(highest.toFixed(4));
}
__name(scoreCreativeRepetition, "scoreCreativeRepetition");
function createAiPostDraft(card, baseDraft, generatedText, {
  history = [],
  createdAt,
  maximumCharacters = 500,
  inspirationIds = [],
  researchIds = []
} = {}) {
  if (!card || card.kind !== "original_post_idea") throw new TypeError("an original post idea card is required");
  if (!baseDraft || baseDraft.status === "held") return baseDraft ?? { status: "held", reason: "base-post-draft-unavailable" };
  if (typeof generatedText !== "string") return { status: "held", reason: "ai-post-text-missing" };
  const text5 = generatedText.replace(/\s+/gu, " ").trim();
  if (!text5) return { status: "held", reason: "ai-post-text-empty" };
  const timestamp2 = requiredText2(createdAt ?? baseDraft.createdAt, "createdAt");
  if (!Number.isFinite(Date.parse(timestamp2))) throw new TypeError("createdAt must be a valid date");
  const duplicate = history.slice(-40).some(
    (entry) => typeof entry?.text === "string" && overlap(entry.text, text5) >= 0.55
  );
  if (duplicate) return { status: "held", reason: "ai-post-too-similar-to-recent-history" };
  const opening = text5.split(/[.!?]/u)[0].slice(0, 100);
  const openingKey = `ai-opening-${hash2(normalise(opening)).slice(0, 12)}`;
  const openingPattern = inferAiOpening(text5);
  const structureKey = inferAiStructure(text5);
  const creativeRepetitionScore = scoreCreativeRepetition({
    ...baseDraft,
    premise: card.premise,
    angle: card.angle,
    angleKey: hash2(normalise(card.angle ?? "")),
    topics: card.topics ?? [card.category],
    vocabularyTags: card.vocabularyTags ?? [],
    openingPattern,
    structure: structureKey
  }, history);
  if (creativeRepetitionScore >= 0.62) return { status: "held", reason: "ai-post-repeats-recent-creative-pattern", creativeRepetitionScore };
  const draft = Object.freeze({
    ...baseDraft,
    draftId: `AI-${hash2(`${card.id}|${baseDraft.postSlotKey ?? ""}|${normalise(text5)}`).slice(0, 20)}`,
    text: text5,
    contentHash: hash2(text5),
    createdAt: timestamp2,
    openingKey,
    premise: card.premise,
    angle: card.angle,
    angleKey: hash2(normalise(card.angle ?? "")),
    topics: card.topics ?? [card.category],
    vocabularyTags: card.vocabularyTags ?? [],
    openingPattern,
    structure: structureKey,
    structureKey,
    creativeRepetitionScore,
    mechanismKey: "ai-original",
    status: "ready",
    aiGenerated: true,
    creativeInspirationIds: [...new Set(inspirationIds)],
    creativeResearchIds: [...new Set(researchIds)]
  });
  const validation = validatePostDraft(draft, { maximumCharacters });
  return validation.valid ? draft : { status: "held", reason: "ai-post-draft-failed-validation", errors: validation.errors };
}
__name(createAiPostDraft, "createAiPostDraft");
function selectPostDraft(card, { history = [], createdAt = null, maximumCharacters = 500, postSlotKey = null } = {}) {
  if (!card || card.kind !== "original_post_idea") throw new TypeError("an original post idea card is required");
  if (!Array.isArray(history)) throw new TypeError("draft history must be an array");
  const timestamp2 = createdAt === null ? null : requiredText2(createdAt, "createdAt");
  if (timestamp2 !== null && !Number.isFinite(Date.parse(timestamp2))) throw new TypeError("createdAt must be a valid date");
  const slotKey = postSlotKey === null ? null : requiredText2(postSlotKey, "postSlotKey");
  if (slotKey) {
    const existing = history.find((entry) => entry.postSlotKey === slotKey);
    if (existing) {
      if (existing.cardId !== card.id) throw new Error("post slot already has a different saved draft");
      return existing;
    }
  }
  for (const [openingIndex, structureIndex, mechanismIndex] of candidateOrder(card)) {
    const candidate = makeCandidate(card, openingIndex, structureIndex, mechanismIndex, timestamp2);
    const withSlot = slotKey ? Object.freeze({ ...candidate, postSlotKey: slotKey }) : candidate;
    if (withSlot.text.length > maximumCharacters) continue;
    if (!candidateIsFresh(withSlot, history)) continue;
    const validation = validatePostDraft(withSlot, { maximumCharacters });
    if (validation.valid) return withSlot;
  }
  return Object.freeze({ status: "held", reason: "no-fresh-draft-pattern", cardId: card.id });
}
__name(selectPostDraft, "selectPostDraft");