import { selectNextResearchWorkUnit } from '../research/research-work-unit-selector.js';
import { isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import { DISCUSSION_MAX_AGE_HOURS } from '../research/discussion-candidate-policy.js';
import { planDiscussionDiscoverySources } from '../platform/moltbook-research-sources.js';
import { DEFAULT_RESEARCH_FEEDS } from '../research/default-feeds.js';
import { createRustyWorkerRuntime } from './runtime-factory.js';
import {
  advanceHeartbeatWorkflowEnvelope,
  createHeartbeatWorkflowEnvelope,
  HEARTBEAT_WORKFLOW_LIMITS,
  getHeartbeatWorkflowStepName,
  getHeartbeatWorkflowStepOptions,
  validateHeartbeatWorkflowEnvelope
} from './workflow-envelope.js';

const PHASE_BY_WORK_UNIT = Object.freeze({
  conversation: 'conversation',
  'discussion-discovery': 'discussion-discovery',
  'discussion-source': 'discussion-discovery',
  'discussion-candidate': 'discussion-candidate',
  'rss-feed': 'feed'
});

function validNow(value) {
  const timestamp = Date.parse(value ?? '');
  if (!Number.isFinite(timestamp)) throw new TypeError('research Workflow step requires a valid timestamp');
  return new Date(timestamp).toISOString();
}

function compactJobIds(values) {
  if (!Array.isArray(values)) return [];
  const seen = new Set();
  const ids = [];
  for (const value of values) {
    const id = typeof value === 'string' ? value.trim() : '';
    if (!/^[A-Za-z0-9:_-]{1,200}$/u.test(id) || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= 12) break;
  }
  return Object.freeze(ids);
}

function compactResearchStepCountMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const entries = Object.entries(value)
    .filter(([key, count]) => /^[a-z0-9][a-z0-9-]{0,79}$/iu.test(key) && Number.isSafeInteger(count) && count >= 0)
    .slice(0, 24);
  return Object.freeze(Object.fromEntries(entries));
}

function compactResearchWarning(value) {
  if (typeof value !== 'string') return 'research-warning';
  const warning = value.trim();
  const known = warning.match(/^(conversation-check-(?:unavailable|error))[:\-]([a-z0-9_-]{1,120})$/iu);
  if (known) return known[1] + ':' + known[2];
  if (/^conversation-check(?::|[-])/iu.test(warning)) return 'conversation-check-error';
  if (/^[A-Za-z0-9][A-Za-z0-9:_-]{0,179}$/u.test(warning)) return warning;
  return 'research-warning';
}

function compactDiscussionSourceDiagnostics(value) {
  if (!Array.isArray(value)) return null;
  const result = [];
  for (const item of value.slice(0, 7)) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const source = typeof item.source === 'string' ? item.source.trim() : '';
    if (!/^(?:posts:(?:new|hot|rising)|search:[a-z0-9-]{1,36}|submolt:[a-z0-9-]{1,80})$/iu.test(source)) continue;
    const status = ['available', 'deferred', 'unavailable', 'pending', 'failed'].includes(item.status)
      ? item.status : 'unknown';
    const diagnostic = {
      source,
      status,
      itemCount: Number.isSafeInteger(item.itemCount) && item.itemCount >= 0 ? item.itemCount : 0
    };
    for (const key of ['reason', 'errorCode', 'failureCategory']) {
      const value = item[key];
      if (typeof value === 'string' && /^[A-Za-z0-9][A-Za-z0-9:_-]{0,119}$/u.test(value)) {
        diagnostic[key] = value;
      }
    }
    if (Number.isSafeInteger(item.errorStatus) && item.errorStatus >= 100 && item.errorStatus <= 599) {
      diagnostic.errorStatus = item.errorStatus;
    }
    result.push(Object.freeze(diagnostic));
  }
  return Object.freeze(result);
}


