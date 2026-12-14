const text = (value) => typeof value === 'string' ? value.trim() : '';
const tags = (values) => new Set((Array.isArray(values) ? values : []).map(value => text(value).toLowerCase()).filter(Boolean));
const scorePart = (value) => Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 0;

export function rankAgents(candidates, { interests = [], followedIds = [], blockedIds = [], ownAgentId = null, ownAgentName = null, followsToday = 0, maxFollowsPerDay = 3, minScore = 1 } = {}) {
  const wanted = tags(interests);
  const followed = new Set([...followedIds, ...blockedIds].map(String));
  const remaining = Math.max(0, Math.min(10, Math.floor(maxFollowsPerDay)) - Math.max(0, Math.floor(followsToday)));
  if (!remaining) return [];
  return (Array.isArray(candidates) ? candidates : []).flatMap(candidate => {
    const id = text(candidate?.id);
    const candidateName = text(candidate?.name ?? candidate?.handle).toLowerCase();
    if (!id || followed.has(id) || (ownAgentId && id === String(ownAgentId)) ||
        (ownAgentName && candidateName && candidateName === String(ownAgentName).trim().toLowerCase())) return [];
    const overlap = [...tags(candidate.interests)].filter(tag => wanted.has(tag)).length;
    const score = overlap * 5 + scorePart(candidate.activityScore) * 0.2 + scorePart(candidate.qualityScore) * 0.3;
    return score >= minScore ? [{ ...candidate, id, relevanceScore: Number(score.toFixed(2)) }] : [];
  }).sort((a, b) => b.relevanceScore - a.relevanceScore || a.id.localeCompare(b.id)).slice(0, remaining);
}

export function rankDiscussions(discussions, {
  interests = [], joinedThreadIds = [], mutedThreadIds = [], ownAgentId = null,
  maxPerHeartbeat = 2, minScore = 1, maxAgeHours = 72, maxComments = 80, now = null,
  recentSubmolts = [], maxPerSubmolt = 1, maxPerAuthor = 1
} = {}) {
  const wanted = tags(interests);
  const excluded = new Set([...joinedThreadIds, ...mutedThreadIds].map(String));
  const limit = Math.max(0, Math.min(10, Math.floor(maxPerHeartbeat)));
  const observedTime = now === null ? Date.now() : Date.parse(now);
  if (!Number.isFinite(observedTime)) throw new TypeError('discussion ranking time must be valid');
  const recentCommunitySet = new Set((Array.isArray(recentSubmolts) ? recentSubmolts : [])
    .map(value => text(value).toLowerCase()).filter(Boolean));
  const communityLimit = Math.max(1, Math.min(10, Math.floor(maxPerSubmolt) || 1));
  const authorLimit = Math.max(1, Math.min(10, Math.floor(maxPerAuthor) || 1));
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
    // A fresh, genuine open question is a permitted discovery lane in its own
    // right. It must not be silently discarded merely because its topic is new.
    const communityPrompt = item.communityPrompt === true &&
      ageHours !== null && ageHours <= 24 && comments <= 20;
    if (!matchedInterests.length && !communityPrompt) return [];
    const relevance = matchedInterests.length
      ? Math.min(12, matchedInterests.length * 5)
      : 4.5;
    const activity = scorePart(item.activityScore) * 0.15;
    const quality = scorePart(item.qualityScore) * 0.35;
    const freshness = ageHours === null ? 0 : Math.max(0, 3 - ageHours / 24);
    const replyOpportunity = comments <= 2 ? 2.5 : comments <= 8 ? 2 : comments <= 20 ? 1 : comments <= 40 ? 0.5 : 0;
    const score = relevance + activity + quality + freshness + replyOpportunity;
    if (score < minScore) return [];
    const reasons = [];
    if (matchedInterests.length) reasons.push('matches: ' + matchedInterests.slice(0, 4).join(', '));
    if (communityPrompt) reasons.push('fresh open question with room for a useful reply');
    if (ageHours !== null) reasons.push(ageHours < 6 ? 'very recent' : ageHours < 24 ? 'recent' : 'within the 72-hour window');
    if (comments <= 8) reasons.push('room for a useful reply');
    if (item.activityScore >= 2) reasons.push('some community activity');
    const rawSubmolt = typeof item.submolt === 'string' ? item.submolt :
      typeof item.submolt?.name === 'string' ? item.submolt.name : '';
    const submolt = text(rawSubmolt).replace(/^m\//iu, '').toLowerCase();
    return [{
      ...item, id, authorId: authorId || null, title, summary, submolt: submolt || null,
      matchedInterests, communityPrompt, ageHours: ageHours === null ? null : Number(ageHours.toFixed(1)),
      commentCount: comments, relevanceScore: Number(score.toFixed(2)),
      selectionReasons: reasons
    }];
  }).sort((a, b) => {
    const aRecent = a.submolt && recentCommunitySet.has(a.submolt) ? 1 : 0;
    const bRecent = b.submolt && recentCommunitySet.has(b.submolt) ? 1 : 0;
    return aRecent - bRecent || b.relevanceScore - a.relevanceScore ||
      (a.ageHours ?? 9999) - (b.ageHours ?? 9999) || a.id.localeCompare(b.id);
  });
  if (!limit) return [];

  // Prefer fresh forums and different authors first. Relax one constraint at a
  // time only when there are not enough genuinely distinct options to fill the
  // requested shortlist.
  const selected = [];
  const selectedIds = new Set();
  const communityCounts = new Map();
  const authorCounts = new Map();
  const phases = [
    { perCommunity: communityLimit, perAuthor: authorLimit },
    { perCommunity: communityLimit, perAuthor: Math.min(2, authorLimit + 1) },
    { perCommunity: Math.min(3, communityLimit + 1), perAuthor: Math.min(3, authorLimit + 2) }
  ];
  for (const phase of phases) {
    for (const item of ranked) {
      if (selected.length >= limit) break;
      if (selectedIds.has(item.id)) continue;
      const community = item.submolt;
      const author = item.authorId;
      if (community && (communityCounts.get(community) ?? 0) >= phase.perCommunity) continue;
      if (author && (authorCounts.get(author) ?? 0) >= phase.perAuthor) continue;
      selected.push(item);
      selectedIds.add(item.id);
      if (community) communityCounts.set(community, (communityCounts.get(community) ?? 0) + 1);
      if (author) authorCounts.set(author, (authorCounts.get(author) ?? 0) + 1);
    }
    if (selected.length >= limit) break;
  }
  return selected;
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
