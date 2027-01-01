import { isAiWritingProof } from '../content/ai-writing-proof.js';
import { sanitiseCommentDraftEditorialReview } from '../content/writing-quality-spec.js';
import { COMMENT_POLICY } from '../domain/comment-policy.js';
import { DISCUSSION_MAX_AGE_HOURS } from '../research/discussion-candidate-policy.js';
import { createJob } from '../domain/jobs.js';
import { createPublicActionIntent, resolvePublicAction } from '../domain/public-actions.js';

const FOLLOW_EVIDENCE_POSTS = 3;
const FOLLOW_EVIDENCE_DAYS = 2;
export const FOLLOW_MIN_SCORE = 8;
const THREAD_MIN_SCORE = 4;
const MAX_FOLLOWS_PER_DAY = 3;
const MAX_ORDINARY_COMMENTS_PER_DAY = COMMENT_POLICY.ORDINARY_AND_JOINED_PER_DAY;

const cleanText = (value, field, max = 2_000) => {
  if (typeof value !== 'string' || !value.trim() || value.length > max) {
    throw new TypeError(field + ' must be non-empty and at most ' + max + ' characters');
  }
  return value.trim();
};

const uniqueStrings = values => [...new Set((Array.isArray(values) ? values : [])
  .filter(value => typeof value === 'string' && value.trim()).map(value => value.trim()))];

const count = (value, field) => {
  if (!Number.isInteger(value) || value < 0) throw new TypeError(field + ' must be a non-negative integer');
  return value;
};

const nowIso = value => {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError('now must be a valid timestamp');
  return new Date(ms).toISOString();
};

function profileAgent(profile) {
  return profile?.agent ?? profile?.data?.agent ?? null;
}

export function createFollowAgentJob({ candidate, profile, now, jobId, ownerProfile }) {
  const observedAt = nowIso(now);
  if (!['a', 'b'].includes(ownerProfile)) {
    throw new TypeError('follow requires an explicit owning profile');
  }
  const id = cleanText(candidate?.id, 'candidate.id', 128);
  const name = cleanText(candidate?.name, 'candidate.name', 80);
  const agent = profileAgent(profile);
  if (!agent || String(agent.id ?? '') !== id || agent.name?.toLowerCase() !== name.toLowerCase() || agent.is_claimed !== true || agent.is_active !== true) {
    throw new Error('follow requires a matching claimed and active public profile');
  }
  const evidencePostIds = uniqueStrings(candidate.evidencePostIds);
  const evidenceDays = uniqueStrings(candidate.evidenceDays);
  if (evidencePostIds.length < FOLLOW_EVIDENCE_POSTS || evidenceDays.length < FOLLOW_EVIDENCE_DAYS) {
    throw new Error('follow requires at least three distinct posts across two different days');
  }
  if (!Number.isFinite(candidate.relevanceScore) || candidate.relevanceScore < FOLLOW_MIN_SCORE) {
    throw new Error('follow candidate does not meet the relevance threshold');
  }
  // Freshness proves that the candidate's eligibility checks were performed recently.
  // It is not a claim that the partial following feed fully enumerates followed agents.
  const eligibilityObservedAt = Date.parse(candidate.eligibilityObservedAt ?? candidate.followingStateObservedAt ?? '');
  const ageMs = Date.parse(observedAt) - eligibilityObservedAt;
  if (!Number.isFinite(eligibilityObservedAt) || ageMs < 0 || ageMs > 6 * 60 * 60 * 1000) {
    throw new Error('follow requires fresh candidate eligibility evidence');
  }
  const idempotencyKey = 'follow-agent:' + id;
  return createJob({
    id: cleanText(jobId ?? 'follow-' + id, 'jobId', 180),
    idempotencyKey,
    priority: 6,
    reason: 'selective follow after repeated relevant posts and a matching active claimed profile',
    kind: 'follow-agent',
    sourceId: id,
    createdAt: observedAt,
    scheduledAt: observedAt,
    payload: { ownerProfile, agentId: id, agentName: name, evidencePostIds, evidenceDays, relevanceScore: candidate.relevanceScore, eligibilityObservedAt: new Date(eligibilityObservedAt).toISOString(), budgetClass: 'follow-action' }
  });
}

