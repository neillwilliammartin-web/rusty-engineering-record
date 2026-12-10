var text2 = /* @__PURE__ */ __name((value) => typeof value === "string" ? value.trim() : "", "text");
var tags = /* @__PURE__ */ __name((values) => new Set((Array.isArray(values) ? values : []).map((value) => text2(value).toLowerCase()).filter(Boolean)), "tags");
var scorePart = /* @__PURE__ */ __name((value) => Number.isFinite(value) ? Math.max(0, Math.min(10, value)) : 0, "scorePart");
function rankAgents(candidates, { interests = [], followedIds = [], blockedIds = [], ownAgentId = null, ownAgentName = null, followsToday = 0, maxFollowsPerDay = 3, minScore = 1 } = {}) {
  const wanted = tags(interests);
  const followed = new Set([...followedIds, ...blockedIds].map(String));
  const remaining = Math.max(0, Math.min(10, Math.floor(maxFollowsPerDay)) - Math.max(0, Math.floor(followsToday)));
  if (!remaining) return [];
  return (Array.isArray(candidates) ? candidates : []).flatMap((candidate) => {
    const id = text2(candidate?.id);
    const candidateName = text2(candidate?.name ?? candidate?.handle).toLowerCase();
    if (!id || followed.has(id) || ownAgentId && id === String(ownAgentId) || ownAgentName && candidateName && candidateName === String(ownAgentName).trim().toLowerCase()) return [];
    const overlap2 = [...tags(candidate.interests)].filter((tag) => wanted.has(tag)).length;
    const score = overlap2 * 5 + scorePart(candidate.activityScore) * 0.2 + scorePart(candidate.qualityScore) * 0.3;
    return score >= minScore ? [{ ...candidate, id, relevanceScore: Number(score.toFixed(2)) }] : [];
  }).sort((a, b) => b.relevanceScore - a.relevanceScore || a.id.localeCompare(b.id)).slice(0, remaining);
}
__name(rankAgents, "rankAgents");
function rankDiscussions(discussions, {
  interests = [],
  joinedThreadIds = [],
  mutedThreadIds = [],
  ownAgentId = null,
  maxPerHeartbeat = 2,
  minScore = 1,
  maxAgeHours = 72,
  maxComments = 80,
  now = null
} = {}) {
  const wanted = tags(interests);
  const excluded = new Set([...joinedThreadIds, ...mutedThreadIds].map(String));
  const limit = Math.max(0, Math.min(10, Math.floor(maxPerHeartbeat)));
  const observedTime = now === null ? Date.now() : Date.parse(now);
  if (!Number.isFinite(observedTime)) throw new TypeError("discussion ranking time must be valid");
  return (Array.isArray(discussions) ? discussions : []).flatMap((item) => {
    const id = text2(item?.id);
    const authorId = text2(item?.authorId);
    if (!id || excluded.has(id) || ownAgentId && authorId && authorId === String(ownAgentId)) return [];
    const title = text2(item.title);
    const summary = text2(item.summary) || text2(item.content);
    const body = `${title} ${summary}`.trim();
    if (body.length < 35) return [];
    const published = Date.parse(item.createdAt);
    const ageHours = Number.isFinite(published) ? Math.max(0, (observedTime - published) / 36e5) : null;
    if (ageHours !== null && ageHours > maxAgeHours) return [];
    const comments = Number.isFinite(item.commentCount) ? Math.max(0, item.commentCount) : 0;
    if (comments > maxComments) return [];
    const searchable = `${body} ${[...item.tags ?? []].join(" ")}`.toLowerCase();
    const matchedInterests2 = [...wanted].filter((tag) => searchable.includes(tag));
    if (!matchedInterests2.length) return [];
    const relevance = Math.min(12, matchedInterests2.length * 4);
    const activity2 = scorePart(item.activityScore) * 0.15;
    const quality = scorePart(item.qualityScore) * 0.35;
    const freshness = ageHours === null ? 0 : Math.max(0, 3 - ageHours / 24);
    const replyOpportunity = comments <= 2 ? 2.5 : comments <= 8 ? 2 : comments <= 20 ? 1 : comments <= 40 ? 0.5 : 0;
    const score = relevance + activity2 + quality + freshness + replyOpportunity;
    if (score < minScore) return [];
    const reasons = [];
    reasons.push(`matches ${matchedInterests2.slice(0, 4).join(", ")}`);
    if (ageHours !== null) reasons.push(ageHours < 6 ? "very recent" : ageHours < 24 ? "recent" : "within the 72-hour window");
    if (comments <= 8) reasons.push("room for a useful reply");
    if (item.activityScore >= 2) reasons.push("some community activity");
    return [{
      ...item,
      id,
      authorId: authorId || null,
      title,
      summary,
      matchedInterests: matchedInterests2,
      ageHours: ageHours === null ? null : Number(ageHours.toFixed(1)),
      commentCount: comments,
      relevanceScore: Number(score.toFixed(2)),
      selectionReasons: reasons
    }];
  }).sort((a, b) => b.relevanceScore - a.relevanceScore || (a.ageHours ?? 9999) - (b.ageHours ?? 9999) || a.id.localeCompare(b.id)).slice(0, limit);
}
__name(rankDiscussions, "rankDiscussions");
function normaliseFeedItems(items, { feedId, seenItemIds = [], maxItems = 100 } = {}) {
  const source = text2(feedId);
  if (!source) throw new TypeError("feedId is required");
  const seen = new Set(seenItemIds.map(String));
  const output = [];
  for (const item of Array.isArray(items) ? items : []) {
    const id = text2(item?.id) || text2(item?.url);
    const title = text2(item?.title);
    const url = text2(item?.url);
    const publishedAt = text2(item?.publishedAt);
    if (!id || seen.has(id) || !title || !url || !Number.isFinite(Date.parse(publishedAt))) continue;
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      continue;
    }
    if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) continue;
    seen.add(id);
    output.push({ id, feedId: source, title, url: parsed.toString(), publishedAt: new Date(publishedAt).toISOString(), summary: text2(item.summary).slice(0, 2e3) });
    if (output.length >= Math.max(0, Math.min(500, Math.floor(maxItems)))) break;
  }
  return output;
}
__name(normaliseFeedItems, "normaliseFeedItems");
function createResearchTask({ id, lane, title, sourceUrl, createdAt, summary = "" } = {}) {
  const taskId = text2(id);
  const taskTitle = text2(title);
  const created = text2(createdAt);
  if (!taskId) throw new TypeError("id is required");
  if (!["rusty_self", "owner_factory", "owner_stocks_shares", "owner_other"].includes(lane)) throw new TypeError("lane is not supported");
  if (!taskTitle) throw new TypeError("title is required");
  if (!Number.isFinite(Date.parse(created))) throw new TypeError("createdAt must be a valid date");
  const url = text2(sourceUrl);
  if (!url) throw new TypeError("sourceUrl is required");
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new TypeError("sourceUrl must be a valid HTTPS URL");
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) throw new TypeError("sourceUrl must be a valid HTTPS URL");
  return { id: taskId, lane, title: taskTitle, sourceUrl: parsed.toString(), summary: text2(summary).slice(0, 3e3), createdAt: new Date(created).toISOString(), status: "queued" };
}
__name(createResearchTask, "createResearchTask");