export function compactResearchStepDiagnostics(result) {
  if (!result || typeof result !== 'object') return null;
  const warnings = Array.isArray(result.warnings)
    ? result.warnings.slice(0, 5).map(compactResearchWarning)
    : [];
  const diagnostics = {
    warnings,
    conversationsChecked: Number.isSafeInteger(result.conversationsChecked) ? result.conversationsChecked : 0,
    conversationsDeferred: Number.isSafeInteger(result.conversationsDeferred) ? result.conversationsDeferred : 0,
    jobIds: compactJobIds(result.jobIds)
  };
  const sourceDiagnostics = compactDiscussionSourceDiagnostics(result.discussionSourceDiagnostics);
  if (sourceDiagnostics !== null) diagnostics.discussionSourceDiagnostics = sourceDiagnostics;
  for (const key of ['initialCommentsDraftFailures', 'initialCommentsFirstPassAccepted', 'initialCommentsFirstPassFailures', 'initialCommentsRepairedAccepted', 'discussionCandidatesDeferred']) {
    if (Number.isSafeInteger(result[key]) && result[key] >= 0) diagnostics[key] = result[key];
  }
  if (typeof result.discussionCandidateDeferredReason === 'string' &&
      /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/u.test(result.discussionCandidateDeferredReason)) {
    diagnostics.discussionCandidateDeferredReason = result.discussionCandidateDeferredReason;
  }
  for (const key of ['initialCommentDraftFailureReasons', 'initialCommentDraftQaFailures']) {
    const value = compactResearchStepCountMap(result[key]);
    if (value !== null) diagnostics[key] = value;
  }
  return Object.freeze(diagnostics);
}

export function aggregateResearchStepDiagnostics(outcomes = []) {
  const diagnostics = (Array.isArray(outcomes) ? outcomes : [])
    .map(outcome => outcome?.diagnostics)
    .filter(value => value && typeof value === 'object' && !Array.isArray(value));
  const aggregate = {};
  for (const key of ['initialCommentsDraftFailures', 'initialCommentsFirstPassAccepted', 'initialCommentsFirstPassFailures', 'initialCommentsRepairedAccepted', 'discussionCandidatesDeferred']) {
    const values = diagnostics.map(item => item[key]).filter(value => Number.isSafeInteger(value) && value >= 0);
    if (values.length) aggregate[key] = values.reduce((total, value) => total + value, 0);
  }
  const deferredReasons = {};
  for (const item of diagnostics) {
    const reason = item.discussionCandidateDeferredReason;
    if (typeof reason !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/u.test(reason)) continue;
    deferredReasons[reason] = (deferredReasons[reason] ?? 0) + 1;
  }
  if (Object.keys(deferredReasons).length) {
    aggregate.discussionCandidateDeferredReasons = Object.freeze(deferredReasons);
  }
  for (const key of ['initialCommentDraftFailureReasons', 'initialCommentDraftQaFailures']) {
    const maps = diagnostics.map(item => item[key]).filter(value => value && typeof value === 'object' && !Array.isArray(value));
    if (!maps.length) continue;
    const totals = {};
    for (const map of maps) {
      for (const [reason, count] of Object.entries(map)) {
        if (!/^[a-z0-9][a-z0-9-]{0,79}$/iu.test(reason) || !Number.isSafeInteger(count) || count < 0) continue;
        totals[reason] = (totals[reason] ?? 0) + count;
      }
    }
    aggregate[key] = Object.freeze(totals);
  }
  const sourceDiagnostics = new Map();
  for (const item of diagnostics) {
    for (const source of item.discussionSourceDiagnostics ?? []) {
      if (source && typeof source.source === 'string') sourceDiagnostics.set(source.source, source);
    }
  }
  if (sourceDiagnostics.size) {
    aggregate.discussionSourceDiagnostics = Object.freeze([...sourceDiagnostics.values()].slice(0, 7));
  }
  return Object.freeze(aggregate);
}
function prioritiseProfileBDiscoverySources(sources, workProfile) {
  if (workProfile !== 'b' || !Array.isArray(sources)) return sources;
  const priority = source => source?.type === 'posts' ? 0
    : source?.type === 'submolt' ? 1
      : source?.type === 'search' ? 2 : 3;
  return sources.map((source, index) => ({ source, index }))
    .sort((left, right) => priority(left.source) - priority(right.source) || left.index - right.index)
    .map(item => item.source);
}

