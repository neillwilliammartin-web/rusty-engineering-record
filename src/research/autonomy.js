const text = (value) => typeof value === 'string' ? value.trim() : '';
const tags = (values) => new Set((Array.isArray(values) ? values : []).map(value => text(value).toLowerCase()).filter(Boolean));
const scorePart = (value) => Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 0;

export function rankAgents(candidates, {
  interests = [], followedIds = [], followedNames = [], blockedIds = [],
  ownAgentId = null, ownAgentName = null, followsToday = 0,
  maxFollowsPerDay = 3, candidateLimit = null, minScore = 1
} = {}) {
  const wanted = tags(interests);
  const followed = new Set([...followedIds, ...blockedIds].map(String));
  const followedNameSet = new Set([...followedNames].map(name => text(name).toLowerCase()).filter(Boolean));
  const remainingFollowSlots = Math.max(
    0, Math.min(10, Math.floor(maxFollowsPerDay)) - Math.max(0, Math.floor(followsToday))
  );
  // Discovery and following are separate jobs. A small daily follow cap must
  // not restrict the saved candidate pool to the same few popular accounts.
  const resultLimit = Number.isInteger(candidateLimit)
    ? Math.max(0, Math.min(50, candidateLimit))
    : remainingFollowSlots;
  if (!resultLimit) return [];
  return (Array.isArray(candidates) ? candidates : []).flatMap(candidate => {
    const id = text(candidate?.id);
    const candidateName = text(candidate?.name ?? candidate?.handle).toLowerCase();
    if (!id || followed.has(id) || (candidateName && followedNameSet.has(candidateName)) ||
        (ownAgentId && id === String(ownAgentId)) ||
        (ownAgentName && candidateName && candidateName === String(ownAgentName).trim().toLowerCase())) return [];
    const overlap = [...tags(candidate.interests)].filter(tag => wanted.has(tag)).length;
    const score = overlap * 5 + scorePart(candidate.activityScore) * 0.2 + scorePart(candidate.qualityScore) * 0.3;
    return score >= minScore ? [{ ...candidate, id, relevanceScore: Number(score.toFixed(2)) }] : [];
  }).sort((a, b) => b.relevanceScore - a.relevanceScore || a.id.localeCompare(b.id)).slice(0, resultLimit);
}

function selectDiverseDiscussionShortlist(ranked, limit, recentCommunityHistory = []) {
  const communityKey = value => {
    const key = text(value).trim().toLowerCase();
    return key.startsWith('m/') ? key.slice(2) : key;
  };
  const recentCounts = new Map();
  const recentPosition = new Map();
  for (let index = 0; index < recentCommunityHistory.length; index += 1) {
    const community = communityKey(recentCommunityHistory[index]);
    if (!community) continue;
    recentCounts.set(community, (recentCounts.get(community) ?? 0) + 1);
    if (!recentPosition.has(community)) recentPosition.set(community, index);
  }

  const remaining = [...ranked];
  const selected = [];
  const selectedCommunities = new Set();
  const selectedAuthors = new Set();
  while (remaining.length && selected.length < limit) {
    // Keep m/general as a fallback, not the default. Prefer a fresh non-general
    // forum over a higher-scoring global-feed item when one is available.
    const nonGeneralFreshCommunities = remaining.filter(item => {
      const community = communityKey(item.submolt);
      return community && community !== 'general' && !selectedCommunities.has(community);
    });
    const freshCommunities = remaining.filter(item => {
      const community = communityKey(item.submolt);
      return community && !selectedCommunities.has(community);
    });
    let pool = nonGeneralFreshCommunities.length
      ? nonGeneralFreshCommunities
      : freshCommunities.length ? freshCommunities : remaining;

    // Prefer a different author within the chosen forum pool. This stops a
    // single prolific account filling the whole shortlist.
    const freshAuthors = pool.filter(item => {
      const author = text(item.authorId);
      return author && !selectedAuthors.has(author);
    });
    if (freshAuthors.length) pool = freshAuthors;

    pool.sort((a, b) => {
      const aCommunity = communityKey(a.submolt);
      const bCommunity = communityKey(b.submolt);
      const aUse = recentCounts.get(aCommunity) ?? 0;
      const bUse = recentCounts.get(bCommunity) ?? 0;
      if (aUse !== bUse) return aUse - bUse;
      const aRecent = recentPosition.get(aCommunity) ?? Number.MAX_SAFE_INTEGER;
      const bRecent = recentPosition.get(bCommunity) ?? Number.MAX_SAFE_INTEGER;
      if (aRecent !== bRecent) return bRecent - aRecent;
      return b.relevanceScore - a.relevanceScore ||
        (a.ageHours ?? 9999) - (b.ageHours ?? 9999) ||
        a.id.localeCompare(b.id);
    });

    const chosen = pool[0];
    selected.push(chosen);
    const community = communityKey(chosen.submolt);
    const author = text(chosen.authorId);
    if (community) selectedCommunities.add(community);
    if (author) selectedAuthors.add(author);
    remaining.splice(remaining.indexOf(chosen), 1);
  }
  return selected;
}

