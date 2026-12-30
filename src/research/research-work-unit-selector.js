import { conversationFollowUpLimitReached } from './conversation-policy.js';
import { DISCUSSION_MAX_AGE_HOURS, isDiscussionCandidateTemporarilySkipped } from './discussion-candidate-policy.js';

function recordId(record) {
  const id = record?.id;
  return typeof id === 'string' && id.trim() && id.length <= 160 && !/[\u0000-\u001f]/u.test(id) ? id : null;
}

function workUnitKey(unit) {
  return unit ? unit.kind + ':' + unit.recordId : null;
}

function compareDueConversations(a, b) {
  const dueA = Date.parse(a.nextCheckAt ?? a.lastCheckedAt ?? a.joinedAt ?? a.createdAt ?? '') || 0;
  const dueB = Date.parse(b.nextCheckAt ?? b.lastCheckedAt ?? b.joinedAt ?? b.createdAt ?? '') || 0;
  return dueA - dueB ||
    (Date.parse(a.lastCheckedAt ?? a.joinedAt ?? a.createdAt ?? '') || 0) -
      (Date.parse(b.lastCheckedAt ?? b.joinedAt ?? b.createdAt ?? '') || 0) ||
    String(a.threadId ?? a.subjectId ?? a.id).localeCompare(String(b.threadId ?? b.subjectId ?? b.id));
}

function compareCandidates(a, b) {
  const scoreA = Number.isFinite(a.score) ? a.score : 0;
  const scoreB = Number.isFinite(b.score) ? b.score : 0;
  return scoreB - scoreA ||
    (Date.parse(a.firstDiscoveredAt ?? a.createdAt ?? '') || 0) -
      (Date.parse(b.firstDiscoveredAt ?? b.createdAt ?? '') || 0) ||
    String(a.id).localeCompare(String(b.id));
}

function candidateWithinAgeWindow(item, nowMs, maxAgeHours) {
  const sourceTimestamp = [item.sourceCreatedAt, item.firstDiscoveredAt, item.createdAt]
    .map(value => Date.parse(value ?? ''))
    .find(Number.isFinite);
  // Legacy records without a usable timestamp retain their previous eligibility;
  // known-old records must never monopolise the one-row D1 candidate selector.
  if (!Number.isFinite(sourceTimestamp)) return true;
  const ageMs = nowMs - sourceTimestamp;
  return ageMs <= maxAgeHours * 60 * 60 * 1000;
}