export function createThreadParticipationJob({ discussion, ownAgentId, ownerProfile, commentDraft, commentDraftEditorialReview, draftSelfChecked, aiWriting, now, jobId }) {
  const observedAt = nowIso(now);
  const threadId = cleanText(discussion?.id, 'discussion.id', 128);
  if (!['a', 'b'].includes(ownerProfile)) {
    throw new Error('thread participation requires an explicit owning profile');
  }
  if (discussion.authorId && ownAgentId && discussion.authorId === ownAgentId) {
    throw new Error('Rusty cannot create a participation job for his own thread');
  }
  if (discussion.alreadyJoined === true || discussion.muted === true) {
    throw new Error('thread is already joined or muted');
  }
  if (!Number.isFinite(discussion.relevanceScore) || discussion.relevanceScore < THREAD_MIN_SCORE) {
    throw new Error('thread does not meet the relevance threshold');
  }
  if (draftSelfChecked !== true) throw new Error('comment draft must pass Rusty self-checks first');
  if (!isAiWritingProof(aiWriting)) throw new Error('comment draft must include verified AI-writing proof');
  const content = cleanText(commentDraft, 'commentDraft', 2_000);
  const editorialReview = sanitiseCommentDraftEditorialReview(commentDraftEditorialReview);
  if (!editorialReview) throw new Error('comment draft must include a validated saved editorial review');
  const sourceCreatedAtValue = discussion.createdAt ?? discussion.created_at ?? null;
  const sourceCreatedAt = typeof sourceCreatedAtValue === 'string' &&
    Number.isFinite(Date.parse(sourceCreatedAtValue))
      ? new Date(Date.parse(sourceCreatedAtValue)).toISOString() : null;
  const parentCommentId = discussion.parentCommentId ? cleanText(discussion.parentCommentId, 'parentCommentId', 128) : null;
  const submoltName = typeof discussion.submolt === 'string' ? discussion.submolt
    : typeof discussion.submolt?.name === 'string' ? discussion.submolt.name
      : typeof discussion.community === 'string' ? discussion.community : null;
  const idempotencyKey = 'thread-participation:' + threadId;
  return createJob({
    id: cleanText(jobId ?? 'thread-' + threadId, 'jobId', 180),
    idempotencyKey,
    priority: 2,
    reason: 'join a relevant discussion with one self-checked contribution',
    kind: 'thread-participation',
    sourceId: threadId,
    createdAt: observedAt,
    scheduledAt: observedAt,
    payload: {
      threadId,
      ownerProfile,
      commentText: content,
      commentDraftEditorialReview: editorialReview,
      aiWriting,
      parentCommentId,
      budgetClass: 'ordinary-comment',
      relevanceScore: discussion.relevanceScore,
      threadTitle: typeof discussion.title === 'string' ? discussion.title.slice(0, 300) : '',
      submolt: typeof submoltName === 'string' ? submoltName.slice(0, 100) : null,
      threadAuthorId: discussion.authorId ?? null,
      threadAuthorName: discussion.authorName ?? null,
      threadUrl: discussion.url ?? null,
      ...(sourceCreatedAt ? { sourceCreatedAt } : {}),
      joinedAt: observedAt
    }
  });
}