async function loadResearchSelectionContext({ repository, envelope, now, maxAgeHours = DISCUSSION_MAX_AGE_HOURS }) {
  for (const method of ['listResearchRecords', 'getSchedule']) {
    if (typeof repository?.[method] !== 'function') {
      throw new TypeError('research Workflow repository is missing ' + method);
    }
  }

  let recentCommunityHistory = [];
  let candidates = [];
  let candidateScanPending = false;

  const threadReadLane = envelope.subrequestBudgetSnapshot?.lanes?.['research-thread-reads'];
  const freshThreadReadsRemaining = Number.isInteger(threadReadLane?.remaining)
    ? threadReadLane.remaining
    : Number.isInteger(threadReadLane?.used) && Number.isInteger(threadReadLane?.limit)
      ? Math.max(0, threadReadLane.limit - threadReadLane.used) : 3;

  const feedScheduleKey = envelope.workProfile === 'all'
    ? 'feeds' : 'feeds:' + envelope.workProfile;
  const rssFeedIds = DEFAULT_RESEARCH_FEEDS
    .filter(feed => envelope.workProfile === 'a' ? feed.lane === 'rusty_self'
      : envelope.workProfile === 'b' ? feed.lane !== 'rusty_self' : true)
    .map(feed => feed.id);

  let nextDiscussionScan = await repository.getSchedule('discussions');
  let nextDiscussionScanAt = Date.parse(nextDiscussionScan ?? '');
  // A missing schedule must become a durable scan anchor before the first
  // source read. Keeping this timestamp unchanged until aggregation lets a
  // later heartbeat resume the same source checkpoints instead of starting
  // another scan under a new heartbeat ID.
  if (!Number.isFinite(nextDiscussionScanAt) && typeof repository.setSchedule === 'function') {
    nextDiscussionScan = await repository.setSchedule('discussions', now);
    nextDiscussionScanAt = Date.parse(nextDiscussionScan ?? now);
  }
  const discoveryDue = !Number.isFinite(nextDiscussionScanAt) ||
    nextDiscussionScanAt <= Date.parse(now);
  // Profile B's protected discovery scan must not be delayed by a due
  // conversation lookup. Joined conversations also require a fresh thread
  // read, so never schedule them after that lane is exhausted.
  let conversations = [];
  let conversationScanPending = false;
  // Profile B must use its protected fresh-thread allowance for new candidates
  // before paying for a potentially multi-page joined-conversation scan.
  const deferConversationScanForCandidates = envelope.workProfile === 'b' &&
    freshThreadReadsRemaining > 0 && !discoveryDue;
  const loadConversationSelection = async () => {
    if (typeof repository.scanJoinedConversationWorkUnit === 'function') {
      const scan = await repository.scanJoinedConversationWorkUnit({
        now, maxFollowUps: 3, completedWorkUnitKeys: envelope.completedWorkUnitKeys
      });
      if (scan?.status === 'pending' || scan?.status === 'busy') conversationScanPending = true;
      if (scan?.conversation) conversations = [scan.conversation];
      return;
    }
    if (typeof repository.getNextJoinedConversationWorkUnit === 'function') {
      const selected = await repository.getNextJoinedConversationWorkUnit({
        now, maxFollowUps: 3, completedWorkUnitKeys: envelope.completedWorkUnitKeys
      });
      if (selected) conversations = [selected];
    } else if (typeof repository.listDueJoinedConversations === 'function') {
      conversations = await repository.listDueJoinedConversations({
        now, limit: 100, maxFollowUps: 3
      });
    } else {
      conversations = await repository.listResearchRecords({
        kind: 'joined-conversation', limit: 2000
      });
    }
  };
  if (envelope.workProfile !== 'a' && freshThreadReadsRemaining > 0 &&
      !deferConversationScanForCandidates &&
      !(envelope.workProfile === 'b' && discoveryDue)) {
    await loadConversationSelection();
  }
  let conversation = selectNextResearchWorkUnit({
    now, heartbeatId: envelope.heartbeatId, workProfile: envelope.workProfile,
    conversations, candidates: [], completedWorkUnitKeys: envelope.completedWorkUnitKeys
  });
  let discoveryScanId = envelope.heartbeatId;
  let discoverySources = [];
  if (discoveryDue) {
    const canPersistPlan = typeof repository.getResearchRecord === 'function' &&
      typeof repository.saveResearchRecord === 'function' &&
      Number.isFinite(nextDiscussionScanAt);
    if (canPersistPlan) {
      discoveryScanId = 'scan-' + String(nextDiscussionScanAt) + '-' + envelope.workProfile;
      const planId = 'discussion-source-plan:' + discoveryScanId;
      let plan = await repository.getResearchRecord(planId);
      if (!plan) {
        const sources = planDiscussionDiscoverySources({
          now, workProfile: envelope.workProfile, hasSearch: true
        });
        const planRecord = {
          id: planId,
          kind: 'discussion-discovery-plan',
          lane: 'owner_other',
          subjectId: discoveryScanId,
          createdAt: now,
          scanId: discoveryScanId,
          heartbeatId: discoveryScanId,
          workProfile: envelope.workProfile,
          status: 'in-progress',
          sources
        };
        if (typeof repository.createResearchRecordIfAbsent === 'function') {
          const claimed = await repository.createResearchRecordIfAbsent(planRecord);
          plan = claimed?.record ?? null;
        } else {
          plan = await repository.saveResearchRecord(planRecord);
        }
      }
      if (plan?.scanId === discoveryScanId && Array.isArray(plan.sources) &&
          plan.workProfile === envelope.workProfile) {
        discoverySources = prioritiseProfileBDiscoverySources(plan.sources, envelope.workProfile);
      } else {
        throw new Error('persisted discussion discovery plan is incompatible with its schedule anchor and profile');
      }
    } else {
      discoverySources = prioritiseProfileBDiscoverySources(
        planDiscussionDiscoverySources({ now, workProfile: envelope.workProfile, hasSearch: true }),
        envelope.workProfile
      );
    }
  }

  const completedWorkUnitKeys = new Set(envelope.completedWorkUnitKeys ?? []);
  const discoveryFinalizationKey = `discussion-discovery:discussion-discovery:${discoveryScanId}`;
  const discoverySourcesPending = discoverySources.some(source =>
    !completedWorkUnitKeys.has(`discussion-source:${discoveryScanId}:${source.sourceId}`));
  const discoveryStillPending = discoveryDue && (
    discoverySourcesPending || !completedWorkUnitKeys.has(discoveryFinalizationKey)
  );

  // Profile B defers candidate and community-history reads while protected
  // discovery is pending. Once it is complete, use the protected fresh-thread
  // allowance for new discussion candidates even when joined conversations are
  // due. If no candidate is eligible, conversations may use remaining reads;
  // once the lane is exhausted, stop read-dependent work until the next heartbeat.
  const prioritiseFreshDiscussion = envelope.workProfile === 'b' &&
    !discoveryStillPending && freshThreadReadsRemaining > 0;
  const canLoadFreshCandidates = envelope.workProfile !== 'b' ||
    (!discoveryStillPending && freshThreadReadsRemaining > 0);
  if ((!conversation || prioritiseFreshDiscussion) && canLoadFreshCandidates) {
    if (envelope.workProfile === 'b' && typeof repository.listRecentPublicComments === 'function') {
      try {
        const recentComments = await repository.listRecentPublicComments(10);
        recentCommunityHistory = (Array.isArray(recentComments) ? recentComments : [])
          .map(item => typeof item?.submolt === 'string' ? item.submolt.trim() : '')
          .filter(Boolean);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        recentCommunityHistory = [];
      }
    }
    if (envelope.workProfile === 'b' &&
        typeof repository.scanNextDiscussionCandidateWorkUnit === 'function') {
      const scan = await repository.scanNextDiscussionCandidateWorkUnit({
        now, maxAgeHours, limit: 24,
        completedWorkUnitKeys: envelope.completedWorkUnitKeys, recentCommunityHistory
      });
      candidateScanPending = scan?.status === 'pending' || scan?.status === 'busy';
      if (scan?.candidate) candidates = [scan.candidate];
    } else if (typeof repository.getNextDiscussionCandidateWorkUnit === 'function') {
      const candidate = await repository.getNextDiscussionCandidateWorkUnit({
        now, maxAgeHours,
        limit: envelope.workProfile === 'b' ? 24 : 2000,
        completedWorkUnitKeys: envelope.completedWorkUnitKeys, recentCommunityHistory
      });
      if (candidate) candidates = [candidate];
    } else if (typeof repository.listDiscussionCandidateWorkUnits === 'function') {
      candidates = await repository.listDiscussionCandidateWorkUnits({
        limit: envelope.workProfile === 'b' ? 24 : 2000
      });
    } else {
      candidates = await repository.listResearchRecords({
        kind: 'discussion-candidate', limit: envelope.workProfile === 'b' ? 24 : 2000
      });
    }
  }

  if (deferConversationScanForCandidates && candidates.length === 0 && !candidateScanPending) {
    await loadConversationSelection();
    conversation = selectNextResearchWorkUnit({
      now, heartbeatId: envelope.heartbeatId, workProfile: envelope.workProfile,
      conversations, candidates: [], completedWorkUnitKeys: envelope.completedWorkUnitKeys
    });
  }

  // RSS is the lowest-priority research lane. Do not load its cursor or feed
  // schedule while a conversation, saved discussion candidate, or protected
  // discussion-discovery scan is still due.
  let rssFeedDue = false;
  let nextRssFeedId = null;
  if (!conversation && candidates.length === 0 && !conversationScanPending && !candidateScanPending && !discoveryDue && rssFeedIds.length > 0) {
    const nextFeedScan = await repository.getSchedule(feedScheduleKey);
    const feedCursorId = 'feed-scan-cursor:' + envelope.workProfile;
    const feedCursor = typeof repository.getResearchRecord === 'function'
      ? await repository.getResearchRecord(feedCursorId)
      : (await repository.listResearchRecords({
          kind: 'feed-scan-cursor', limit: 50
        })).find(record => record.id === feedCursorId) ?? null;
    rssFeedDue = feedCursor?.status === 'active' ||
      !Number.isFinite(Date.parse(nextFeedScan ?? '')) ||
      Date.parse(nextFeedScan) <= Date.parse(now);
    nextRssFeedId = typeof feedCursor?.nextFeedId === 'string'
      ? feedCursor.nextFeedId : rssFeedIds[0] ?? null;
  }
  return {
    conversations,
    candidates,
    discoveryDue,
    discoveryScanId,
    discoverySources,
    rssFeedIds,
    rssFeedDue,
    nextRssFeedId,
    recentCommunityHistory,
    freshThreadReadsRemaining,
    conversationScanPending,
    candidateScanPending
  };
}