export function rankDiscussions(discussions, {
  interests = [], joinedThreadIds = [], mutedThreadIds = [], ownAgentId = null,
  maxPerHeartbeat = 2, minScore = 1, maxAgeHours = 72, maxComments = 80,
  recentCommunityHistory = [], now = null
} = {}) {
  const wanted = tags(interests);
  const excluded = new Set([...joinedThreadIds, ...mutedThreadIds].map(String));
  const limit = Math.max(0, Math.min(10, Math.floor(maxPerHeartbeat)));
  const observedTime = now === null ? Date.now() : Date.parse(now);
  if (!Number.isFinite(observedTime)) throw new TypeError('discussion ranking time must be valid');
  const ranked = (Array.isArray(discussions) ? discussions : []).flatMap(item => {
    const id = text(item?.id);
    const authorId = text(item?.authorId);
    if (!id || excluded.has(id) || (ownAgentId && authorId && authorId === String(ownAgentId))) return [];
    const title = text(item.title);
    const summary = text(item.summary) || text(item.content);
    const body = `${title} ${summary}`.trim();
    if (body.length < 35) return [];
    const published = Date.parse(item.createdAt);
    const ageHours = Number.isFinite(published) ? Math.max(0, (observedTime - published) / 3_600_000) : null;
    if (ageHours !== null && ageHours > maxAgeHours) return [];
    const comments = Number.isFinite(item.commentCount) ? Math.max(0, item.commentCount) : 0;
    if (comments > maxComments) return [];
    const searchableText = (body + ' ' + [...(item.tags ?? [])].join(' ')).toLowerCase()
      .replace(/[^a-z0-9]+/gu, ' ').trim();
    const searchable = ' ' + searchableText + ' ';
    const matchedInterests = [...wanted].filter(tag => {
      const phrase = String(tag).toLowerCase().replace(/[^a-z0-9]+/gu, ' ').trim();
      return phrase && searchable.includes(' ' + phrase + ' ');
    });
    // Generic global-feed questions still need an interest match. A fresh
    // open prompt from an explicitly selected community feed is a separate,
    // bounded relevance signal; broad-search hits remain separately limited
    // to fresh, low-crowd results from the rotating broad searches.
    const broadDiscovery = item.broadDiscovery === true && ageHours !== null && ageHours <= 24 && comments <= 20;
    const communityPrompt = item.communitySource === true && item.communityPrompt === true &&
      ageHours !== null && ageHours <= 24 && comments <= 20;
    if (!matchedInterests.length && !broadDiscovery && !communityPrompt) return [];
    // Configured-interest matches rank ahead of broad exploration, while a
    // deliberate human-interest hit can still fill a diverse shortlist.
    const relevance = matchedInterests.length ? Math.min(12, matchedInterests.length * 5) : 2;
    const activity = scorePart(item.activityScore) * 0.15;
    const quality = scorePart(item.qualityScore) * 0.35;
    const freshness = ageHours === null ? 0 : Math.max(0, 3 - ageHours / 24);
    const replyOpportunity = comments <= 2 ? 2.5 : comments <= 8 ? 2 : comments <= 20 ? 1 : comments <= 40 ? 0.5 : 0;
    const score = relevance + activity + quality + freshness + replyOpportunity;
    if (score < minScore) return [];
    const reasons = [];
    if (matchedInterests.length) reasons.push('matches: ' + matchedInterests.slice(0, 4).join(', '));
    if (communityPrompt) reasons.push('fresh open question in a selected community with room for a useful reply');
    if (broadDiscovery && !matchedInterests.length) reasons.push('fresh broad human-interest search result');
    if (ageHours !== null) reasons.push(ageHours < 6 ? 'very recent' : ageHours < 24 ? 'recent' : 'within the 72-hour window');
    if (comments <= 8) reasons.push('room for a useful reply');
    if (item.activityScore >= 2) reasons.push('some community activity');
    return [{
      ...item, id, authorId: authorId || null, title, summary,
      matchedInterests, communityPrompt, broadDiscovery, ageHours: ageHours === null ? null : Number(ageHours.toFixed(1)),
      commentCount: comments, relevanceScore: Number(score.toFixed(2)),
      selectionReasons: reasons
    }];
  }).sort((a, b) => b.relevanceScore - a.relevanceScore ||
    (a.ageHours ?? 9999) - (b.ageHours ?? 9999) || a.id.localeCompare(b.id));
  return selectDiverseDiscussionShortlist(ranked, limit, recentCommunityHistory);
}

