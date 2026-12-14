import { scoreRepetition, selectFreshIdea } from './idea-bank.js';

export const POST_THEMES = Object.freeze([
  'participation',
  'provocative-opinion',
  'interesting-discovery',
  'everyday-verdict',
  'mischief-humour',
]);

const FINGERPRINT_FIELDS = [
  'premise', 'angle', 'jokeMechanism', 'openingPattern', 'structure',
  'category', 'topics', 'vocabularyTags', 'postThemes',
];

function requiredText(value, name) {
  if (typeof value !== 'string' || value.trim() === '') throw new TypeError(`${name} must be a non-empty string`);
  return value.trim();
}

function fingerprint(card) {
  return Object.fromEntries(FINGERPRINT_FIELDS.map((field) => [field, structuredClone(card[field])]));
}

export async function reserveIdeaForPost(repository, cards, {
  theme,
  postSlotKey,
  selectedAt,
  maximumSimilarity = 0.64,
  historyLimit = 5000,
  similarityHistoryLimit = historyLimit,
} = {}) {
  if (!repository || typeof repository.listIdeaHistory !== 'function' || typeof repository.saveIdeaUse !== 'function') {
    throw new TypeError('idea history repository methods are required');
  }
  const selectedTheme = requiredText(theme, 'theme');
  if (!POST_THEMES.includes(selectedTheme)) throw new TypeError('theme is not a recognised scheduled post theme');
  const slotKey = requiredText(postSlotKey, 'postSlotKey');
  const timestamp = requiredText(selectedAt, 'selectedAt');
  if (!Number.isFinite(Date.parse(timestamp))) throw new TypeError('selectedAt must be a valid date');

  const history = await repository.listIdeaHistory(historyLimit);
  const existingUse = history.find((entry) => entry.postSlotKey === slotKey);
  if (existingUse) {
    if (existingUse.theme !== selectedTheme) throw new Error('post slot is already reserved for a different theme');
    return {
      card: cards.find((card) => card.id === existingUse.cardId) ?? null,
      ideaUse: existingUse,
      repetitionScore: 0,
      reusedSlot: true,
    };
  }

  const selected = selectFreshIdea(cards, history, { theme: selectedTheme, maximumSimilarity, similarityHistoryLimit });
  if (!selected) return null;

  const ideaUse = await repository.saveIdeaUse({
    id: `idea-use:${slotKey}`,
    cardId: selected.card.id,
    postSlotKey: slotKey,
    theme: selectedTheme,
    selectedAt: new Date(Date.parse(timestamp)).toISOString(),
    creativeFingerprint: fingerprint(selected.card),
    status: 'reserved',
  });
  return { ...selected, ideaUse, reusedSlot: false };
}

export async function recordVerifiedIdeaOutcome(repository, cardId, outcome) {
  if (!repository || typeof repository.recordIdeaPerformance !== 'function') {
    throw new TypeError('idea performance repository method is required');
  }
  const id = requiredText(cardId, 'cardId');
  return repository.recordIdeaPerformance({ ...outcome, cardId: id });
}

export function compareIdeaToHistory(card, history) {
  return scoreRepetition(card, history);
}
