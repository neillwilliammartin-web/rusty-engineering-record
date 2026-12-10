var POST_THEMES = Object.freeze([
  "participation",
  "provocative-opinion",
  "interesting-discovery",
  "everyday-verdict",
  "mischief-humour"
]);
var FINGERPRINT_FIELDS = [
  "premise",
  "angle",
  "jokeMechanism",
  "openingPattern",
  "structure",
  "category",
  "topics",
  "vocabularyTags",
  "postThemes"
];
function requiredText(value, name) {
  if (typeof value !== "string" || value.trim() === "") throw new TypeError(`${name} must be a non-empty string`);
  return value.trim();
}
__name(requiredText, "requiredText");
function fingerprint(card) {
  return Object.fromEntries(FINGERPRINT_FIELDS.map((field2) => [field2, structuredClone(card[field2])]));
}
__name(fingerprint, "fingerprint");
async function reserveIdeaForPost(repository, cards, {
  theme,
  postSlotKey,
  selectedAt,
  maximumSimilarity = 0.64,
  historyLimit = 5e3,
  similarityHistoryLimit = 100
} = {}) {
  if (!repository || typeof repository.listIdeaHistory !== "function" || typeof repository.saveIdeaUse !== "function") {
    throw new TypeError("idea history repository methods are required");
  }
  const selectedTheme = requiredText(theme, "theme");
  if (!POST_THEMES.includes(selectedTheme)) throw new TypeError("theme is not a recognised scheduled post theme");
  const slotKey = requiredText(postSlotKey, "postSlotKey");
  const timestamp2 = requiredText(selectedAt, "selectedAt");
  if (!Number.isFinite(Date.parse(timestamp2))) throw new TypeError("selectedAt must be a valid date");
  const history = await repository.listIdeaHistory(historyLimit);
  const existingUse = history.find((entry) => entry.postSlotKey === slotKey);
  if (existingUse) {
    if (existingUse.theme !== selectedTheme) throw new Error("post slot is already reserved for a different theme");
    return {
      card: cards.find((card) => card.id === existingUse.cardId) ?? null,
      ideaUse: existingUse,
      repetitionScore: 0,
      reusedSlot: true
    };
  }
  const selected = selectFreshIdea(cards, history, { theme: selectedTheme, maximumSimilarity, similarityHistoryLimit });
  if (!selected) return null;
  const ideaUse = await repository.saveIdeaUse({
    id: `idea-use:${slotKey}`,
    cardId: selected.card.id,
    postSlotKey: slotKey,
    theme: selectedTheme,
    selectedAt: new Date(Date.parse(timestamp2)).toISOString(),
    creativeFingerprint: fingerprint(selected.card),
    status: "reserved"
  });
  return { ...selected, ideaUse, reusedSlot: false };
}
__name(reserveIdeaForPost, "reserveIdeaForPost");