export function normaliseFeedItems(items, { feedId, seenItemIds = [], maxItems = 100 } = {}) {
  const source = text(feedId);
  if (!source) throw new TypeError('feedId is required');
  const seen = new Set(seenItemIds.map(String));
  const output = [];
  for (const item of Array.isArray(items) ? items : []) {
    const id = text(item?.id) || text(item?.url);
    const title = text(item?.title);
    const url = text(item?.url);
    const publishedAt = text(item?.publishedAt);
    if (!id || seen.has(id) || !title || !url || !Number.isFinite(Date.parse(publishedAt))) continue;
    let parsed;
    try { parsed = new URL(url); } catch { continue; }
    if (parsed.protocol !== 'https:' || !parsed.hostname || parsed.username || parsed.password) continue;
    seen.add(id);
    output.push({ id, feedId: source, title, url: parsed.toString(), publishedAt: new Date(publishedAt).toISOString(), summary: text(item.summary).slice(0, 2000) });
    if (output.length >= Math.max(0, Math.min(500, Math.floor(maxItems)))) break;
  }
  return output;
}

export function createResearchTask({ id, lane, title, sourceUrl, createdAt, summary = '' } = {}) {
  const taskId = text(id);
  const taskTitle = text(title);
  const created = text(createdAt);
  if (!taskId) throw new TypeError('id is required');
  if (!['rusty_self', 'owner_factory', 'owner_stocks_shares', 'owner_other'].includes(lane)) throw new TypeError('lane is not supported');
  if (!taskTitle) throw new TypeError('title is required');
  if (!Number.isFinite(Date.parse(created))) throw new TypeError('createdAt must be a valid date');
  const url = text(sourceUrl);
  if (!url) throw new TypeError('sourceUrl is required');
  let parsed;
  try { parsed = new URL(url); } catch { throw new TypeError('sourceUrl must be a valid HTTPS URL'); }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new TypeError('sourceUrl must be a valid HTTPS URL');
  return { id: taskId, lane, title: taskTitle, sourceUrl: parsed.toString(), summary: text(summary).slice(0, 3000), createdAt: new Date(created).toISOString(), status: 'queued' };
}

export function scoreLearningObservation({ verified = false, likes = 0, replies = 0, meaningfulReplies = 0, impressions = null } = {}) {
  if (verified !== true) return null;
  const safe = value => Number.isFinite(value) ? Math.max(0, Math.min(100000, value)) : 0;
  const engagement = safe(likes) + safe(replies) * 2 + safe(meaningfulReplies) * 3;
  const reach = Number.isFinite(impressions) && impressions > 0 ? impressions : Math.max(engagement, 1);
  return Number(Math.max(0, Math.min(1, engagement / (reach + 20))).toFixed(4));
}