function selectResearchUnit({ envelope, now, context }) {
  return selectNextResearchWorkUnit({
    now,
    heartbeatId: envelope.heartbeatId,
    workProfile: envelope.workProfile,
    conversations: context.conversations,
    candidates: context.candidates,
    discoveryDue: context.discoveryDue,
    discoverySources: context.discoverySources,
    discoveryScanId: context.discoveryScanId ?? envelope.heartbeatId,
    rssFeedIds: context.rssFeedIds ?? [],
    rssFeedDue: context.rssFeedDue === true,
    nextRssFeedId: context.nextRssFeedId ?? null,
    recentCommunityHistory: context.recentCommunityHistory ?? [],
    freshThreadReadsRemaining: context.freshThreadReadsRemaining ?? 3,
    conversationScanPending: context.conversationScanPending === true,
    candidateScanPending: context.candidateScanPending === true,
    completedWorkUnitKeys: envelope.completedWorkUnitKeys
  });
}

/**
 * Execute one bounded research unit with a heartbeat-scoped request budget.
 *
 * The returned envelope is the durable Workflow step output. The caller must
 * persist/return it from step.do before creating the next runtime instance.
 * No public Moltbook write is performed by this coordinator.
 */
export async function runResearchWorkflowUnitStep({
  envelope,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime
} = {}) {
  const current = validateHeartbeatWorkflowEnvelope(envelope);
  const observedAt = validNow(now);

  if (current.stepCount >= HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) {
    return Object.freeze({
      status: 'step-ceiling',
      envelope: current,
      workUnit: current.workUnit,
      result: null
    });
  }
  if (typeof runtimeFactory !== 'function') {
    throw new TypeError('research Workflow runtime factory is required');
  }

  const runtime = runtimeFactory(env, {
    workProfile: current.workProfile,
    budgetScopeId: current.scopeId,
    subrequestBudgetSnapshot: current.subrequestBudgetSnapshot
  });
  if (!runtime || typeof runtime !== 'object' ||
      typeof runtime.getSubrequestBudgetSnapshot !== 'function' ||
      typeof runtime.ports?.research?.runCycle !== 'function') {
    throw new TypeError('research Workflow runtime is missing its budget snapshot or research port');
  }

  let selectionContext = null;
  const workUnit = current.workUnit ?? await (async () => {
    selectionContext = await loadResearchSelectionContext({
      repository: runtime.researchRepository,
      envelope: current,
      now: observedAt
    });
    return selectResearchUnit({ envelope: current, now: observedAt, context: selectionContext });
  })();
  const budgetBeforeExecution = runtime.getSubrequestBudgetSnapshot();

  if (!workUnit) {
    const completed = advanceHeartbeatWorkflowEnvelope(current, {
      phase: 'complete',
      workUnit: null,
      subrequestBudgetSnapshot: budgetBeforeExecution
    });
    return Object.freeze({
      status: 'complete',
      envelope: completed,
      workUnit: null,
      result: null
    });
  }

  const phase = PHASE_BY_WORK_UNIT[workUnit.kind];
  if (!phase) throw new TypeError('unsupported research Workflow work unit');

  const activeEnvelope = current.workUnit
    ? current
    : createHeartbeatWorkflowEnvelope({
        ...current,
        phase,
        workUnit
      });

  const result = await runtime.ports.research.runCycle({
    now: observedAt,
    workProfile: current.workProfile,
    workUnit,
    heartbeatId: current.heartbeatId,
    getSubrequestBudgetSnapshot: runtime.getSubrequestBudgetSnapshot
  });
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new TypeError('research Workflow work unit returned no summary');
  }

  const budgetAfterExecution = result.subrequestBudgetSnapshot ??
    runtime.getSubrequestBudgetSnapshot();
  const completed = result.workUnit?.completed === true;
  const deferredDiscussionCandidate = result.workUnit?.deferred === true;
  let nextWorkUnit = workUnit;
  let nextPhase = phase;
  const deferredDiscoveryScanId = result.workUnit?.deferredDiscoveryScanId;
  const deferredRssFeedId = result.workUnit?.deferredRssFeedId;
  if (deferredDiscussionCandidate &&
      (!completed || workUnit.kind !== 'discussion-candidate' ||
       result.workUnit.kind !== workUnit.kind || result.workUnit.recordId !== workUnit.recordId ||
       typeof result.workUnit.deferredReason !== 'string' ||
       !/^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/u.test(result.workUnit.deferredReason))) {
    throw new TypeError('deferred discussion candidate marker must match a completed candidate work unit');
  }
  if (deferredRssFeedId !== undefined &&
      (!completed || workUnit.kind !== 'rss-feed' ||
       typeof deferredRssFeedId !== 'string' || !/^[A-Za-z0-9:_-]{1,80}$/u.test(deferredRssFeedId) ||
       workUnit.recordId !== current.workProfile + ':' + deferredRssFeedId)) {
    throw new TypeError('deferred RSS feed marker must match a completed RSS work unit');
  }
  if (deferredDiscoveryScanId !== undefined &&
      (!completed || workUnit.kind !== 'discussion-source' ||
       typeof deferredDiscoveryScanId !== 'string' || !deferredDiscoveryScanId.trim() ||
       deferredDiscoveryScanId.length > 128 || /[^A-Za-z0-9:_-]/u.test(deferredDiscoveryScanId) ||
       !workUnit.recordId.startsWith(deferredDiscoveryScanId + ':'))) {
    throw new TypeError('deferred discovery scan marker must match a completed discussion source unit');
  }
  if (completed) {
    const completedKey = workUnit.kind + ':' + workUnit.recordId;
    const selectionEnvelope = Object.freeze({
      ...current,
      completedWorkUnitKeys: [...current.completedWorkUnitKeys, completedKey],
      // Continuation selection must see the budget consumed by this unit.
      // A stale snapshot can schedule a fourth protected read and consume the
      // optional lane before a due RSS feed gets its reserved turn.
      subrequestBudgetSnapshot: budgetAfterExecution
    });
    if (deferredDiscoveryScanId !== undefined) {
      // The protected search reserve could not be met. End this heartbeat's
      // research phase without finalising the schedule-anchored scan; the next
      // natural heartbeat will re-evaluate its budget and retry the scan.
      nextWorkUnit = null;
      nextPhase = 'complete';
    } else if (deferredRssFeedId !== undefined) {
      // The feed cursor is durably saved at the same feed. End research for
      // this wake so an exhausted lane cannot spin or mark later feeds checked;
      // the next natural heartbeat will retry the same feed with a fresh budget.
      nextWorkUnit = null;
      nextPhase = 'complete';
    } else if (deferredDiscussionCandidate) {
      // A no-progress candidate has a durable bounded retry. End research for
      // this wake so an unavailable reader/writer cannot spin through candidates;
      // the next natural heartbeat can select other eligible work.
      nextWorkUnit = null;
      nextPhase = 'complete';
    } else {
      // Reuse the selection projection for conversation/candidate completion.
      // Discovery can create new candidates, so only that unit requires a fresh
      // projection before selecting its continuation.
      if (!selectionContext || ['discussion-discovery', 'discussion-candidate', 'conversation', 'rss-feed'].includes(workUnit.kind)) {
        selectionContext = await loadResearchSelectionContext({
          repository: runtime.researchRepository,
          envelope: selectionEnvelope,
          now: observedAt
        });
      }
      nextWorkUnit = selectResearchUnit({
        envelope: selectionEnvelope,
        now: observedAt,
        context: selectionContext
      });
      nextPhase = nextWorkUnit ? PHASE_BY_WORK_UNIT[nextWorkUnit.kind] : 'complete';
    }
  }
  const nextEnvelope = advanceHeartbeatWorkflowEnvelope(activeEnvelope, {
    phase: nextPhase,
    workUnit: completed ? nextWorkUnit : workUnit,
    completedWorkUnit: completed,
    subrequestBudgetSnapshot: budgetAfterExecution
  });

  return Object.freeze({
    status: deferredRssFeedId !== undefined || deferredDiscussionCandidate ||
      deferredDiscoveryScanId !== undefined
      ? 'deferred' : completed ? 'completed' : 'incomplete',
    envelope: nextEnvelope,
    workUnit,
    nextWorkUnit: completed ? nextWorkUnit : workUnit,
    result
  });
}


