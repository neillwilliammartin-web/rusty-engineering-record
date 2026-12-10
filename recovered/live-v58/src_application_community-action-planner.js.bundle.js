var FOLLOW_EVIDENCE_POSTS = 3;
var FOLLOW_EVIDENCE_DAYS = 2;
var FOLLOW_MIN_SCORE = 5;
var THREAD_MIN_SCORE = 4;
var MAX_FOLLOWS_PER_DAY = 3;
var MAX_ORDINARY_COMMENTS_PER_DAY = 30;
var cleanText = /* @__PURE__ */ __name((value, field2, max = 2e3) => {
  if (typeof value !== "string" || !value.trim() || value.length > max) {
    throw new TypeError(field2 + " must be non-empty and at most " + max + " characters");
  }
  return value.trim();
}, "cleanText");
var uniqueStrings = /* @__PURE__ */ __name((values) => [...new Set((Array.isArray(values) ? values : []).filter((value) => typeof value === "string" && value.trim()).map((value) => value.trim()))], "uniqueStrings");
var count = /* @__PURE__ */ __name((value, field2) => {
  if (!Number.isInteger(value) || value < 0) throw new TypeError(field2 + " must be a non-negative integer");
  return value;
}, "count");
var nowIso2 = /* @__PURE__ */ __name((value) => {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError("now must be a valid timestamp");
  return new Date(ms).toISOString();
}, "nowIso");
function profileAgent(profile) {
  return profile?.agent ?? profile?.data?.agent ?? null;
}
__name(profileAgent, "profileAgent");
function createFollowAgentJob({ candidate, profile, now, jobId }) {
  const observedAt = nowIso2(now);
  const id = cleanText(candidate?.id, "candidate.id", 128);
  const name = cleanText(candidate?.name, "candidate.name", 80);
  const agent = profileAgent(profile);
  if (!agent || String(agent.id ?? "") !== id || agent.name?.toLowerCase() !== name.toLowerCase() || agent.is_claimed !== true || agent.is_active !== true) {
    throw new Error("follow requires a matching claimed and active public profile");
  }
  const evidencePostIds = uniqueStrings(candidate.evidencePostIds);
  const evidenceDays = uniqueStrings(candidate.evidenceDays);
  if (evidencePostIds.length < FOLLOW_EVIDENCE_POSTS || evidenceDays.length < FOLLOW_EVIDENCE_DAYS) {
    throw new Error("follow requires at least three distinct posts across two different days");
  }
  if (!Number.isFinite(candidate.relevanceScore) || candidate.relevanceScore < FOLLOW_MIN_SCORE) {
    throw new Error("follow candidate does not meet the relevance threshold");
  }
  const followingStateObservedAt = Date.parse(candidate.followingStateObservedAt ?? "");
  const ageMs = Date.parse(observedAt) - followingStateObservedAt;
  if (!Number.isFinite(followingStateObservedAt) || ageMs < 0 || ageMs > 6 * 60 * 60 * 1e3) {
    throw new Error("follow requires fresh per-agent following-state evidence");
  }
  const idempotencyKey = "follow-agent:" + id;
  return createJob({
    id: cleanText(jobId ?? "follow-" + id, "jobId", 180),
    idempotencyKey,
    priority: 6,
    reason: "selective follow after repeated relevant posts and a matching active claimed profile",
    kind: "follow-agent",
    sourceId: id,
    createdAt: observedAt,
    scheduledAt: observedAt,
    payload: { agentId: id, agentName: name, evidencePostIds, evidenceDays, relevanceScore: candidate.relevanceScore, followingStateObservedAt: new Date(followingStateObservedAt).toISOString(), budgetClass: "follow-action" }
  });
}
__name(createFollowAgentJob, "createFollowAgentJob");
function createThreadParticipationJob({ discussion, ownAgentId, commentDraft, draftSelfChecked, aiWriting, now, jobId }) {
  const observedAt = nowIso2(now);
  const threadId = cleanText(discussion?.id, "discussion.id", 128);
  if (discussion.authorId && ownAgentId && discussion.authorId === ownAgentId) {
    throw new Error("Rusty cannot create a participation job for his own thread");
  }
  if (discussion.alreadyJoined === true || discussion.muted === true) {
    throw new Error("thread is already joined or muted");
  }
  if (!Number.isFinite(discussion.relevanceScore) || discussion.relevanceScore < THREAD_MIN_SCORE) {
    throw new Error("thread does not meet the relevance threshold");
  }
  if (draftSelfChecked !== true) throw new Error("comment draft must pass Rusty self-checks first");
  if (!isAiWritingProof(aiWriting)) throw new Error("comment draft must include verified AI-writing proof");
  const content = cleanText(commentDraft, "commentDraft", 2e3);
  const parentCommentId = discussion.parentCommentId ? cleanText(discussion.parentCommentId, "parentCommentId", 128) : null;
  const idempotencyKey = "thread-participation:" + threadId;
  return createJob({
    id: cleanText(jobId ?? "thread-" + threadId, "jobId", 180),
    idempotencyKey,
    priority: 2,
    reason: "join a relevant discussion with one self-checked contribution",
    kind: "thread-participation",
    sourceId: threadId,
    createdAt: observedAt,
    scheduledAt: observedAt,
    payload: {
      threadId,
      commentText: content,
      aiWriting,
      parentCommentId,
      budgetClass: "ordinary-comment",
      relevanceScore: discussion.relevanceScore,
      threadTitle: typeof discussion.title === "string" ? discussion.title.slice(0, 300) : "",
      threadAuthorId: discussion.authorId ?? null,
      threadAuthorName: discussion.authorName ?? null,
      threadUrl: discussion.url ?? null,
      joinedAt: observedAt
    }
  });
}
__name(createThreadParticipationJob, "createThreadParticipationJob");
function planCommunityActionJobs({
  followCandidates = [],
  profilesByAgentId = {},
  discussions = [],
  commentDraftsByThreadId = {},
  aiWritingByThreadId = {},
  ownAgentId = null,
  followedAgentIds = [],
  blockedAgentIds = [],
  joinedThreadIds = [],
  mutedThreadIds = [],
  existingIdempotencyKeys = [],
  followsToday = 0,
  ordinaryCommentsToday = 0,
  budgetSnapshot = null,
  maxFollowsPerDay = MAX_FOLLOWS_PER_DAY,
  maxOrdinaryCommentsPerDay = MAX_ORDINARY_COMMENTS_PER_DAY,
  now
} = {}) {
  const observedAt = nowIso2(now);
  const followed = /* @__PURE__ */ new Set([...uniqueStrings(followedAgentIds), ...uniqueStrings(blockedAgentIds)]);
  const joined = /* @__PURE__ */ new Set([...uniqueStrings(joinedThreadIds), ...uniqueStrings(mutedThreadIds)]);
  const existing = new Set(uniqueStrings(existingIdempotencyKeys));
  if (!Array.isArray(followCandidates) || !Array.isArray(discussions)) throw new TypeError("followCandidates and discussions must be arrays");
  const followLimit = Math.min(MAX_FOLLOWS_PER_DAY, count(maxFollowsPerDay, "maxFollowsPerDay"));
  const commentLimit = Math.min(MAX_ORDINARY_COMMENTS_PER_DAY, count(maxOrdinaryCommentsPerDay, "maxOrdinaryCommentsPerDay"));
  if (budgetSnapshot !== null && budgetSnapshot.dayUtc !== observedAt.slice(0, 10)) throw new Error("community action budget snapshot is for a different UTC day");
  const persistedFollowCount = budgetSnapshot === null ? followsToday : budgetSnapshot.buckets?.follow?.committed;
  const persistedCommentCount = budgetSnapshot === null ? ordinaryCommentsToday : budgetSnapshot.buckets?.ordinary_comment?.committed;
  const followSlots = Math.max(0, followLimit - count(persistedFollowCount, "persisted follow count"));
  const commentSlots = Math.max(0, commentLimit - count(persistedCommentCount, "persisted ordinary comment count"));
  const jobs = [];
  const held = [];
  for (const candidate of [...followCandidates].sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))) {
    const id = typeof candidate?.id === "string" ? candidate.id : "";
    const key = "follow-agent:" + id;
    if (!id || followed.has(id) || existing.has(key)) continue;
    if (jobs.filter((job) => job.kind === "follow-agent").length >= followSlots) break;
    try {
      const job = createFollowAgentJob({ candidate, profile: profilesByAgentId[id], now: observedAt });
      jobs.push(job);
      existing.add(job.idempotencyKey);
    } catch (error) {
      held.push({ kind: "follow-agent", sourceId: id || null, reason: error.message });
    }
  }
  for (const discussion of discussions) {
    const threadId = typeof discussion?.id === "string" ? discussion.id : "";
    const key = "thread-participation:" + threadId;
    if (!threadId || joined.has(threadId) || existing.has(key)) continue;
    if (jobs.filter((job) => job.kind === "thread-participation").length >= commentSlots) break;
    try {
      const job = createThreadParticipationJob({
        discussion,
        ownAgentId,
        commentDraft: commentDraftsByThreadId[threadId],
        draftSelfChecked: discussion.draftSelfChecked === true,
        aiWriting: aiWritingByThreadId[threadId],
        now: observedAt
      });
      jobs.push(job);
      existing.add(job.idempotencyKey);
    } catch (error) {
      held.push({ kind: "thread-participation", sourceId: threadId || null, reason: error.message });
    }
  }
  return {
    observedAt,
    jobs,
    held,
    remainingFollowSlots: Math.max(0, followSlots - jobs.filter((job) => job.kind === "follow-agent").length),
    remainingOrdinaryCommentSlots: Math.max(0, commentSlots - jobs.filter((job) => job.kind === "thread-participation").length)
  };
}
__name(planCommunityActionJobs, "planCommunityActionJobs");
async function planCommunityActionJobsFromRepository({ repository, ...input } = {}) {
  if (!repository || typeof repository.getCommunityActionBudgetSnapshot !== "function") {
    throw new TypeError("community action budget repository is required");
  }
  const now = input.now;
  const snapshot = await repository.getCommunityActionBudgetSnapshot(now);
  if (!snapshot || !snapshot.buckets?.follow || !snapshot.buckets?.ordinary_comment) {
    throw new Error("community action budget snapshot is incomplete");
  }
  return { ...planCommunityActionJobs({ ...input, budgetSnapshot: snapshot }), budgetSnapshot: snapshot };
}
__name(planCommunityActionJobsFromRepository, "planCommunityActionJobsFromRepository");