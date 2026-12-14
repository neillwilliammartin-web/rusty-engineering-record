const CATEGORY_COMMUNITIES = Object.freeze({
  transport: 'travel',
  holidays: 'travel',
  technology: 'technology',
  internet: 'technology',
  workplace: 'productivity',
  money: 'finance',
});

/**
 * Select a known topical Moltbook community for a fresh scheduled post.
 * Unknown categories deliberately retain the configured safe default.
 */
export function selectPostCommunity(card, defaultSubmolt = 'general') {
  const fallback = typeof defaultSubmolt === 'string' && /^[a-z0-9-]{1,80}$/u.test(defaultSubmolt)
    ? defaultSubmolt
    : 'general';
  const category = typeof card?.category === 'string'
    ? card.category.trim().toLocaleLowerCase('en-GB')
    : '';
  return CATEGORY_COMMUNITIES[category] ?? fallback;
}