function normalizedCommunity(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  return value.trim().replace(/^m\//iu, '').toLowerCase().slice(0, 80);
}

function compareCandidatesForCommunityDiversity(a, b, recentCommunityHistory) {
  const communityA = normalizedCommunity(a.submolt ?? a.community);
  const communityB = normalizedCommunity(b.submolt ?? b.community);
  if (!communityA || !communityB || communityA === communityB) return compareCandidates(a, b);
  const lastSeen = new Map();
  recentCommunityHistory.forEach((community, index) => {
    const key = normalizedCommunity(community);
    if (key && !lastSeen.has(key)) lastSeen.set(key, index);
  });
  const rankA = lastSeen.has(communityA) ? lastSeen.get(communityA) : Number.POSITIVE_INFINITY;
  const rankB = lastSeen.has(communityB) ? lastSeen.get(communityB) : Number.POSITIVE_INFINITY;
  if (rankA !== rankB) {
    if (rankA === Number.POSITIVE_INFINITY) return -1;
    if (rankB === Number.POSITIVE_INFINITY) return 1;
    return rankB - rankA;
  }
  return compareCandidates(a, b);
}

/**
 * Apply the same eligibility, score and community-rotation rules to a bounded
 * candidate page. The D1 cursor uses this helper so paging cannot drift from
 * the normal Workflow selector's policy.
 */
export function rankDiscussionCandidates({
  candidates = [],
  nowMs,
  maxCandidateAgeHours = DISCUSSION_MAX_AGE_HOURS,
  recentCommunityHistory = [],
  completedWorkUnitKeys = []
} = {}) {
  if (!Array.isArray(candidates) || !Number.isFinite(nowMs) ||
      !Number.isFinite(maxCandidateAgeHours) || maxCandidateAgeHours <= 0 ||
      !Array.isArray(recentCommunityHistory) || !Array.isArray(completedWorkUnitKeys)) {
    throw new TypeError('discussion candidate ranking inputs are invalid');
  }
  const completed = new Set(completedWorkUnitKeys.filter(key => typeof key === 'string'));
  return candidates
    .filter(item => recordId(item, 'discussion-candidate') &&
      item.kind === 'discussion-candidate' &&
      !isDiscussionCandidateTemporarilySkipped(item, nowMs) &&
      candidateWithinAgeWindow(item, nowMs, maxCandidateAgeHours) &&
      (!item.nextAttemptAt || !Number.isFinite(Date.parse(item.nextAttemptAt)) ||
        Date.parse(item.nextAttemptAt) <= nowMs))
    .sort(compareCandidates)
    .slice(0, 12)
    .sort((a, b) => compareCandidatesForCommunityDiversity(a, b, recentCommunityHistory))
    .filter(item => !completed.has(workUnitKey({
      kind: 'discussion-candidate', recordId: item.id
    })));
}

function selectDiscoveryWorkUnit({ heartbeatId, discoveryDue, discoverySources, discoveryScanId, completed }) {
  if (discoveryDue !== true) return null;
  if (typeof discoveryScanId !== 'string' || !discoveryScanId.trim() ||
      discoveryScanId.length > 128 || /[^A-Za-z0-9:_-]/u.test(discoveryScanId)) {
    throw new TypeError('discoveryScanId must be a stable safe identifier');
  }
  for (const source of discoverySources) {
    if (!source || typeof source.sourceId !== 'string' || !source.sourceId.trim() ||
        source.sourceId.length > 80) continue;
    const unit = { kind: 'discussion-source', recordId: discoveryScanId + ':' + source.sourceId };
    if (!completed.has(workUnitKey(unit))) return Object.freeze(unit);
  }
  const unit = { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + discoveryScanId };
  return completed.has(workUnitKey(unit)) ? null : Object.freeze(unit);
}

/**
 * Select exactly one durable research unit from records already loaded by the
 * current planning step. This helper performs no I/O and never advances a
 * source cursor. The Workflow envelope owns completed-unit deduplication.
 */
export function selectNextResearchWorkUnit({
  now,
  heartbeatId,
  workProfile = 'b',
  conversations = [],
  candidates = [],
  discoveryDue = false,
  discoverySources = [],
  discoveryScanId = heartbeatId,
  recentCommunityHistory = [],
  freshThreadReadsRemaining = 3,
  conversationScanPending = false,
  candidateScanPending = false,
  maxCandidateAgeHours = DISCUSSION_MAX_AGE_HOURS,
  rssFeedIds = [],
  rssFeedDue = false,
  nextRssFeedId = null,
  completedWorkUnitKeys = []
} = {}) {
  const nowMs = Date.parse(now ?? '');
  if (!Number.isFinite(nowMs)) throw new TypeError('now must be a valid timestamp');
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim() ||
      heartbeatId.length > 128 || /[^A-Za-z0-9:_-]/u.test(heartbeatId)) {
    throw new TypeError('heartbeatId must be a stable safe identifier');
  }
  if (!['a', 'b', 'all'].includes(workProfile)) {
    throw new TypeError('workProfile must be a, b or all');
  }
  if (!Array.isArray(conversations) || !Array.isArray(candidates) ||
      !Array.isArray(discoverySources) || !Array.isArray(completedWorkUnitKeys) ||
      !Array.isArray(recentCommunityHistory) || typeof conversationScanPending !== 'boolean' ||
      typeof candidateScanPending !== 'boolean' || !Number.isInteger(freshThreadReadsRemaining) ||
      freshThreadReadsRemaining < 0 || freshThreadReadsRemaining > 3) {
    throw new TypeError('research work-unit inventory and completed keys must be arrays');
  }
  if (!Number.isFinite(maxCandidateAgeHours) || maxCandidateAgeHours <= 0 || maxCandidateAgeHours > 720) {
    throw new TypeError('maxCandidateAgeHours must be between 0 and 720');
  }
  const completed = new Set(completedWorkUnitKeys.filter(key => typeof key === 'string'));
  const eligibleConversations = workProfile === 'a' ? [] : conversations
    .filter(item => recordId(item, 'conversation') &&
      !['closed', 'muted'].includes(item.status) &&
      (conversationFollowUpLimitReached(item) ||
        !item.nextCheckAt || !Number.isFinite(Date.parse(item.nextCheckAt)) ||
        Date.parse(item.nextCheckAt) <= nowMs))
    .sort(compareDueConversations);
  const candidateShortlist = rankDiscussionCandidates({
    candidates, nowMs, maxCandidateAgeHours, recentCommunityHistory, completedWorkUnitKeys
  });
  const firstCandidate = candidateShortlist[0] ?? null;
  const firstConversation = eligibleConversations.find(item =>
    !completed.has(workUnitKey({ kind: 'conversation', recordId: item.id })));

  // Profile B's protected discovery scan remains first when due. Once it is
  // complete, the fresh-thread allowance is reserved for eligible new
  // discussion candidates below; due conversations resume when that allowance
  // is spent or no eligible candidate remains.

  // Profile B's protected seven-source discovery scan runs before fresh
  // discussion candidates and before the bounded notification lane.
  if (workProfile === 'b' && discoveryDue === true) {
    const discoveryUnit = selectDiscoveryWorkUnit({
      heartbeatId, discoveryDue, discoverySources, discoveryScanId, completed
    });
    if (discoveryUnit) return discoveryUnit;
  }

  // Profile B reserves its three fresh-thread reads for diverse new discussions
  // before returning to joined-conversation maintenance.
  if (workProfile === 'b' && freshThreadReadsRemaining > 0 && firstCandidate) {
    return Object.freeze({ kind: 'discussion-candidate', recordId: firstCandidate.id });
  }
  if (workProfile === 'b' && freshThreadReadsRemaining > 0 && candidateScanPending) {
    return null;
  }
  if (firstConversation) {
    return Object.freeze({ kind: 'conversation', recordId: firstConversation.id });
  }
  if (firstCandidate) {
    return Object.freeze({ kind: 'discussion-candidate', recordId: firstCandidate.id });
  }

  const discoveryUnit = selectDiscoveryWorkUnit({
    heartbeatId, discoveryDue, discoverySources, discoveryScanId, completed
  });
  if (discoveryUnit) return discoveryUnit;
  // A resumable conversation scan outranks RSS. Yield this heartbeat and
  // resume the durable cursor on the next natural Workflow run.
  if (conversationScanPending) return null;

  if (rssFeedDue === true && Array.isArray(rssFeedIds) && rssFeedIds.length > 0) {
    const validFeedIds = rssFeedIds.filter(id =>
      typeof id === 'string' && id.trim() && id.length <= 80 &&
      /^[A-Za-z0-9:_-]+$/u.test(id));
    const cursorIndex = validFeedIds.indexOf(nextRssFeedId);
    const orderedFeedIds = cursorIndex >= 0
      ? [...validFeedIds.slice(cursorIndex), ...validFeedIds.slice(0, cursorIndex)]
      : validFeedIds;
    for (const feedId of orderedFeedIds) {
      const unit = { kind: 'rss-feed', recordId: workProfile + ':' + feedId };
      if (!completed.has(workUnitKey(unit))) return Object.freeze(unit);
    }
  }
  return null;
}