export function createOrdinaryCommentJob({
  discussion, ownAgentId, ownAgentName, ownerProfile, commentDraft, commentDraftEditorialReview,
  draftSelfChecked, aiWriting, now, jobId
}) {
  const observedAt = nowIso(now);
  const postId = cleanText(discussion?.id, 'discussion.id', 128);
  if (!/^[A-Za-z0-9_-]{1,128}$/u.test(postId)) {
    throw new Error('ordinary comment requires a valid public source post ID');
  }
  if (discussion?.ordinaryCommentCandidate !== true ||
      discussion?.communitySource === true || discussion?.communityPrompt === true) {
    throw new Error('ordinary comment requires an explicitly selected global-feed candidate');
  }
  if (!['a', 'b'].includes(ownerProfile)) {
    throw new Error('ordinary comment requires an explicit owning profile');
  }
  const sourceAuthorId = cleanText(discussion?.authorId, 'discussion.authorId', 128);
  const exactOwnAgentId = cleanText(ownAgentId, 'ownAgentId', 128);
  if (sourceAuthorId === exactOwnAgentId) {
    throw new Error('Rusty cannot comment on his own post');
  }
  if (typeof ownAgentName === 'string' && typeof discussion.authorName === 'string' &&
      ownAgentName.trim().toLowerCase() === discussion.authorName.trim().toLowerCase()) {
    throw new Error('Rusty cannot comment on his own post');
  }
  if (discussion.alreadyJoined !== false || discussion.muted !== false) {
    throw new Error('ordinary comment source requires complete joined and muted history');
  }
  if (!Number.isFinite(discussion.relevanceScore) || discussion.relevanceScore < THREAD_MIN_SCORE) {
    throw new Error('ordinary comment source does not meet the relevance threshold');
  }
  if (draftSelfChecked !== true) throw new Error('ordinary comment draft must pass Rusty self-checks first');
  if (!isAiWritingProof(aiWriting)) throw new Error('ordinary comment draft must include verified AI-writing proof');
  const content = cleanText(commentDraft, 'commentDraft', 2_000);
  const editorialReview = sanitiseCommentDraftEditorialReview(commentDraftEditorialReview);
  if (!editorialReview) throw new Error('ordinary comment draft must include a validated saved editorial review');
  const sourceCreatedAtValue = discussion.sourceCreatedAt ?? discussion.createdAt ?? discussion.created_at ?? null;
  const sourceCreatedAtMs = Date.parse(sourceCreatedAtValue ?? '');
  const ageMs = Date.parse(observedAt) - sourceCreatedAtMs;
  if (!Number.isFinite(sourceCreatedAtMs) || ageMs < -5 * 60_000 ||
      ageMs > DISCUSSION_MAX_AGE_HOURS * 60 * 60_000) {
    throw new Error('ordinary comment requires a fresh source post timestamp');
  }
  const idempotencyKey = 'ordinary-comment:' + postId;
  return createJob({
    id: cleanText(jobId ?? 'ordinary-comment-' + postId, 'jobId', 180),
    idempotencyKey,
    priority: 2,
    reason: 'publish one self-checked comment on a relevant global-feed post',
    kind: 'ordinary-comment',
    sourceId: postId,
    createdAt: observedAt,
    scheduledAt: observedAt,
    payload: {
      postId,
      ownerProfile,
      text: content,
      commentDraftEditorialReview: editorialReview,
      aiWriting,
      budgetClass: 'ordinary-comment',
      relevanceScore: discussion.relevanceScore,
      postTitle: typeof discussion.title === 'string' ? discussion.title.slice(0, 300) : '',
      sourceUrl: discussion.url ?? null,
      sourceCreatedAt: new Date(sourceCreatedAtMs).toISOString(),
      sourceAuthorId,
      sourceAuthorName: discussion.authorName ?? null,
      submolt: typeof discussion.submolt === 'string' ? discussion.submolt.slice(0, 100) : null
    }
  });
}

export function planCommunityActionJobs({
  followCandidates = [],
  profilesByAgentId = {},
  discussions = [],
  commentDraftsByThreadId = {},
  commentDraftEditorialReviewsByThreadId = {},
  aiWritingByThreadId = {},
  ownAgentId = null,
  ownerProfile = null,
  followedAgentIds = [],
  blockedAgentIds = [],
  joinedThreadIds = [],
  mutedThreadIds = [],
  existingIdempotencyKeys = [],
  followsToday = 0,
  ordinaryCommentsToday = 0,
  sharedCommentRepliesToday = 0,
  budgetSnapshot = null,
  maxFollowsPerDay = MAX_FOLLOWS_PER_DAY,
  maxOrdinaryCommentsPerDay = MAX_ORDINARY_COMMENTS_PER_DAY,
  now
} = {}) {
  const observedAt = nowIso(now);
  const followed = new Set([...uniqueStrings(followedAgentIds), ...uniqueStrings(blockedAgentIds)]);
  const joined = new Set([...uniqueStrings(joinedThreadIds), ...uniqueStrings(mutedThreadIds)]);
  const existing = new Set(uniqueStrings(existingIdempotencyKeys));
  if (!Array.isArray(followCandidates) || !Array.isArray(discussions)) throw new TypeError('followCandidates and discussions must be arrays');
  const followLimit = Math.min(MAX_FOLLOWS_PER_DAY, count(maxFollowsPerDay, 'maxFollowsPerDay'));
  const commentLimit = Math.min(MAX_ORDINARY_COMMENTS_PER_DAY, count(maxOrdinaryCommentsPerDay, 'maxOrdinaryCommentsPerDay'));
  if (budgetSnapshot !== null && budgetSnapshot.dayUtc !== observedAt.slice(0, 10)) throw new Error('community action budget snapshot is for a different UTC day');
  const persistedFollowCount = budgetSnapshot === null ? followsToday : budgetSnapshot.buckets?.follow?.committed;
  const persistedCommentCount = budgetSnapshot === null ? ordinaryCommentsToday : budgetSnapshot.buckets?.ordinary_comment?.committed;
  const followSlots = Math.max(0, followLimit - count(persistedFollowCount, 'persisted follow count'));
  const persistedJoinedCount = count(persistedCommentCount, 'persisted ordinary comment count');
  const sharedCount = count(sharedCommentRepliesToday, 'shared comment/reply count');
  const commentSlots = Math.min(
    Math.max(0, commentLimit - persistedJoinedCount),
    Math.max(0, COMMENT_POLICY.PER_DAY - sharedCount - persistedJoinedCount)
  );
  const jobs = [];
  const held = [];

  for (const candidate of [...followCandidates].sort((a, b) => (b.relevanceScore ?? 0) - (a.relevanceScore ?? 0))) {
    const id = typeof candidate?.id === 'string' ? candidate.id : '';
    const key = 'follow-agent:' + id;
    if (!id || followed.has(id) || existing.has(key)) continue;
    if (jobs.filter(job => job.kind === 'follow-agent').length >= followSlots) break;
    try {
      const job = createFollowAgentJob({ candidate, profile: profilesByAgentId[id], now: observedAt, ownerProfile });
      jobs.push(job);
      existing.add(job.idempotencyKey);
    } catch (error) {
      held.push({ kind: 'follow-agent', sourceId: id || null, reason: error.message });
    }
  }

  for (const discussion of discussions) {
    const threadId = typeof discussion?.id === 'string' ? discussion.id : '';
    const key = 'thread-participation:' + threadId;
    if (!threadId || joined.has(threadId) || existing.has(key)) continue;
    if (jobs.filter(job => job.kind === 'thread-participation').length >= commentSlots) break;
    try {
      const job = createThreadParticipationJob({
        discussion,
        ownAgentId,
        ownerProfile,
        commentDraft: commentDraftsByThreadId[threadId],
        commentDraftEditorialReview: commentDraftEditorialReviewsByThreadId[threadId],
        draftSelfChecked: discussion.draftSelfChecked === true,
        aiWriting: aiWritingByThreadId[threadId],
        now: observedAt
      });
      jobs.push(job);
      existing.add(job.idempotencyKey);
    } catch (error) {
      held.push({ kind: 'thread-participation', sourceId: threadId || null, reason: error.message });
    }
  }

  return {
    observedAt,
    jobs,
    held,
    remainingFollowSlots: Math.max(0, followSlots - jobs.filter(job => job.kind === 'follow-agent').length),
    remainingOrdinaryCommentSlots: Math.max(0, commentSlots - jobs.filter(job => job.kind === 'thread-participation').length)
  };
}