/**
 * Run a durable sequence of one-unit Workflow steps. Each step returns a
 * compact status/envelope checkpoint plus bounded, sanitised diagnostics; the
 * full research summary stays out of Workflow output. An incomplete unit stops
 * the loop so it is carried forward rather than retried in the same heartbeat.
 */
export async function runResearchWorkflowLoop({
  step,
  envelope,
  env,
  now,
  runtimeFactory = createRustyWorkerRuntime,
  maxSteps = HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat
} = {}) {
  let current = validateHeartbeatWorkflowEnvelope(envelope);
  if (!step || typeof step.do !== 'function') {
    throw new TypeError('research Workflow loop requires a durable step.do function');
  }
  if (!Number.isInteger(maxSteps) || maxSteps < 1 ||
      maxSteps > HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) {
    throw new RangeError('research Workflow loop maxSteps must be between 1 and the heartbeat step ceiling');
  }
  if (current.stepCount >= HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) {
    return Object.freeze({
      status: 'step-ceiling',
      envelope: current,
      executedSteps: 0,
      outcomes: []
    });
  }

  const outcomes = [];
  let status = current.phase === 'complete' ? 'complete' : 'step-limit';
  while (current.phase !== 'complete' &&
      current.stepCount < HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat &&
      outcomes.length < maxSteps) {
    const stepName = getHeartbeatWorkflowStepName(current);
    const persisted = await step.do(stepName, getHeartbeatWorkflowStepOptions(), async () => {
      const outcome = await runResearchWorkflowUnitStep({
        envelope: current,
        env,
        now,
        runtimeFactory
      });
      return {
        status: outcome.status,
        envelope: outcome.envelope,
        workUnit: outcome.workUnit,
        nextWorkUnit: outcome.nextWorkUnit ?? null,
        diagnostics: compactResearchStepDiagnostics(outcome.result)
      };
    });
    if (!persisted || typeof persisted !== 'object' ||
        typeof persisted.status !== 'string' || !persisted.envelope) {
      throw new TypeError('durable research Workflow step returned an invalid checkpoint');
    }
    current = validateHeartbeatWorkflowEnvelope(persisted.envelope);
    outcomes.push(Object.freeze({
      stepName,
      status: persisted.status,
      workUnitKind: persisted.workUnit?.kind ?? null,
      workUnitRecordId: persisted.workUnit?.recordId ?? null,
      nextWorkUnitKind: persisted.nextWorkUnit?.kind ?? null,
      stepCount: current.stepCount,
      diagnostics: persisted.diagnostics ?? null
    }));

    if (persisted.status !== 'completed') {
      status = persisted.status;
      break;
    }
    status = current.phase === 'complete' ? 'complete' : 'in-progress';
  }

  if (current.phase === 'complete' && status !== 'deferred') status = 'complete';
  else if (current.stepCount >= HEARTBEAT_WORKFLOW_LIMITS.maxWorkStepsPerHeartbeat) status = 'step-ceiling';
  else if (outcomes.length >= maxSteps) status = 'step-limit';

  return Object.freeze({
    status,
    envelope: current,
    executedSteps: outcomes.length,
    outcomes: Object.freeze(outcomes)
  });
}