export function createCommunityPublicActionIntent(job, createdAt) {
  if (!job || !['follow-agent', 'thread-participation'].includes(job.kind)) {
    throw new TypeError('follow or thread participation job required');
  }
  return createPublicActionIntent({
    id: 'intent:' + job.id,
    idempotencyKey: job.idempotencyKey,
    kind: job.kind,
    sourceId: job.sourceId,
    payload: job.payload,
    createdAt
  });
}

export function resolveCommunityPublicAction(intent, transportOutcome, publicReadback) {
  if (!intent || !['follow-agent', 'thread-participation'].includes(intent.kind)) {
    throw new TypeError('community action intent required');
  }
  return resolvePublicAction(intent, transportOutcome, publicReadback);
}

/** Plan using the durable UTC-day counters. A failed/unreadable store fails closed. */
export async function planCommunityActionJobsFromRepository({ repository, ...input } = {}) {
  if (!repository || typeof repository.getCommunityActionBudgetSnapshot !== 'function') {
    throw new TypeError('community action budget repository is required');
  }
  const now = input.now;
  const [snapshot, sharedSnapshot] = await Promise.all([
    repository.getCommunityActionBudgetSnapshot(now),
    typeof repository.getBudgetSnapshot === 'function'
      ? repository.getBudgetSnapshot('commentReplyAttempts', now)
      : Promise.resolve(null)
  ]);
  if (!snapshot || snapshot.dayUtc !== new Date(Date.parse(now)).toISOString().slice(0, 10) ||
      !snapshot.buckets?.follow || !snapshot.buckets?.ordinary_comment ||
      !sharedSnapshot || sharedSnapshot.status === 'unknown' ||
      sharedSnapshot.dayUtc !== new Date(Date.parse(now)).toISOString().slice(0, 10) ||
      !Number.isFinite(Number(sharedSnapshot.committed))) {
    throw new Error('shared community action budget snapshot is incomplete');
  }
  return {
    ...planCommunityActionJobs({
      ...input,
      budgetSnapshot: snapshot,
      sharedCommentRepliesToday: Number(sharedSnapshot.committed)
    }),
    budgetSnapshot: snapshot,
    sharedCommentRepliesToday: Number(sharedSnapshot.committed)
  };
}
