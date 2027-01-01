import {
  ERROR_CODE_CATALOGUE,
  GENUINE_ERROR_EVENT_TYPES,
  CONDITIONAL_ERROR_EVENT_TYPES,
  safeErrorSourceCode,
  safeErrorSourceCodeFromError,
  safeErrorSourceFrameFromError
} from './error-catalogue.js';

export {
  ERROR_CODE_CATALOGUE,
  GENUINE_ERROR_EVENT_TYPES,
  CONDITIONAL_ERROR_EVENT_TYPES,
  safeErrorSourceCode,
  safeErrorSourceCodeFromError,
  safeErrorSourceFrameFromError
};

const STATUS_TEXT = Object.freeze({
  'in-progress': 'Rusty is still working. This heartbeat is not finished yet.',
  completed: 'Rusty finished this heartbeat.',
  'completed-with-holds': 'Rusty finished the available work, but one or more items are on hold and still need checking.',
  paused: 'This heartbeat step is held for checking; Rusty remains online.',
  held: 'Rusty stopped this heartbeat safely because something needs checking.',
  failed: 'This heartbeat failed. Do not treat it as successful.',
  'allowance-exhausted': 'Rusty has run out of a Cloudflare Free daily resource allowance. It resets at 00:00 UTC.'
});

function validTime(value, name) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${name} must be a valid date`);
  return new Date(ms).toISOString();
}

function nextUtcMidnight(value) {
  const current = new Date(Date.parse(validTime(value, 'allowance lock time')));
  return new Date(Date.UTC(
    current.getUTCFullYear(), current.getUTCMonth(), current.getUTCDate() + 1, 0, 0, 0, 0
  )).toISOString();
}

function remainingTimeText(resetAt, now) {
  const minutesLeft = Math.max(0, Math.ceil((Date.parse(resetAt) - Date.parse(validTime(now, 'report time'))) / 60_000));
  if (minutesLeft === 0) return 'less than a minute';
  const hours = Math.floor(minutesLeft / 60);
  const minutes = minutesLeft % 60;
  return [
    hours ? `${hours} ${hours === 1 ? 'hour' : 'hours'}` : null,
    minutes ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}` : null
  ].filter(Boolean).join(' ');
}

function normalizeDailyActivity(value, updatedAt) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const normalize = (item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
    const limit = Number(item.limit ?? item.dailyLimit);
    if (!Number.isFinite(limit) || limit <= 0) return null;
    if (item.status === 'unavailable' || item.used === null || item.committed === null) {
      return { used: null, limit: Math.floor(limit), remaining: null, status: 'unavailable' };
    }
    const used = Number(item.used ?? item.committed);
    if (!Number.isFinite(used) || used < 0) return null;
    const wholeUsed = Math.floor(used);
    const wholeLimit = Math.floor(limit);
    const remainingValue = item.remaining;
    const remaining = remainingValue !== undefined && remainingValue !== null &&
      Number.isFinite(Number(remainingValue))
      ? Math.max(0, Math.floor(Number(remainingValue))) : Math.max(0, wholeLimit - wholeUsed);
    const visibleValue = item.publiclyVisible ?? item.publiclyVerified;
    const publiclyVisible = visibleValue !== undefined && visibleValue !== null &&
      Number.isFinite(Number(visibleValue)) ? Math.max(0, Math.floor(Number(visibleValue))) : null;
    const unverifiedValue = item.unverified;
    const unverified = unverifiedValue !== undefined && unverifiedValue !== null &&
      Number.isFinite(Number(unverifiedValue)) ? Math.max(0, Math.floor(Number(unverifiedValue))) : 0;
    const heldOrInvisibleValue = item.heldOrInvisible;
    const heldOrInvisible = heldOrInvisibleValue !== undefined && heldOrInvisibleValue !== null &&
      Number.isFinite(Number(heldOrInvisibleValue)) ? Math.max(0, Math.floor(Number(heldOrInvisibleValue))) : 0;
    return {
      used: wholeUsed,
      limit: wholeLimit,
      remaining,
      ...(publiclyVisible !== null ? { publiclyVisible } : {}),
      ...(unverified > 0 ? { unverified } : {}),
      ...(heldOrInvisible > 0 ? { heldOrInvisible } : {})
    };
  };
  const activity = {
    originalPosts: normalize(value.originalPosts),
    communityComments: normalize(value.communityComments),
    joinedDiscussionComments: normalize(value.joinedDiscussionComments),
    notificationReplies: normalize(value.notificationReplies),
    combinedCommentReplies: normalize(value.combinedCommentReplies)
  };
  if (!Object.values(activity).some(Boolean)) return null;
  const exhausted = Object.values(activity).some(item => item && item.remaining === 0);
  return {
    ...activity,
    ...(exhausted ? {
      resetAt: value.resetAt ? validTime(value.resetAt, 'daily activity reset time') : nextUtcMidnight(updatedAt)
    } : {})
  };
}

function summarizeDailyCommentCapacity(activity) {
  if (!activity) return null;
  const buckets = ['communityComments', 'joinedDiscussionComments', 'notificationReplies', 'combinedCommentReplies'];
  const exhaustedBuckets = buckets.filter(key => activity[key]?.remaining === 0);
  if (!exhaustedBuckets.length) return { status: 'NOT EXHAUSTED', exhaustedBuckets: [], note: 'No daily comment/reply allowance was exhausted.' };
  const verificationBuckets = activity.combinedCommentReplies?.remaining === 0
    ? ['combinedCommentReplies']
    : exhaustedBuckets.filter(key => key !== 'combinedCommentReplies');
  const hasHeldOrInvisible = verificationBuckets.some(key => (activity[key]?.heldOrInvisible ?? 0) > 0);
  const allPubliclyVisible = verificationBuckets.length > 0 && verificationBuckets.every(key =>
    activity[key]?.publiclyVisible !== undefined &&
    activity[key].publiclyVisible >= activity[key].used &&
    (activity[key].heldOrInvisible ?? 0) === 0
  );
  const publiclyVisibleCount = verificationBuckets.every(key => activity[key]?.publiclyVisible !== undefined)
    ? verificationBuckets.reduce((total, key) => total + activity[key].publiclyVisible, 0) : null;
  const unverified = verificationBuckets.reduce((total, key) => total + (activity[key]?.unverified ?? 0), 0);
  const heldOrInvisible = verificationBuckets.reduce((total, key) => total + (activity[key]?.heldOrInvisible ?? 0), 0);
  return {
    status: hasHeldOrInvisible ? 'FAIL' : unverified > 0 ? 'NOT VERIFIED'
      : allPubliclyVisible ? 'PASS' : 'NOT VERIFIED',
    exhaustedBuckets, verificationBuckets, publiclyVisibleCount, unverified, heldOrInvisible,
    note: 'A full daily allowance is normal capacity use, not a failure by itself. It is safe to PASS only when every counted action is publicly visible, has the rendered green Verified badge, and no actions remain held or uncertain. Visible-but-unverified actions keep their slots and block PASS.'
  };
}

function dailyActivityLines(report) {
  const activity = report.dailyActivity;
  if (!activity) return [];
  const entries = [
    ['Original post slots', activity.originalPosts],
    ['Ordinary community comments', activity.communityComments],
    ['Joined-discussion comments', activity.joinedDiscussionComments],
    ['Notification replies', activity.notificationReplies],
    ['Shared comment/reply allowance', activity.combinedCommentReplies]
  ].filter(([, item]) => item);
  if (!entries.length) return [];
  const postsFull = activity.originalPosts?.remaining === 0;
  const communityFull = activity.communityComments?.remaining === 0;
  const anyFull = entries.some(([, item]) => item.remaining === 0);
  const lines = ['', 'DAILY ACTIVITY'];
  if (postsFull && communityFull) {
    lines.push(`Rusty has used all ${activity.originalPosts.limit} original post slots and all ${activity.communityComments.limit} ordinary community-comment slots for today.`);
  } else {
    if (postsFull) lines.push(`Rusty has used all ${activity.originalPosts.limit} original post slots for today.`);
    if (communityFull) lines.push(`Rusty has used all ${activity.communityComments.limit} ordinary community-comment slots for today.`);
  }
  if (activity.combinedCommentReplies?.remaining === 0) {
    lines.push(`The shared daily ceiling of ${activity.combinedCommentReplies.limit} comment/reply actions across ordinary comments, joined discussions and notification replies has been reached.`);
  }
  for (const [label, item] of entries) {
    if (item.status === 'unavailable' || item.used === null) {
      lines.push(`- ${label}: NOT AVAILABLE; the durable daily count could not be read safely.`);
      continue;
    }
    if (item.publiclyVisible !== undefined || item.unverified > 0 || item.heldOrInvisible > 0) {
      lines.push(`- ${label}: ${item.publiclyVisible ?? 'not confirmed'} publicly visible; ${item.unverified ?? 0} visible without green badge; ${item.heldOrInvisible ?? 0} pending/uncertain; ${item.remaining} remaining (${item.used}/${item.limit} settled).`);
    } else {
      const suffix = item.remaining > 0 ? ` (${item.remaining} left)` : ' (daily limit reached)';
      lines.push(`- ${label}: ${item.used}/${item.limit} used${suffix}.`);
    }
  }
  if (anyFull) {
    const resetAt = activity.resetAt ? validTime(activity.resetAt, 'daily activity reset time') : nextUtcMidnight(report.updatedAt);
    lines.push(`These daily limits reset at ${resetAt.slice(11, 16)} UTC (in ${remainingTimeText(resetAt, report.updatedAt)}).`);
    lines.push('This is normal daily capacity being used up, not a Cloudflare outage or a failure by itself. It only counts as a failure if the allowance was spent on held or not-publicly-visible actions. A visible item does not fail because its green badge is absent. Other work can continue where its own allowance permits.');
  }
  return lines;
}

function cleanLine(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function describeDeferredReason(reason) {
  const descriptions = {
    'shared-comment-reply-daily-limit': 'The shared daily comment/reply allowance has been used up.',
    'notification-reply-daily-limit': 'The daily notification-reply allowance has been used up.'
  };
  return descriptions[reason] ?? 'This work was deferred; the recorded reason code is shown for diagnosis.';
}

function countEvents(events, predicate) {
  return events.filter(predicate).length;
}

function actionEventGroups(events) {
  const groups = new Map();
  for (const event of events) {
    const details = event.details ?? {};
    const actionId = details.actionId ?? details.intentId ?? details.publicActionId ??
      details.jobId ?? details.remoteId;
    const key = typeof actionId === 'string' && actionId.trim()
      ? 'action:' + actionId.trim()
      : 'event:' + String(event.id ?? groups.size);
    const group = groups.get(key) ?? [];
    group.push(event);
    groups.set(key, group);
  }
  return [...groups.values()];
}

function countUniqueActionGroups(events, predicate) {
  return actionEventGroups(events).filter(predicate).length;
}

function countUniqueActions(events, predicate) {
  return countUniqueActionGroups(events, group => group.some(predicate));
}

function countHeldItems(events, status) {
  const heldKeys = new Set();
  const actionKey = event => {
    const details = event.details ?? {};
    const id = details.actionId ?? details.intentId ?? details.publicActionId ??
      details.jobId ?? details.remoteId;
    return typeof id === 'string' && id.trim() ? 'action:' + id.trim() : null;
  };
  const actionRequiresBadge = event =>
    ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
      .includes(event.details?.actionKind ?? event.details?.jobKind);
  const verificationConfirmed = event => hasCompleteRenderedPublicProof(
    event.details, event.details?.actionKind ?? event.details?.jobKind
  );
  const isPubliclyVisible = event => {
    if (!['public-action-attempted', 'public-action-confirmed', 'public-action-held',
      'public-action-readback-updated'].includes(event.type)) return false;
    const details = event.details ?? {};
    if (!hasExactPublicListing(details, details.actionKind ?? details.jobKind)) return false;
    return details.publicReadbackVisible === true || details.visible === true ||
      ['visible', 'visible-unverified'].includes(details.publicReadbackStatus) ||
      ['visible', 'visible-unverified'].includes(details.readbackStatus) ||
      details.confirmed === true || details.resolution === 'visible';
  };
  const verifiedActionKeys = new Set(events.filter(verificationConfirmed).map(actionKey).filter(Boolean));
  const visibleActionKeys = new Set(events.filter(isPubliclyVisible).map(actionKey).filter(Boolean));
  for (const event of events) {
    const details = event.details ?? {};
    const key = actionKey(event);
    const publiclyVisible = isPubliclyVisible(event) ||
      (key !== null && visibleActionKeys.has(key));
    const unverifiedPublicAction = actionRequiresBadge(event) &&
      ['public-action-attempted', 'public-action-confirmed', 'public-action-held',
        'public-action-readback-updated'].includes(event.type) &&
      !verificationConfirmed(event) && !(key !== null && verifiedActionKeys.has(key));
    const isHeld = unverifiedPublicAction || (!publiclyVisible && (
      ['public-action-held', 'public-action-readback-updated', 'work-item-held'].includes(event.type) ||
      details.held === true ||
      details.status === 'held' ||
      details.state === 'held' ||
      details.jobState === 'held' ||
      details.job?.state === 'held' ||
      details.status === 'paused' ||
      details.state === 'paused' ||
      details.jobState === 'paused' ||
      details.job?.state === 'paused'
    ));
    if (!isHeld) continue;
    const heldKey = details.jobId ?? details.job?.id ?? details.actionId ?? details.intentId ??
      details.reservationId ?? details.remoteId ?? event.id ?? ('anonymous-held-' + heldKeys.size);
    heldKeys.add(String(heldKey));
  }
  if (heldKeys.size === 0 && ['held', 'paused'].includes(status)) {
    heldKeys.add('heartbeat-final-status');
  }
  return heldKeys.size;
}

function isNotificationWarningEvent(event) {
  return event.type === 'research-warning' && /^Notification check warning:/iu.test(event.description ?? '');
}

function sumEventDetail(events, type, key) {
  return events.reduce((total, event) => {
    if (event.type !== type) return total;
    const value = Number(event.details?.[key]);
    return total + (Number.isFinite(value) && value > 0 ? value : 0);
  }, 0);
}

function maxEventDetail(events, type, key) {
  return events.reduce((maximum, event) => {
    if (event.type !== type) return maximum;
    const value = Number(event.details?.[key]);
    return Number.isFinite(value) && value > maximum ? value : maximum;
  }, 0);
}

function countTrueEventDetail(events, type, key) {
  return countEvents(events, event => event.type === type && event.details?.[key] === true);
}

function sumNotificationDiagnosticDetail(events, key) {
  return events.reduce((total, event) => {
    if (event.type !== 'notification-inbox-checked' ||
        !Array.isArray(event.details?.homeActivityPostDiagnostics)) return total;
    return total + event.details.homeActivityPostDiagnostics.reduce((sum, item) => {
      const value = Number(item?.[key]);
      return sum + (Number.isFinite(value) && value > 0 ? value : 0);
    }, 0);
  }, 0);
}

function buildSocialPulse(events) {
  const inboxChecks = events.filter(event => event.type === 'notification-inbox-checked');
  const inboxUnavailable = events.some(event => event.type === 'notification-inbox-unavailable');
  const incomplete = inboxChecks.some(event =>
    event.details?.available === false ||
    event.details?.notificationInboxReadFailed === true ||
    event.details?.notificationPagesRemaining === true ||
    event.details?.postsRemainingInPage === true ||
    event.details?.commentPagesRemaining === true ||
    event.details?.paginationCursorUnavailable === true
  );
  const status = inboxUnavailable ? 'unavailable'
    : inboxChecks.length === 0 ? 'not-checked'
      : incomplete ? 'partial' : 'checked';
  const confirmedReplies = new Set(events
    .filter(event => event.type === 'notification-reply-confirmed')
    .map(event => event.details?.notificationId)
    .filter(value => typeof value === 'string'));
  const replyAttempts = new Map();
  for (const event of events) {
    if (!['public-action-attempted', 'public-action-held'].includes(event.type) ||
        event.details?.actionKind !== 'notification-reply' ||
        typeof event.details?.notificationId !== 'string') continue;
    replyAttempts.set(event.details.notificationId,
      event.type === 'public-action-held' ? 'Reply held; public visibility was not confirmed.'
        : 'Reply attempted; public visibility was not confirmed.');
  }
  const socialEvents = events
    .filter(event => ['notification-seen', 'notification-retired'].includes(event.type))
    .map(event => {
      const details = event.details ?? {};
      const notificationId = typeof details.notificationId === 'string' ? details.notificationId : null;
      const retired = event.type === 'notification-retired';
      const category = typeof details.category === 'string' ? details.category : null;
      const type = retired && category === 'follow' ? 'new follower'
        : retired && category === 'reaction' ? 'reaction'
          : typeof details.eventType === 'string' ? details.eventType
            : category ?? 'comment/reply';
      const replyStatus = retired ? 'No reply was needed.'
        : notificationId && confirmedReplies.has(notificationId) ? 'Reply confirmed visible on Moltbook.'
          : notificationId && replyAttempts.has(notificationId) ? replyAttempts.get(notificationId)
            : 'No confirmed reply recorded in this heartbeat.';
      const rawContent = typeof details.content === 'string' ? details.content : null;
      const safeContent = rawContent
        ?.replace(/\bBearer\s+[A-Za-z0-9._~+/-]+/giu, 'Bearer [redacted]')
        .replace(/\bmoltbook_[A-Za-z0-9._-]{16,}/giu, '[redacted-token]') ?? null;
      return {
        eventId: event.id,
        heartbeatId: event.heartbeatId,
        observedAt: event.at,
        at: event.at,
        type,
        category,
        notificationId,
        authorName: typeof details.authorName === 'string' ? details.authorName : null,
        actorId: details.actorId === null || details.actorId === undefined ? null : String(details.actorId),
        content: safeContent?.slice(0, 1000) ?? null,
        contentTruncated: (rawContent?.length ?? 0) > 1000,
        receivedAt: typeof details.receivedAt === 'string' ? details.receivedAt : event.at,
        postId: typeof details.postId === 'string' ? details.postId : null,
        commentId: typeof details.commentId === 'string' ? details.commentId : null,
        parentCommentId: typeof details.parentCommentId === 'string' ? details.parentCommentId : null,
        replyStatus,
        evidence: 'saved public Moltbook notification'
      };
    });
  const repeatActorCounts = new Map();
  const repeatDisplayNameCounts = new Map();
  for (const item of socialEvents) {
    if (item.actorId) {
      const existing = repeatActorCounts.get(item.actorId) ?? {
        actorName: item.authorName ?? item.actorId, actorId: item.actorId, interactions: 0
      };
      existing.interactions += 1;
      repeatActorCounts.set(item.actorId, existing);
    } else if (item.authorName) {
      const key = item.authorName.trim().toLowerCase();
      const existing = repeatDisplayNameCounts.get(key) ?? { actorName: item.authorName, interactions: 0 };
      existing.interactions += 1;
      repeatDisplayNameCounts.set(key, existing);
    }
  }
  const repeatActorsThisHeartbeat = [...repeatActorCounts.values()]
    .filter(item => item.interactions > 1);
  const repeatDisplayNamesUnverified = [...repeatDisplayNameCounts.values()]
    .filter(item => item.interactions > 1);
  const newFollowers = socialEvents
    .filter(item => item.type === 'new follower' && (item.authorName || item.actorId))
    .map(item => ({
      actorName: item.authorName, actorId: item.actorId,
      identityVerified: Boolean(item.actorId), at: item.receivedAt, notificationId: item.notificationId
    }));
  const pendingCount = Math.max(0, ...inboxChecks.map(event =>
    Number.isFinite(Number(event.details?.pendingNotificationRecordsLoaded))
      ? Number(event.details.pendingNotificationRecordsLoaded) : 0));
  const unclassifiedNotificationsHeld = Math.max(0, ...inboxChecks.map(event =>
    Number.isFinite(Number(event.details?.unclassifiedNotificationsHeld))
      ? Number(event.details.unclassifiedNotificationsHeld) : 0));
  const unclassifiedNotificationTypes = [...new Set(inboxChecks.flatMap(event =>
    Array.isArray(event.details?.unclassifiedNotificationTypes) ? event.details.unclassifiedNotificationTypes : []
  ).filter(value => typeof value === 'string' && value))].slice(0, 10);
  return {
    status,
    inboxChecks: inboxChecks.length,
    events: socialEvents,
    repeatActorsThisHeartbeat,
    repeatDisplayNamesUnverified,
    newFollowers,
    pendingCount,
    unclassifiedNotificationsHeld,
    unclassifiedNotificationTypes,
    unavailable: [
      'Who upvoted Rusty’s posts or comments: voter identities are not supplied by the current public readback.',
      'A complete named follower list: the current public readback does not provide one.',
      'Follower and upvote count changes: this heartbeat has no paired independent public-watchdog snapshot.',
      'Older saved pending notification text: this report currently shows the pending count, not each saved message.'
    ],
    relationshipNote: 'Repeat interactions are treated as the same account only when a stable public account ID matches. Repeated display names without an ID are unverified. Cross-heartbeat relationship history is not yet available.'
  };
}


function workflowActionHistoryEvents(event) {
  const history = event.details?.workflowSummary?.publicActionEvidenceHistory;
  if (!Array.isArray(history)) return [];
  return history.slice(0, 12).map((item, index) => ({
    id: `${event.id}:workflow-action-history:${index}`,
    heartbeatId: event.heartbeatId,
    at: typeof item.readbackAt === 'string' ? item.readbackAt : event.at,
    type: item.readbackOnlyRecovery === true ? 'public-action-readback-updated'
      : item.attempted === true ? 'public-action-attempted' : 'public-action-held',
    description: typeof item.description === 'string' ? item.description
      : 'A Workflow public action was recorded with durable readback evidence.',
    details: {
      ...item,
      actionId: item.actionId ?? item.jobId,
      jobId: item.jobId,
      actionKind: item.actionKind,
      attempted: item.attempted === true,
      readbackOnlyRecovery: item.readbackOnlyRecovery === true,
      publicReadbackStatus: item.publicReadbackStatus ?? item.publicActionReadbackStatus,
      publicReadbackVisible: item.publicReadbackVisible === true,
      publicVerificationStatus: item.publicVerificationStatus,
      verificationStatus: item.challengeVerificationStatus,
      renderedVerificationStatus: item.renderedVerificationStatus,
      renderedBadgeEvidence: item.renderedBadgeEvidence,
      remoteId: item.remoteId,
      verificationRequired: item.verificationRequired === true
    }
  }));
}

const RENDERED_COMMENT_READBACK_SOURCES = new Set([
  'anonymous-public-thread-comments+rendered-public-post-page',
  'anonymous-public-thread-comments-retry+rendered-public-post-page',
  'anonymous-public-agent-comments+rendered-public-post-page',
  'authenticated-thread-comments+rendered-public-post-page',
  'public-thread-comments-fallback+rendered-public-post-page',
  'public-agent-profile-comments+rendered-public-post-page',
  'agent-profile-comments+rendered-public-post-page'
]);
const RENDERED_POST_PROFILE_SOURCES = new Set([
  'anonymous-rendered-public-profile-posts-tab-and-api',
  'rendered-public-profile-posts-tab-and-api'
]);

// Keep report-level verification as strict as action finalisation: a badge
// alone is not enough without the corresponding public listing evidence.
function hasExactPublicListing(details, actionKind) {
  const evidence = details?.publicReadbackEvidence ?? details ?? {};
  // Exact rendered presence in the public profile posts tab establishes
  // publication. Green-badge verification is separate metadata; API-only
  // profile data is not proof that the user can see the post.
  if (actionKind === 'post') {
    return evidence.profileListed === true && evidence.renderedListed === true &&
      RENDERED_POST_PROFILE_SOURCES.has(evidence.profileReadbackSource);
  }
  if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(actionKind)) {
    const exactRenderedCard = evidence.renderedBadgeEvidence?.found === true &&
      typeof evidence.remoteId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/u.test(evidence.remoteId) &&
      evidence.renderedBadgeEvidence.commentId === evidence.remoteId;
    return evidence.threadListed === true ||
      (evidence.profileListed === true && evidence.parentRelationConfirmed === true) ||
      exactRenderedCard;
  }
  if (actionKind === 'follow-agent') {
    return evidence.followingListed === true || evidence.following === true;
  }
  return false;
}

function hasCompleteRenderedPublicProof(details, actionKind) {
  const badge = details?.renderedBadgeEvidence;
  if (details?.publicVerificationStatus !== 'verified' ||
      details?.renderedVerificationStatus !== 'verified' ||
      badge?.found !== true || badge?.verified !== true) return false;
  if (actionKind === 'post') {
    return details.profileListed === true && details.renderedListed === true &&
      RENDERED_POST_PROFILE_SOURCES.has(details.profileReadbackSource);
  }
  if (['ordinary-comment', 'notification-reply', 'thread-participation'].includes(actionKind)) {
    const listed = details.threadListed === true ||
      (details.profileListed === true && details.parentRelationConfirmed === true);
    const exactCommentId = typeof details.remoteId === 'string' &&
      /^[A-Za-z0-9_-]{1,128}$/u.test(details.remoteId) &&
      badge.commentId === details.remoteId;
    return listed && exactCommentId &&
      RENDERED_COMMENT_READBACK_SOURCES.has(details.readbackSource);
  }
  return false;
}

function buildScheduledWakeSummaries(events) {
  const bySlot = new Map();
  const isCommentAction = (event) => ['ordinary-comment', 'thread-participation', 'notification-reply']
    .includes(event.details?.actionKind ?? event.details?.jobKind);
  const requiresPublicVerification = (event) => event.details?.actionKind === 'post' ||
    event.details?.jobKind === 'post' || isCommentAction(event);
  const isFollowAction = (event) =>
    (event.details?.actionKind ?? event.details?.jobKind) === 'follow-agent';
  const publicVisible = (event) => {
    const details = event.details ?? {};
    const kind = details.actionKind ?? details.jobKind;
    if (!hasExactPublicListing(details, kind)) return false;
    return details.publicReadbackVisible === true ||
      ['visible', 'visible-unverified'].includes(details.publicReadbackStatus) ||
      details.visible === true || details.confirmed === true ||
      details.resolution === 'visible' || event.type === 'public-action-confirmed';
  };
  const verificationConfirmed = (event) => hasCompleteRenderedPublicProof(
    event.details, event.details?.actionKind ?? event.details?.jobKind
  );
  const confirmed = (event) => isFollowAction(event)
    ? publicVisible(event)
    : requiresPublicVerification(event) && publicVisible(event) && verificationConfirmed(event);
  const expandedEvents = [];
  for (const event of events) {
    expandedEvents.push(event);
    const nestedActionEvents = [
      ...(event.details?.publicActionEvent && typeof event.details.publicActionEvent === 'object' &&
          !Array.isArray(event.details.publicActionEvent) ? [event.details.publicActionEvent] : []),
      ...(Array.isArray(event.details?.publicActionEvents)
        ? event.details.publicActionEvents.filter(item => item && typeof item === 'object' && !Array.isArray(item))
        : []),
      ...workflowActionHistoryEvents(event)
    ];
    for (const nested of nestedActionEvents) {
      expandedEvents.push({
        ...nested,
        details: {
          ...(nested.details ?? {}),
          wakeSlot: nested.details?.wakeSlot ?? event.details?.wakeSlot,
          workerRunId: nested.details?.workerRunId ?? event.details?.workerRunId
        }
      });
    }
  }
  for (const event of expandedEvents) {
    const slot = event.details?.wakeSlot;
    if (typeof slot !== 'string' || !Number.isFinite(Date.parse(slot))) continue;
    let wake = bySlot.get(slot);
    if (!wake) {
      wake = {
        wakeSlot: new Date(Date.parse(slot)).toISOString(),
        workerRunIds: [],
        workerSteps: 0,
        workflowRuns: 0,
        workflowSteps: null,
        notificationCommentWorkUnitsProcessed: 0,
        notificationPostContinuations: 0,
        profileChecks: 0,
        researchProfiles: [],
        internalActionBudgets: [],
        notificationReplyBudgets: [],
        notificationChecks: null,
        notificationsSeen: null,
        notificationPagesRead: null,
        notificationPostsChecked: null,
        notificationCommentsChecked: 0,
        publicActionsAttempted: 0,
        publicActionsVisible: 0,
        publicActionsConfirmed: 0,
        publicActionsHeld: 0,
        publicActionsPendingVerification: 0,
        publicActionsReadbackOnly: 0,
        publicActionEvidence: new Map(),
        errors: 0
      };
      bySlot.set(slot, wake);
    }
    const runId = event.details?.workerRunId;
    if (typeof runId === 'string' && runId && !wake.workerRunIds.includes(runId)) {
      wake.workerRunIds.push(runId);
    }
    if (event.type === 'worker-step-finished') {
      wake.workerSteps += 1;
      if (event.details?.internalActionBudget) wake.internalActionBudgets.push(event.details.internalActionBudget);
      if (event.details?.notificationReplyBudget) wake.notificationReplyBudgets.push(event.details.notificationReplyBudget);
    }
    if (['profile-check-completed', 'profile-check-unavailable'].includes(event.type)) wake.profileChecks += 1;
    if (['research-profile-completed', 'research-profile-failed'].includes(event.type)) {
      wake.researchProfiles.push({
        profile: event.details?.profile ?? event.details?.workProfile ?? null,
        outcome: event.details?.status ?? (event.type === 'research-profile-completed' ? 'completed' : 'failed')
      });
    }
    if (event.type === 'notification-inbox-checked') {
      wake.notificationChecks = (wake.notificationChecks ?? 0) + 1;
      wake.notificationPagesRead = (wake.notificationPagesRead ?? 0) + Number(event.details?.notificationPagesRead ?? 0);
      wake.notificationPostsChecked = (wake.notificationPostsChecked ?? 0) + Number(event.details?.postsChecked ?? 0);
      wake.notificationCommentsChecked += Number(event.details?.commentsChecked ?? 0);
    }
    if (event.type === 'notification-seen') wake.notificationsSeen = (wake.notificationsSeen ?? 0) + 1;
    if (event.details?.workflow === true && event.details?.workflowSummary &&
        typeof event.details.workflowSummary === 'object') {
      const summary = event.details.workflowSummary;
      wake.workflowRuns += 1;
      if (Number.isSafeInteger(summary.workflowStepCount)) {
        wake.workflowSteps = (wake.workflowSteps ?? 0) + summary.workflowStepCount;
      }
      if (Number.isSafeInteger(summary.notificationReadAttempts)) {
        wake.notificationChecks = (wake.notificationChecks ?? 0) + summary.notificationReadAttempts;
      }
      if (Number.isSafeInteger(summary.notificationPagesRead)) {
        wake.notificationPagesRead = (wake.notificationPagesRead ?? 0) + summary.notificationPagesRead;
      }
      if (Number.isSafeInteger(summary.notificationsSeen)) {
        wake.notificationsSeen = (wake.notificationsSeen ?? 0) + summary.notificationsSeen;
      }
      if (Number.isSafeInteger(summary.notificationPostsChecked)) {
        wake.notificationPostsChecked = (wake.notificationPostsChecked ?? 0) + summary.notificationPostsChecked;
      }
      if (Number.isSafeInteger(summary.notificationCommentWorkUnitsProcessed)) {
        wake.notificationCommentWorkUnitsProcessed = (wake.notificationCommentWorkUnitsProcessed ?? 0) +
          summary.notificationCommentWorkUnitsProcessed;
      }
      if (typeof summary.postQueueStatus === 'string') {
        wake.notificationPostContinuations = (wake.notificationPostContinuations ?? 0) +
          (summary.postQueueStatus === 'more-pending' ? 1 : 0);
      }
      if (typeof summary.workProfile === 'string') {
        wake.researchProfiles.push({
          profile: summary.workProfile,
          outcome: summary.workflowStatus === 'errored' ? 'failed'
            : summary.researchPhaseCheckpointed === true ? 'completed'
              : summary.researchStepStatus ?? 'incomplete',
          workflowSteps: summary.workflowStepCount ?? null,
          researchStepsExecuted: summary.researchStepsExecuted ?? 0,
          protectedResearchStatus: summary.protectedResearchStatus ?? null,
          protectedResearchSteps: summary.protectedResearchSteps ?? 0
        });
      }
    }
    if (['public-action-attempted', 'public-action-confirmed', 'public-action-held', 'public-action-readback-updated'].includes(event.type)) {
      const details = event.details ?? {};
      const actionId = details.actionId ?? details.intentId ?? details.publicActionId ?? details.jobId;
      const actionKey = typeof actionId === 'string' && actionId.trim()
        ? 'action:' + actionId.trim() : 'event:' + String(event.id ?? wake.publicActionEvidence.size);
      const evidence = wake.publicActionEvidence.get(actionKey) ?? {
        attempted: false, visible: false, confirmed: false,
        requiresVerification: false, verificationConfirmed: false, held: false
      };
      evidence.attempted ||= details.readbackOnlyRecovery !== true &&
        (details.attempted === true ||
          ['public-action-attempted', 'public-action-confirmed'].includes(event.type));
      evidence.readbackOnlyRecovery ||= details.readbackOnlyRecovery === true ||
        event.type === 'public-action-readback-updated';
      evidence.visible ||= publicVisible(event);
      evidence.confirmed ||= confirmed(event);
      evidence.requiresVerification ||= requiresPublicVerification(event);
      evidence.verificationConfirmed ||= verificationConfirmed(event);
      evidence.held ||= ['public-action-held', 'public-action-readback-updated'].includes(event.type) &&
        (!publicVisible(event) || (requiresPublicVerification(event) && !verificationConfirmed(event)));
      wake.publicActionEvidence.set(actionKey, evidence);
    }
    if ((event.type === 'error-detected' || event.details?.error === true) &&
        !['warning', 'info'].includes(event.details?.severity)) wake.errors += 1;
  }
  return [...bySlot.values()]
    .sort((left, right) => Date.parse(left.wakeSlot) - Date.parse(right.wakeSlot))
    .map(wake => {
      const actionEvidence = [...wake.publicActionEvidence.values()];
      const { publicActionEvidence, ...summary } = wake;
      return {
        ...summary,
        publicActionsAttempted: actionEvidence.filter(item => item.attempted).length,
        publicActionsVisible: actionEvidence.filter(item => item.visible).length,
        publicActionsConfirmed: actionEvidence.filter(item => item.confirmed).length,
        publicActionsHeld: actionEvidence.filter(item => item.held && !item.verificationConfirmed).length,
        publicActionsPendingVerification: actionEvidence.filter(item =>
          item.visible && item.requiresVerification && !item.verificationConfirmed).length,
        publicActionsReadbackOnly: actionEvidence.filter(item => item.readbackOnlyRecovery).length,
        workerRunIds: [...wake.workerRunIds],
        researchProfiles: [...wake.researchProfiles],
        internalActionBudgets: [...wake.internalActionBudgets],
        notificationReplyBudgets: [...wake.notificationReplyBudgets]
      };
    });
}







function isGenuineErrorEvent(type, details) {
  if (['verification-answer-rejected', 'verification-rejected'].includes(details.reason) ||
      details.challengeAnswerRejected === true) return true;
  if (['warning', 'info'].includes(details.severity)) return false;
  if (details.error === true || GENUINE_ERROR_EVENT_TYPES.includes(type)) return true;
  const reason = typeof details.reason === 'string' ? details.reason : '';
  const benignUnavailableReasons = new Set(['offline-no-network', 'isolated-no-network', 'isolated-network-disabled', 'test-no-network', 'offline-test']);
  const hasFaultEvidence = Boolean(details.errorCode || details.failureCategory ||
    (reason && !benignUnavailableReasons.has(reason)));
  if (['notification-inbox-unavailable', 'profile-check-unavailable'].includes(type)) return hasFaultEvidence;
  if (type === 'research-profile-execution' &&
      (details.status === 'failed' || details.completed === false || details.outcome === 'failed')) return true;
  return type === 'worker-step-finished' &&
    ['ai-post-ai-provider-error', 'ai-post-ai-writing-pipeline-error'].includes(details.reason);
}

function isResourceWarningEvent(type, details) {
  return ['ai-daily-neuron-quota-exhausted', 'ai-post-daily-neuron-quota-exhausted']
    .includes(details.reason) ||
    (details.severity === 'warning' &&
      (details.errorCategory === 'resource' ||
        (typeof details.errorCode === 'string' && details.errorCode.startsWith('RST-RES-'))));
}

function affectedTaskForError(type, details) {
  const supplied = cleanLine(details.affectedTask ?? details.task ?? details.jobKind ?? details.actionKind);
  if (supplied) return supplied.replace(/[-_]+/gu, ' ');
  if (type.startsWith('research-profile')) return 'research task';
  if (type === 'notification-inbox-unavailable') return 'notification inbox';
  if (type === 'profile-check-unavailable') return 'public profile check';
  if (type === 'worker-step-failed') return 'heartbeat work';
  if (type === 'error-detected') return 'the task that failed';
  return type.replace(/[-_]+/gu, ' ');
}

function nextStepForErrorCategory(category) {
  if (category === 'resource') return 'Rusty will wait until that limit resets.';
  if (category === 'storage') return 'Rusty will stop this step until his saved work can be read or saved.';
  if (category === 'network' || category === 'public-readback') return 'Rusty will try again at his next safe heartbeat.';
  if (category === 'provider' || category === 'writing-pipeline') return 'Rusty will try again when his writing helper is working.';
  if (category === 'verification') return 'Rusty will keep the action safely held until verification can be checked.';
  return 'The cause needs checking before Rusty tries this work again.';
}


export function classifyErrorDetails(type, details) {
  if (!isGenuineErrorEvent(type, details)) return details;
  const sourceCode = safeErrorSourceCode(details.errorCode);
  const safeSourceErrorCodeInput = safeErrorSourceCode(details.sourceErrorCode);
  const reason = typeof details.reason === 'string' ? details.reason : null;
  const blocked = ['geo_blocked', 'forbidden', 'endpoint_permission', 'permission_denied', 'platform-access']
      .includes(details.failureCategory) || Number(details.errorStatus) === 403;
  const known = blocked
    ? { errorCode: 'RST-PLAT-001', errorDescription: 'Moltbook refused this request because access is restricted. Rusty did not try to get around it.', errorCategory: 'platform-access' }
    : type === 'error-detected' && sourceCode === 'CONNECTION_FAILED' && String(details.errorEndpoint ?? '').includes('/notifications')
      ? { errorCode: 'RST-NET-001', errorDescription: 'Rusty could not connect to Moltbook.', errorCategory: 'network' }
      : type === 'profile-check-unavailable' && ['CONNECTION_FAILED', 'HTTP_ERROR'].includes(sourceCode)
      ? { errorCode: 'RST-PUB-002', errorDescription: 'Rusty could not connect to Moltbook to verify the public profile.', errorCategory: 'public-readback' }
      : ERROR_CODE_CATALOGUE[sourceCode] ??
      Object.values(ERROR_CODE_CATALOGUE).find(entry => entry.errorCode === sourceCode) ??
      ERROR_CODE_CATALOGUE[details.sourceErrorCode] ??
      Object.values(ERROR_CODE_CATALOGUE).find(entry => entry.errorCode === safeSourceErrorCodeInput) ??
      ERROR_CODE_CATALOGUE[details.providerCode] ??
      ERROR_CODE_CATALOGUE[reason] ?? (reason === 'ai-post-ai-provider-error' ? ERROR_CODE_CATALOGUE['ai-provider-error'] : null) ??
      (type === 'notification-inbox-unavailable'
        ? { errorCode: 'RST-NET-002', errorDescription: 'Rusty could not open the Moltbook notification inbox.', errorCategory: 'network' }
        : type === 'profile-check-unavailable'
          ? { errorCode: 'RST-PUB-002', errorDescription: 'Rusty could not check his public profile.', errorCategory: 'public-readback' }
          : type === 'worker-step-failed'
            ? ERROR_CODE_CATALOGUE['unclassified-runtime-error']
            : (['research-profile-failed', 'research-profile-execution-failed'].includes(type) || (type === 'research-profile-execution' && (details.status === 'failed' || details.completed === false || details.outcome === 'failed')))
              ? { errorCode: 'RST-RUN-004', errorDescription: 'Rusty could not finish this research task.', errorCategory: 'runtime' }
              : null);
  const safeSourceErrorCode = safeErrorSourceCode(
    details.sourceErrorCode ?? (sourceCode && !sourceCode.startsWith('RST-') ? sourceCode : null)
  );
  const safeProviderCode = safeErrorSourceCode(details.providerCode);
  const safeDetails = { ...details };
  delete safeDetails.providerCode;
  return {
    ...safeDetails,
    ...(safeProviderCode ? { providerCode: safeProviderCode } : {}),
    errorCode: known?.errorCode ?? (sourceCode?.startsWith('RST-') ? sourceCode : 'RST-UNK-001'),
    sourceErrorCode: safeSourceErrorCode,
    errorDescription: known?.errorDescription ?? cleanLine(details.errorDescription) ??
      'Something went wrong, but we do not know why yet.',
    errorCategory: known?.errorCategory ?? details.errorCategory ?? 'unknown',
    severity: details.severity ?? (known?.errorCategory === 'platform-access' || known?.errorCategory === 'resource' ? 'warning' : 'error'),
    retryable: details.retryable === true || known?.retryable === true,
    affectedTask: affectedTaskForError(type, details),
    nextStep: cleanLine(details.nextStep) ?? known?.nextStep ?? nextStepForErrorCategory(known?.errorCategory ?? details.errorCategory ?? 'unknown'),
    resolutionStatus: ['open', 'recovering', 'resolved', 'unresolved'].includes(details.resolutionStatus)
      ? details.resolutionStatus : 'open'
  };
}

export function createHeartbeatEvent({ id, heartbeatId, at, type, description, details = {} }) {
  if (typeof id !== 'string' || !id.trim()) throw new TypeError('event id required');
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim()) throw new TypeError('heartbeat id required');
  if (typeof type !== 'string' || !type.trim()) throw new TypeError('event type required');
  if (!details || typeof details !== 'object' || Array.isArray(details)) {
    throw new TypeError('event details must be an object');
  }
  return {
    id: id.trim(),
    heartbeatId: heartbeatId.trim(),
    at: validTime(at, 'event time'),
    type: type.trim(),
    description: cleanLine(description) ?? 'An event was recorded without a description.',
    details: structuredClone(classifyErrorDetails(type.trim(), details))
  };
}

export function buildHeartbeatReport({
  heartbeatId, startedAt, updatedAt, finishedAt = null, stoppedAt = null,
  status = 'in-progress', scheduledSlot = null, events = [],
  pendingWork = [], problems = [], resourceUsage = {}, resourceLock: resourceLockInput = null, dailyActivity = null, profileCheck = null, evidence = {}
}) {
  if (typeof heartbeatId !== 'string' || !heartbeatId.trim()) throw new TypeError('heartbeatId required');
  const validStatuses = Object.keys(STATUS_TEXT);
  if (!validStatuses.includes(status)) throw new TypeError('unsupported heartbeat report status');
  if (!Array.isArray(events) || !Array.isArray(pendingWork) || !Array.isArray(problems)) {
    throw new TypeError('events, pendingWork and problems must be arrays');
  }
  const start = validTime(startedAt, 'heartbeat start');
  const updated = validTime(updatedAt, 'heartbeat update');
  const finish = finishedAt === null ? null : validTime(finishedAt, 'heartbeat finish');
  const normalizePublicActionVerification = event => {
    const badgeRequired = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
      .includes(event.details?.actionKind ?? event.details?.jobKind);
    if (!badgeRequired || !['public-action-attempted', 'public-action-confirmed',
      'public-action-held', 'public-action-readback-updated'].includes(event.type)) return event;
    const badgeVerified = hasCompleteRenderedPublicProof(
      event.details, event.details?.actionKind ?? event.details?.jobKind
    );
    if (badgeVerified) return event;
    const readbackOnly = event.type === 'public-action-readback-updated';
    const visible = event.details?.publicReadbackVisible === true ||
      ['visible', 'visible-unverified'].includes(event.details?.publicReadbackStatus) ||
      event.details?.visible === true || event.details?.confirmed === true ||
      event.details?.resolution === 'visible' || event.type === 'public-action-confirmed';
    return createHeartbeatEvent({
      ...event,
      type: readbackOnly ? 'public-action-readback-updated'
        : event.type === 'public-action-held' || visible ? 'public-action-held' : 'public-action-attempted',
      description: visible
        ? 'Public ' + event.details.actionKind + ' action ' + event.details.actionId +
          ' is publicly visible but not verified; it remains held.'
        : 'Public ' + event.details.actionKind + ' action ' + event.details.actionId +
          ' has no exact public listing; publication is not confirmed.',
      details: {
        ...event.details,
        publicVerificationStatus: visible ? 'unverified' : 'unknown',
        verificationRequired: true
      }
    });
  };
  const normalizedEvents = events.map(event =>
    normalizePublicActionVerification(createHeartbeatEvent(event))
  );
  const profileCheckEvent = normalizedEvents
    .filter(event => ['profile-check-completed', 'profile-check-unavailable'].includes(event.type))
    .at(-1);
  const profileCheckDetails = profileCheckEvent?.details;
  const publicActivity = profileCheckDetails?.publicActivitySnapshot &&
    typeof profileCheckDetails.publicActivitySnapshot === 'object' &&
    !Array.isArray(profileCheckDetails.publicActivitySnapshot)
    ? profileCheckDetails.publicActivitySnapshot : {};
  const renderedProfileReadback = publicActivity.renderedProfileReadback &&
    typeof publicActivity.renderedProfileReadback === 'object' &&
    !Array.isArray(publicActivity.renderedProfileReadback)
    ? publicActivity.renderedProfileReadback : {};
  const inferredProfileCheck = profileCheckDetails ? {
    profileName: typeof profileCheckDetails.profileName === 'string' ? profileCheckDetails.profileName.slice(0, 80) : null,
    available: profileCheckDetails.available === true,
    reason: cleanLine(profileCheckDetails.reason),
    publicRecentPostsCount: Number.isSafeInteger(profileCheckDetails.publicRecentPostsCount) ? profileCheckDetails.publicRecentPostsCount : null,
    publicRecentCommentsCount: Number.isSafeInteger(profileCheckDetails.publicRecentCommentsCount) ? profileCheckDetails.publicRecentCommentsCount : null,
    publicListedPostsCount: Number.isSafeInteger(profileCheckDetails.publicListedPostsCount) ? profileCheckDetails.publicListedPostsCount : null,
    publicListedCommentsCount: Number.isSafeInteger(profileCheckDetails.publicListedCommentsCount) ? profileCheckDetails.publicListedCommentsCount : null,
    publicListedVerifiedPostsCount: Number.isSafeInteger(profileCheckDetails.publicListedVerifiedPostsCount) ? profileCheckDetails.publicListedVerifiedPostsCount : null,
    publicListedVerifiedCommentsCount: Number.isSafeInteger(profileCheckDetails.publicListedVerifiedCommentsCount) ? profileCheckDetails.publicListedVerifiedCommentsCount : null,
    latestPublicPostId: typeof profileCheckDetails.latestPublicPostId === 'string' ? profileCheckDetails.latestPublicPostId.slice(0, 128) : null,
    latestPublicPostAt: typeof profileCheckDetails.latestPublicPostAt === 'string' ? profileCheckDetails.latestPublicPostAt : null,
    latestPublicCommentId: typeof profileCheckDetails.latestPublicCommentId === 'string' ? profileCheckDetails.latestPublicCommentId.slice(0, 128) : null,
    latestPublicCommentAt: typeof profileCheckDetails.latestPublicCommentAt === 'string' ? profileCheckDetails.latestPublicCommentAt : null,
    publicActivitySnapshot: Object.keys(publicActivity).length ? {
      source: typeof publicActivity.source === 'string' ? publicActivity.source.slice(0, 100) : null,
      checkedAt: typeof publicActivity.checkedAt === 'string' ? publicActivity.checkedAt : null,
      publicProfileUrl: typeof publicActivity.publicProfileUrl === 'string' ? publicActivity.publicProfileUrl.slice(0, 300) : null,
      recentPosts: Number.isSafeInteger(publicActivity.recentPosts) ? publicActivity.recentPosts : null,
      recentComments: Number.isSafeInteger(publicActivity.recentComments) ? publicActivity.recentComments : null,
      postsReturnedByRenderedProfile: Number.isSafeInteger(publicActivity.postsReturnedByRenderedProfile) ? publicActivity.postsReturnedByRenderedProfile : null,
      renderedProfileReadback: {
        attempted: renderedProfileReadback.attempted === true,
        status: typeof renderedProfileReadback.status === 'string' ? renderedProfileReadback.status.slice(0, 64) : null,
        reason: cleanLine(renderedProfileReadback.reason),
        htmlChars: Number.isSafeInteger(renderedProfileReadback.htmlChars) ? renderedProfileReadback.htmlChars : null,
        postsParsed: Number.isSafeInteger(renderedProfileReadback.postsParsed) ? renderedProfileReadback.postsParsed : null,
        errorCode: safeErrorSourceCode(renderedProfileReadback.errorCode),
        errorStatus: Number.isSafeInteger(renderedProfileReadback.errorStatus) ? renderedProfileReadback.errorStatus : null
      },
      postsWithoutVisibleVerifiedMarkCount: Array.isArray(publicActivity.postsWithoutVisibleVerifiedMark) ? publicActivity.postsWithoutVisibleVerifiedMark.length : null,
      postsSnapshotLimited: publicActivity.postsSnapshotLimited === true,
      commentsSnapshotLimited: publicActivity.commentsSnapshotLimited === true,
      postsWithVerifiedStatus: Number.isSafeInteger(publicActivity.postsWithVerifiedStatus) ? publicActivity.postsWithVerifiedStatus : null,
      commentsWithVerifiedStatus: Number.isSafeInteger(publicActivity.commentsWithVerifiedStatus) ? publicActivity.commentsWithVerifiedStatus : null
    } : null
  } : null;
  const profileCheckSnapshot = profileCheck && typeof profileCheck === 'object'
    ? structuredClone(profileCheck) : inferredProfileCheck;
  const workflowSummaryEvents = normalizedEvents
    .filter(event => event.details?.workflow === true &&
      event.details?.workflowSummary && typeof event.details.workflowSummary === 'object' &&
      !Array.isArray(event.details.workflowSummary))
    .map(event => ({ event, summary: event.details.workflowSummary }));
  const workflowSummary = workflowSummaryEvents.at(-1)?.summary ?? null;
  const sumWorkflowMetric = key => workflowSummaryEvents.reduce((total, item) => {
    const value = item.summary?.[key];
    return total + (Number.isSafeInteger(value) && value >= 0 ? value : 0);
  }, 0);
  const hasWorkflowMetric = key => workflowSummaryEvents.some(item =>
    Number.isSafeInteger(item.summary?.[key]) && item.summary[key] >= 0
  );
  const hasWorkflowBoolean = key => workflowSummaryEvents.some(item =>
    typeof item.summary?.[key] === 'boolean'
  );
  const hasWorkflowString = key => workflowSummaryEvents.some(item =>
    typeof item.summary?.[key] === 'string'
  );
  const hasWorkflowObject = key => workflowSummaryEvents.some(item =>
    item.summary?.[key] && typeof item.summary[key] === 'object' && !Array.isArray(item.summary[key])
  );
  const maxWorkflowMap = key => {
    const totals = {};
    for (const item of workflowSummaryEvents) {
      const value = item.summary?.[key];
      if (!value || typeof value !== 'object' || Array.isArray(value)) continue;
      for (const [label, count] of Object.entries(value)) {
        if (!/^[a-z0-9][a-z0-9-]{0,79}$/iu.test(label) || !Number.isSafeInteger(count) || count < 0) continue;
        totals[label] = Math.max(totals[label] ?? 0, count);
      }
    }
    return totals;
  };
  const hasLegacyInboxEvent = normalizedEvents.some(event => event.type === 'notification-inbox-checked');
  const maxWorkflowMetric = key => Math.max(0, ...workflowSummaryEvents
    .map(item => item.summary?.[key])
    .filter(value => Number.isSafeInteger(value) && value >= 0));
  const workflowCategoryCounts = workflowSummaryEvents.reduce((totals, item) => {
    const categories = item.summary?.notificationCategoryCounts;
    if (!categories || typeof categories !== 'object' || Array.isArray(categories)) return totals;
    for (const [category, value] of Object.entries(categories)) {
      if (!/^[a-z][a-z0-9_-]{0,63}$/u.test(category) || !Number.isSafeInteger(value) || value < 0) continue;
      totals[category] = (totals[category] ?? 0) + value;
    }
    return totals;
  }, {});
  const workflowPublicActionEvents = normalizedEvents
    .filter(event => event.type === 'heartbeat-report-updated' ||
      (event.details?.workflow === true && event.details?.workflowSummary &&
        typeof event.details.workflowSummary === 'object' && !Array.isArray(event.details.workflowSummary)))
    .flatMap(event => {
      const nestedEvents = [];
      if (event.details?.publicActionEvent && typeof event.details.publicActionEvent === 'object' &&
          !Array.isArray(event.details.publicActionEvent)) {
        nestedEvents.push(event.details.publicActionEvent);
      }
      if (Array.isArray(event.details?.publicActionEvents)) {
        nestedEvents.push(...event.details.publicActionEvents.filter(item =>
          item && typeof item === 'object' && !Array.isArray(item)
        ).slice(0, 4));
      }
      nestedEvents.push(...workflowActionHistoryEvents(event));
      return nestedEvents.map(value =>
        normalizePublicActionVerification(createHeartbeatEvent(value))
      );
    });
  const actionEvents = [...normalizedEvents, ...workflowPublicActionEvents];
  const isPublicActionEvent = (event) =>
    ['public-action-attempted', 'public-action-confirmed', 'public-action-held',
      'public-action-readback-updated'].includes(event.type);
  const publicVisible = (event) => {
    if (!isPublicActionEvent(event)) return false;
    const details = event.details ?? {};
    const kind = details.actionKind ?? details.jobKind;
    if (!hasExactPublicListing(details, kind)) return false;
    return details.publicReadbackVisible === true ||
      ['visible', 'visible-unverified'].includes(details.publicReadbackStatus) ||
      details.visible === true || details.confirmed === true ||
      details.resolution === 'visible' || event.type === 'public-action-confirmed';
  };
  const publicActionKey = (event) => {
    const details = event.details ?? {};
    const id = details.actionId ?? details.intentId ?? details.publicActionId ??
      details.jobId ?? details.remoteId;
    return typeof id === 'string' && id.trim() ? 'action:' + id.trim() : null;
  };
  // Reconcile all events for an action before counting failures. A first
  // submission event may have no readback yet, while a later event in the same
  // heartbeat proves the exact item is publicly listed.
  const visiblePublicActionKeys = new Set(actionEvents.filter(publicVisible)
    .map(publicActionKey).filter(Boolean));
  const isPubliclyVisibleAction = (event) => publicVisible(event) ||
    (publicActionKey(event) !== null && visiblePublicActionKeys.has(publicActionKey(event)));
  const attempted = (event) => isPublicActionEvent(event) && (
    event.details?.attempted === true ||
    event.type === 'public-action-attempted' || event.type === 'public-action-confirmed'
  );
  const actionKind = (kind) => (event) => event.details?.actionKind === kind ||
    event.details?.jobKind === kind;
  const isCommentAction = (event) => ['ordinary-comment', 'thread-participation', 'notification-reply']
    .includes(event.details?.actionKind ?? event.details?.jobKind);
  const resolutionState = (event) => typeof event.details?.resolution === 'string'
    ? event.details.resolution
    : event.details?.resolution?.state ?? event.details?.resolutionState ?? null;
  const definitivelyNotVisible = (event) => attempted(event) && !isPubliclyVisibleAction(event) &&
    resolutionState(event) === 'not-visible';
  // Exact public listing establishes visibility; posts/comments/replies are
  // only confirmed when their rendered green Verified badge is also present.
  const verificationConfirmed = (event) => hasCompleteRenderedPublicProof(
    event.details, event.details?.actionKind ?? event.details?.jobKind
  );
  const requiresPublicVerification = (event) =>
    actionKind('post')(event) || isCommentAction(event);
  const confirmed = (event) => actionKind('follow-agent')(event)
    ? isPubliclyVisibleAction(event)
    : requiresPublicVerification(event) && isPubliclyVisibleAction(event) &&
      verificationConfirmed(event);
  const verifiedPublicActionKeys = new Set(actionEvents.filter(verificationConfirmed)
    .map(publicActionKey).filter(Boolean));
  const hasVisibleButUnverifiedActions = actionEvents.some(event =>
    isPublicActionEvent(event) && isPubliclyVisibleAction(event) &&
    requiresPublicVerification(event) && !verificationConfirmed(event) &&
    !(publicActionKey(event) !== null && verifiedPublicActionKeys.has(publicActionKey(event)))
  );
  // Count badge/readback-pending attempts only when the event carries an
  // explicit readback/verification signal or is held for readback. A bare
  // generic confirmation with no public evidence is not badge-pending.
  const hasPublicVerificationSignal = (event) => {
    const details = event.details ?? {};
    return isPubliclyVisibleAction(event) ||
      event.type === 'public-action-held' ||
      typeof details.publicVerificationStatus === 'string' ||
      typeof details.publicReadbackStatus === 'string' ||
      details.publicReadbackVisible === true ||
      resolutionState(event) === 'visible';
  };
  const notVerified = (event) => attempted(event) &&
    requiresPublicVerification(event) && hasPublicVerificationSignal(event) &&
    !verificationConfirmed(event);
  const researchProfileEvents = normalizedEvents.filter(event =>
    ['research-profile-completed', 'research-profile-failed', 'research-profile-execution', 'research-profile-execution-failed'].includes(event.type));
  const sumResearchProfileDetail = (key, { missingAsNull = false } = {}) => {
    const values = researchProfileEvents.map(event => {
      const raw = event.details?.[key] ?? event.details?.summary?.[key];
      return raw === undefined || raw === null || !Number.isFinite(Number(raw)) ? null : Number(raw);
    });
    if (missingAsNull && (values.length === 0 || values.some(value => value === null))) return null;
    return values.reduce((total, value) => total + (value !== null && value > 0 ? value : 0), 0);
  };
  const sumResearchProfileMap = (key) => {
    const totals = {};
    for (const event of researchProfileEvents) {
      const raw = event.details?.[key] ?? event.details?.summary?.[key];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      for (const [label, value] of Object.entries(raw)) {
        if (!/^[a-z0-9][a-z0-9-]{0,79}$/iu.test(label)) continue;
        const count = Number(value);
        if (!Number.isFinite(count) || count <= 0) continue;
        totals[label] = (totals[label] ?? 0) + count;
      }
    }
    return totals;
  };
  const sumWorkerStepMap = (key) => {
    const totals = {};
    for (const event of normalizedEvents) {
      if (event.type !== 'worker-step-finished') continue;
      const raw = event.details?.[key];
      if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
      for (const [label, value] of Object.entries(raw)) {
        if (!/^[a-z0-9][a-z0-9-]{0,79}$/iu.test(label)) continue;
        const count = Number(value);
        if (!Number.isFinite(count) || count <= 0) continue;
        totals[label] = (totals[label] ?? 0) + count;
      }
    }
    return totals;
  };
  const scheduledPostModels = [...new Set(normalizedEvents
    .filter(event => event.type === 'worker-step-finished')
    .map(event => event.details?.scheduledPostModel)
    .filter(value => typeof value === 'string' && /^@cf\/[a-z0-9._/-]{1,120}$/iu.test(value)))];
  const scheduledPostEditorialScores = normalizedEvents
    .filter(event => event.type === 'worker-step-finished' && event.details?.scheduledPostEditorialScores)
    .map(event => event.details.scheduledPostEditorialScores).at(-1) ?? null;
  const workflowRuns = workflowSummaryEvents.length;
  const workflowSteps = hasWorkflowMetric('workflowStepCount') ? sumWorkflowMetric('workflowStepCount') : null;
  const workflowResearchItemsAvailable = hasWorkflowMetric('researchItemsSaved');
  const savedResearchItemsFromEvents = countEvents(normalizedEvents, event => event.type === 'research-item-saved');
  const counts = {
    workerRuns: countEvents(normalizedEvents, (event) => event.type === 'worker-step-finished') + workflowRuns,
    workflowRuns,
    workflowSteps,
    scheduledPostQaFailures: sumWorkerStepMap('scheduledPostQaFailures'),
    scheduledPostFailedCategories: sumWorkerStepMap('scheduledPostFailedCategories'),
    scheduledPostModels,
    scheduledPostEditorialScores,
    publicActionsAttempted: countUniqueActions(actionEvents, attempted),
    publicActionsVisible: countUniqueActions(actionEvents, isPubliclyVisibleAction),
    publicActionsConfirmed: countUniqueActions(actionEvents, confirmed),
    commentActionsAttempted: countUniqueActions(actionEvents, (event) => isCommentAction(event) && attempted(event)),
    commentActionsVisible: countUniqueActions(actionEvents, (event) => isCommentAction(event) && isPubliclyVisibleAction(event)),
    commentsVisible: countUniqueActions(actionEvents, (event) => isCommentAction(event) && isPubliclyVisibleAction(event)),
    commentActionsUnconfirmed: countUniqueActionGroups(actionEvents, group =>
      group.some(event => isCommentAction(event) && attempted(event)) &&
      !group.some(event => isCommentAction(event) && isPubliclyVisibleAction(event))),
    commentActionsNotVisible: countUniqueActionGroups(actionEvents, group =>
      group.some(event => isCommentAction(event) && definitivelyNotVisible(event)) &&
      !group.some(event => isCommentAction(event) && isPubliclyVisibleAction(event))),
    // Count badge-unverified attempts independently of public visibility.
    // A visible comment may be published while its optional badge remains absent.
    commentActionsNotVerified: countUniqueActionGroups(actionEvents, group =>
      group.some(event => isCommentAction(event) && notVerified(event)) &&
      !group.some(event => isCommentAction(event) && verificationConfirmed(event))),
    verificationChallengeFailures: countUniqueActions(actionEvents, (event) =>
      !isPubliclyVisibleAction(event) && event.details?.verificationRequired === true &&
      event.details?.answerSubmissionAttempted === true &&
      ['failed', 'rejected'].includes(event.details?.verificationStatus)),
    challengeCandidatesAbandoned: countUniqueActions(actionEvents, (event) =>
      event.details?.verificationRequired === true &&
      event.details?.answerSubmissionAttempted !== true &&
      ['quarantined', 'failed'].includes(event.details?.verificationStatus) &&
      typeof event.details?.verificationReason === 'string'),
    postsVisible: countUniqueActions(actionEvents, (event) => isPubliclyVisibleAction(event) && actionKind('post')(event)),
    postsVerified: countUniqueActions(actionEvents, (event) => verificationConfirmed(event) && actionKind('post')(event)),
    postsVisibleButUnverified: countUniqueActions(actionEvents, (event) =>
      isPubliclyVisibleAction(event) && actionKind('post')(event) && !verificationConfirmed(event)),
    postsConfirmed: countUniqueActions(actionEvents, (event) => confirmed(event) && actionKind('post')(event)),
    commentsConfirmed: countUniqueActions(actionEvents, (event) => confirmed(event) &&
      ['ordinary-comment', 'thread-participation'].includes(event.details?.actionKind ?? event.details?.jobKind)),
    commentsVerified: countUniqueActions(actionEvents, (event) => isCommentAction(event) &&
      confirmed(event) && verificationConfirmed(event)),
    notificationRepliesConfirmed: countUniqueActions(actionEvents, (event) => confirmed(event) &&
      (event.details?.actionKind ?? event.details?.jobKind) === 'notification-reply'),
    notificationRepliesVerified: countUniqueActions(actionEvents, (event) =>
      (event.details?.actionKind ?? event.details?.jobKind) === 'notification-reply' &&
      verificationConfirmed(event)),
    followsConfirmed: countUniqueActions(actionEvents, (event) => confirmed(event) &&
      (event.details?.actionKind ?? event.details?.jobKind) === 'follow-agent'),
    profileChecks: countEvents(normalizedEvents, (event) => ['profile-check-completed', 'profile-check-unavailable'].includes(event.type)),
    profileChecksVerified: countEvents(normalizedEvents, (event) => event.type === 'profile-check-completed'),
    profileChecksUnavailable: countEvents(normalizedEvents, (event) => event.type === 'profile-check-unavailable'),
    notificationsSeen: workflowSummaryEvents.length && !hasWorkflowMetric('notificationsSeen') &&
      countEvents(normalizedEvents, event => event.type === 'notification-seen') === 0
      ? null : countEvents(normalizedEvents, event => event.type === 'notification-seen') + sumWorkflowMetric('notificationsSeen'),
    notificationReadAttempts: workflowSummaryEvents.length && !hasWorkflowMetric('notificationReadAttempts')
      ? null : sumWorkflowMetric('notificationReadAttempts'),
    notificationItemsProcessed: workflowSummaryEvents.length && !hasWorkflowMetric('notificationItemsProcessed')
      ? null : sumWorkflowMetric('notificationItemsProcessed'),
    notificationItemsPersisted: workflowSummaryEvents.length && !hasWorkflowMetric('notificationItemsPersisted')
      ? null : sumWorkflowMetric('notificationItemsPersisted'),
    notificationUnclassifiedItems: workflowSummaryEvents.length && !hasWorkflowMetric('notificationUnclassifiedItems')
      ? null : sumWorkflowMetric('notificationUnclassifiedItems'),
    notificationCategoryCounts: workflowSummaryEvents.length && !hasWorkflowObject('notificationCategoryCounts')
      ? null : workflowCategoryCounts,
    notificationsReplied: countUniqueActions(actionEvents, event => actionKind('notification-reply')(event) && isPubliclyVisibleAction(event)),
    notificationsAcknowledged: workflowSummaryEvents.length && !normalizedEvents.some(event => event.type === 'notification-acknowledged')
      ? null : countEvents(normalizedEvents, event => event.type === 'notification-acknowledged'),
    notificationsRetired: workflowSummaryEvents.length && !normalizedEvents.some(event => event.type === 'notification-retired')
      ? null : countEvents(normalizedEvents, event => event.type === 'notification-retired'),
    notificationsRetiredByCategory: workflowSummaryEvents.length &&
      !normalizedEvents.some(event => event.type === 'notification-retired')
      ? null : normalizedEvents.reduce((totals, event) => {
        if (event.type !== 'notification-retired') return totals;
        const category = typeof event.details?.category === 'string' ? event.details.category : 'other';
        totals[category] = (totals[category] ?? 0) + 1;
        return totals;
      }, {}),
    notificationRetirementFailures: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'notificationRetirementFailures'),
    unclassifiedNotificationsHeld: workflowSummaryEvents.length && hasWorkflowMetric('notificationUnclassifiedItems')
      ? sumWorkflowMetric('notificationUnclassifiedItems')
      : workflowSummaryEvents.length && !hasLegacyInboxEvent
        ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'unclassifiedNotificationsHeld'),
    unreadNotificationsReported: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : maxEventDetail(normalizedEvents, 'notification-inbox-checked', 'unreadCount'),
    notificationPagesRead: workflowSummaryEvents.length && !hasWorkflowMetric('notificationPagesRead') && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'notificationPagesRead') +
        sumWorkflowMetric('notificationPagesRead'),
    notificationPageContinuations: workflowSummaryEvents.length && !hasWorkflowBoolean('notificationPageHasMore') && !hasLegacyInboxEvent
      ? null : countTrueEventDetail(normalizedEvents, 'notification-inbox-checked', 'notificationPagesRemaining') +
        workflowSummaryEvents.filter(item => item.summary.notificationPageHasMore === true).length,
    notificationPostsAvailable: workflowSummaryEvents.length && !hasWorkflowMetric('notificationPagePostCount') && !hasLegacyInboxEvent
      ? null : Math.max(
        maxEventDetail(normalizedEvents, 'notification-inbox-checked', 'postsAvailableInPage'),
        maxWorkflowMetric('notificationPagePostCount')
      ),
    notificationPostsSelected: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'postsSelected'),
    notificationPostsChecked: workflowSummaryEvents.length && !hasWorkflowMetric('notificationPostsChecked') && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'postsChecked') +
        sumWorkflowMetric('notificationPostsChecked'),
    notificationCommentWorkUnitsProcessed: workflowSummaryEvents.length && !hasWorkflowMetric('notificationCommentWorkUnitsProcessed')
      ? null : sumWorkflowMetric('notificationCommentWorkUnitsProcessed'),
    notificationPostContinuations: workflowSummaryEvents.length && !hasWorkflowString('postQueueStatus') && !hasLegacyInboxEvent
      ? null : countTrueEventDetail(normalizedEvents, 'notification-inbox-checked', 'postsRemainingInPage') +
        workflowSummaryEvents.filter(item => item.summary.postQueueStatus === 'more-pending').length,
    notificationCommentsChecked: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'commentsChecked'),
    notificationCommentsMatched: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : sumNotificationDiagnosticDetail(normalizedEvents, 'matchedNotificationCommentCount'),
    notificationDraftAttempts: workflowSummaryEvents.length && !hasWorkflowMetric('notificationReplyDraftAttempts') && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'draftAttempts') +
        sumWorkflowMetric('notificationReplyDraftAttempts'),
    notificationReplyDraftsAccepted: workflowSummaryEvents.length && !hasWorkflowMetric('notificationReplyDraftAccepted')
      ? null : sumWorkflowMetric('notificationReplyDraftAccepted'),
    notificationReplyJobsPersisted: workflowSummaryEvents.length && !hasWorkflowMetric('notificationReplyJobsPersisted')
      ? null : sumWorkflowMetric('notificationReplyJobsPersisted'),
    notificationDraftFailures: countEvents(normalizedEvents, event => isNotificationWarningEvent(event) && /draft was rejected|reply draft failed/iu.test(event.description ?? '')),
    discussionCandidatesDeferred: workflowSummaryEvents.length
      ? (hasWorkflowMetric('discussionCandidatesDeferred') ? maxWorkflowMetric('discussionCandidatesDeferred') : null)
      : null,
    discussionCandidateDeferredReasons: workflowSummaryEvents.length
      ? (hasWorkflowObject('discussionCandidateDeferredReasons') ? maxWorkflowMap('discussionCandidateDeferredReasons') : null)
      : null,
    initialCommentsDraftFailures: workflowSummaryEvents.length
      ? (hasWorkflowMetric('initialCommentsDraftFailures') ? maxWorkflowMetric('initialCommentsDraftFailures') : null)
      : (researchProfileEvents.length ? sumResearchProfileDetail('initialCommentsDraftFailures') : null),
    initialCommentsFirstPassAccepted: workflowSummaryEvents.length
      ? (hasWorkflowMetric('initialCommentsFirstPassAccepted') ? maxWorkflowMetric('initialCommentsFirstPassAccepted') : null)
      : (researchProfileEvents.length ? sumResearchProfileDetail('initialCommentsFirstPassAccepted', { missingAsNull: true }) : null),
    initialCommentsFirstPassFailures: workflowSummaryEvents.length
      ? (hasWorkflowMetric('initialCommentsFirstPassFailures') ? maxWorkflowMetric('initialCommentsFirstPassFailures') : null)
      : (researchProfileEvents.length ? sumResearchProfileDetail('initialCommentsFirstPassFailures', { missingAsNull: true }) : null),
    initialCommentsRepairedAccepted: workflowSummaryEvents.length
      ? (hasWorkflowMetric('initialCommentsRepairedAccepted') ? maxWorkflowMetric('initialCommentsRepairedAccepted') : null)
      : (researchProfileEvents.length ? sumResearchProfileDetail('initialCommentsRepairedAccepted', { missingAsNull: true }) : null),
    initialCommentDraftFailureReasons: workflowSummaryEvents.length
      ? (hasWorkflowObject('initialCommentDraftFailureReasons') ? maxWorkflowMap('initialCommentDraftFailureReasons') : null)
      : (researchProfileEvents.length ? sumResearchProfileMap('initialCommentDraftFailureReasons') : null),
    initialCommentDraftQaFailures: workflowSummaryEvents.length
      ? (hasWorkflowObject('initialCommentDraftQaFailures') ? maxWorkflowMap('initialCommentDraftQaFailures') : null)
      : (researchProfileEvents.length ? sumResearchProfileMap('initialCommentDraftQaFailures') : null),
    notificationReplyJobsCreated: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'replyJobsCreated'),
    notificationPendingWork: workflowSummaryEvents.length && !hasWorkflowMetric('replyWorkPendingCount') && !hasLegacyInboxEvent
      ? null : sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'pendingWork') +
        sumWorkflowMetric('replyWorkPendingCount'),
    notificationReplyExpired: workflowSummaryEvents.length && !hasWorkflowMetric('notificationReplyExpiredCount') && !hasLegacyInboxEvent
      ? null : sumWorkflowMetric('notificationReplyExpiredCount'),
    notificationReplyEligibleCandidates: workflowSummaryEvents.length && !hasWorkflowMetric('notificationReplySelectedCount') && !hasLegacyInboxEvent
      ? null : sumWorkflowMetric('notificationReplySelectedCount'),
    notificationWarnings: Math.max(
      sumEventDetail(normalizedEvents, 'notification-inbox-checked', 'warnings'),
      countEvents(normalizedEvents, isNotificationWarningEvent)
    ),
    notificationDraftCooldownPauses: workflowSummaryEvents.length && !hasLegacyInboxEvent
      ? null : countTrueEventDetail(normalizedEvents, 'notification-inbox-checked', 'draftingPausedByCooldown'),
    researchItemsSaved: workflowSummaryEvents.length && !workflowResearchItemsAvailable && savedResearchItemsFromEvents === 0
      ? null
      : savedResearchItemsFromEvents + sumWorkflowMetric('researchItemsSaved'),
    researchStepsExecuted: workflowSummaryEvents.length && !hasWorkflowMetric('researchStepsExecuted')
      ? null : sumWorkflowMetric('researchStepsExecuted'),
    researchProfilesAttempted: countEvents(normalizedEvents, (event) =>
      ['research-profile-completed', 'research-profile-failed', 'research-profile-execution', 'research-profile-execution-failed'].includes(event.type)) +
      workflowRuns,
    researchProfilesCompleted: countEvents(normalizedEvents, event =>
      event.type === 'research-profile-completed' ||
      (event.type === 'research-profile-execution' && event.details?.status !== 'failed' &&
       event.details?.completed !== false && event.details?.outcome !== 'failed')) +
      workflowSummaryEvents.filter(item => item.summary.researchPhaseCheckpointed === true).length,
    researchProfilesFailed: countEvents(normalizedEvents, event =>
      event.type === 'research-profile-failed' || event.type === 'research-profile-execution-failed' ||
      (event.type === 'research-profile-execution' && (event.details?.status === 'failed' ||
       event.details?.completed === false || event.details?.outcome === 'failed'))) +
      workflowSummaryEvents.filter(item => item.summary.workflowStatus === 'errored' ||
        item.summary.researchStepStatus === 'failed').length,
    researchWarnings: countEvents(normalizedEvents, (event) => event.type === 'research-warning' && !isNotificationWarningEvent(event)),
    heldItems: countHeldItems(actionEvents, status),
    errors: countEvents(normalizedEvents, (event) => isGenuineErrorEvent(event.type, event.details ?? {})),
    resourceWarnings: countEvents(normalizedEvents, (event) => isResourceWarningEvent(event.type, event.details ?? {})),
    workflowErrors: workflowSummaryEvents.filter(item => item.summary.workflowStatus === 'errored').length
  };
  const firstPassMetricsAvailable = counts.initialCommentsFirstPassAccepted !== null &&
    counts.initialCommentsFirstPassFailures !== null;
  const firstPassAttempts = firstPassMetricsAvailable
    ? counts.initialCommentsFirstPassAccepted + counts.initialCommentsFirstPassFailures : null;
  counts.initialCommentsFirstPassAcceptancePercent = firstPassAttempts > 0
    ? Math.round((counts.initialCommentsFirstPassAccepted / firstPassAttempts) * 1000) / 10 : null;
  const descriptions = actionEvents
    .filter((event) => ['worker-step-finished', 'research-profile-completed', 'research-profile-failed', 'research-profile-execution', 'research-profile-execution-failed', 'public-action-confirmed', 'public-action-held', 'public-action-readback-updated', 'error-detected', 'notification-inbox-unavailable', 'profile-check-unavailable', 'worker-step-failed', 'research-profile-failed', 'research-profile-execution-failed'].includes(event.type))
    .map((event) => event.type === 'public-action-held' && publicVisible(event) && !verificationConfirmed(event)
      ? 'A public action is visible but lacks its rendered green Verified badge; it remains held.'
      : event.description);
  const scheduledWakes = buildScheduledWakeSummaries(normalizedEvents);
  const latestWorkflowSummary = normalizedEvents.slice().reverse()
    .map(event => event?.details?.workflowSummary)
    .find(summary => summary && typeof summary === 'object');
  const notificationPageCursorCommitted = latestWorkflowSummary?.notificationPageFullyProcessed === true &&
    latestWorkflowSummary?.notificationPageCursorStatus === 'committed';
  const cleanPending = pendingWork.map(cleanLine).filter(Boolean);
  const cleanProblems = problems.map(cleanLine).filter(Boolean).filter(problem =>
    !(notificationPageCursorCommitted &&
      problem === 'Notification scanning is incomplete; the current page or post must be completed before advancing the saved cursor.')
  );
  if (counts.initialCommentsDraftFailures > 0) {
    cleanProblems.push(`${counts.initialCommentsDraftFailures} initial discussion comment draft(s) were rejected and not published.`);
  }
  if (counts.initialCommentsFirstPassFailures > 0) {
    cleanProblems.push(`${counts.initialCommentsFirstPassFailures} of ${firstPassAttempts} initial discussion draft(s) needed a repair or failed on the first pass; ${counts.initialCommentsRepairedAccepted} were accepted after repair.`);
  }
  const failureReasonSummary = Object.entries(counts.initialCommentDraftFailureReasons ?? {})
    .map(([reason, count]) => `${reason} ${count}`).join(', ');
  if (failureReasonSummary) cleanProblems.push(`Initial discussion draft failure reasons: ${failureReasonSummary}.`);
  const qaFailureSummary = Object.entries(counts.initialCommentDraftQaFailures ?? {})
    .map(([reason, count]) => `${reason} ${count}`).join(', ');
  if (qaFailureSummary) cleanProblems.push(`Initial discussion QA checks failed: ${qaFailureSummary}.`);
  if (counts.heldItems > 0) {
    cleanProblems.push('Held work remains unfinished; this heartbeat cannot be reported as PASS.');
  }
  if (counts.commentActionsNotVisible > 0) {
    cleanProblems.push(counts.commentActionsNotVisible + ' attempted comment action(s) lack exact public listing evidence; keep them GET-only and do not resubmit. Badge verification remains a separate diagnostic and does not change publication status.');
  }
  if (counts.unclassifiedNotificationsHeld > 0) {
    cleanProblems.push(counts.unclassifiedNotificationsHeld + ' unfamiliar notification(s) were held for safe classification; no reply or retirement was attempted.');
  }
  if (counts.notificationPageContinuations > 0 || counts.notificationPostContinuations > 0) {
    cleanProblems.push(notificationPageCursorCommitted
      ? 'The current notification page was fully processed and its cursor was committed; additional notification pages or post/comment follow-up remain queued for later natural heartbeats.'
      : 'Notification scanning is incomplete; the current page or post must be completed before advancing the saved cursor.');
  }
  const resourceSnapshot = structuredClone(resourceUsage ?? {});
  const resourceLock = status === 'allowance-exhausted' ? {
    resource: cleanLine(resourceLockInput?.resource) ?? 'Cloudflare Free daily resource allowance',
    resetAt: resourceLockInput?.resetAt
      ? validTime(resourceLockInput.resetAt, 'allowance reset time')
      : nextUtcMidnight(updated),
    ...(cleanLine(resourceLockInput?.reason) ? { reason: cleanLine(resourceLockInput.reason) } : {})
  } : null;
  const activitySnapshot = normalizeDailyActivity(dailyActivity, updated);
  const dailyCommentCapacity = summarizeDailyCommentCapacity(activitySnapshot);
  const dailyPostCountUnavailable = activitySnapshot?.originalPosts?.status === 'unavailable' ||
    activitySnapshot?.originalPosts?.used === null;
  const plannedCommentPacingPending = normalizedEvents.some(event =>
    event.type === 'worker-step-finished' && event.details?.status === 'deferred' &&
    event.details?.reason === 'comment-daily-pacing');
  const sharedCommentBudgetUnavailable = normalizedEvents.some(event =>
    event.type === 'worker-step-finished' && event.details?.status === 'deferred' &&
    event.details?.reason === 'shared-comment-reply-budget-unavailable');
  const safeCapacityDeferralPending = dailyPostCountUnavailable ||
    plannedCommentPacingPending || sharedCommentBudgetUnavailable;
  if (dailyPostCountUnavailable) {
    cleanProblems.push('The durable daily original-post count is unavailable; this heartbeat cannot PASS.');
  }
  if (plannedCommentPacingPending) {
    cleanProblems.push('Comment work is deliberately paced across the shared daily allowance and remains queued for a later scheduled wake.');
  }
  if (sharedCommentBudgetUnavailable) {
    cleanProblems.push('The shared comment budget could not be read; new comment actions remain held until a fresh budget read succeeds.');
  }
  // Exact public visibility is diagnostic evidence; PASS additionally requires
  // the rendered green Verified badge for every post/comment/reply action.
  const verificationPending = counts.publicActionsAttempted > counts.publicActionsVisible ||
    counts.publicActionsVisible > counts.publicActionsConfirmed ||
    hasVisibleButUnverifiedActions;
  if (verificationPending) {
    cleanProblems.push('One or more public actions lack exact visibility or rendered green Verified badge proof; those actions remain held and this heartbeat cannot PASS.');
  }
  if (dailyCommentCapacity?.status === 'NOT VERIFIED') {
    cleanProblems.push('The exhausted daily comment/reply allowance lacks complete public readback evidence; this heartbeat cannot PASS.');
  }
  const socialPulse = buildSocialPulse(normalizedEvents);
  const heartbeatIsFinal = ['completed', 'completed-with-holds', 'failed', 'allowance-exhausted', 'paused', 'held']
    .includes(status);
  // Reaching a daily comment cap is normal capacity use, not a failure by
  // itself. It is a failure only when the allowance was spent on held or
  // publicly unverified actions.
  const deferredByDailyAiExhaustion = normalizedEvents.some(event =>
    /(?:ai-post-)?daily-neuron-quota-exhausted/u.test(String(event.details?.reason ?? '')));
  const hasNonCapacityDeferredWork = normalizedEvents.some(event =>
    event.type === 'worker-step-finished' && event.details?.status === 'deferred' &&
    !['notification-reply-daily-limit', 'shared-comment-reply-daily-limit',
      'comment-daily-pacing', 'shared-comment-reply-budget-unavailable',
      'post-count-readback-unavailable'].includes(event.details?.reason) &&
    !(publicVisible(event) && event.details?.reason === 'comment-visible-verification-pending'));
  const onlyDailyCapacityPending = !safeCapacityDeferralPending && dailyCommentCapacity?.status === 'PASS' &&
    counts.heldItems === 0 && counts.unclassifiedNotificationsHeld === 0 && counts.notificationRetirementFailures === 0 &&
    !['partial', 'unavailable'].includes(socialPulse.status) &&
    counts.initialCommentsDraftFailures === 0 && counts.notificationDraftFailures === 0 &&
    !deferredByDailyAiExhaustion && counts.errors === 0 &&
    counts.publicActionsAttempted === counts.publicActionsVisible &&
    counts.commentActionsNotVisible === 0 &&
    counts.verificationChallengeFailures === 0 && !hasNonCapacityDeferredWork;
  const failedOutcome = status === 'failed' || status === 'allowance-exhausted' || status === 'held' || status === 'paused' ||
    counts.heldItems > 0 || counts.unclassifiedNotificationsHeld > 0 || counts.notificationRetirementFailures > 0 ||
    ['partial', 'unavailable'].includes(socialPulse.status) ||
    counts.initialCommentsDraftFailures > 0 || counts.notificationDraftFailures > 0 ||
    deferredByDailyAiExhaustion || counts.errors > 0 ||
    counts.publicActionsAttempted > counts.publicActionsVisible ||
    counts.commentActionsNotVisible > 0 ||
    counts.verificationChallengeFailures > 0 || ['FAIL', 'NOT VERIFIED'].includes(dailyCommentCapacity?.status) ||
    verificationPending || hasNonCapacityDeferredWork ||
    (status === 'completed-with-holds' && !onlyDailyCapacityPending && !safeCapacityDeferralPending);
  const outcome = heartbeatIsFinal
    ? (failedOutcome ? 'FAIL' : safeCapacityDeferralPending ? 'NOT VERIFIED' : 'PASS')
    : null;
  const workflowPublicActionHistory = Array.isArray(workflowSummary?.publicActionEvidenceHistory)
    ? workflowSummary.publicActionEvidenceHistory : [];
  const lastAttemptedWorkflowAction = workflowPublicActionEvents
    .filter(event => event.type === 'public-action-attempted' ||
      event.details?.attempted === true || Number(event.details?.publicWrites) > 0).at(-1);
  const lastAttemptedWorkflowHistoryAction = workflowPublicActionHistory
    .filter(action => action?.attempted === true || Number(action?.publicWrites) > 0).at(-1);
  const lastAttemptedWorkflowJobId = lastAttemptedWorkflowAction?.details?.jobId ??
    lastAttemptedWorkflowAction?.details?.actionId ??
    lastAttemptedWorkflowHistoryAction?.jobId ??
    lastAttemptedWorkflowHistoryAction?.actionId ?? null;
  const reportWorkflowSummary = workflowSummary ? {
    ...structuredClone(workflowSummary),
    publicActionJobId: lastAttemptedWorkflowJobId ??
      (workflowPublicActionHistory.length || workflowPublicActionEvents.length
        ? null : workflowSummary.publicActionJobId ?? null)
  } : null;

  const proof = {
    heartbeatId: heartbeatId.trim(),
    eventIds: normalizedEvents.map((event) => event.id),
    notificationIds: normalizedEvents.map((event) => event.details?.notificationId).filter(Boolean),
    researchSourceIds: normalizedEvents.map((event) => event.details?.sourceId).filter(Boolean),
    notificationReadFailures: normalizedEvents
      .filter((event) => event.type === 'notification-inbox-unavailable')
      .map((event) => ({
        at: event.at,
        reason: event.details?.reason ?? null,
        errorCode: event.details?.errorCode ?? null,
        sourceErrorCode: event.details?.sourceErrorCode ?? null,
        errorStatus: event.details?.errorStatus ?? null,
        failureCategory: event.details?.failureCategory ?? null,
        errorEndpoint: event.details?.errorEndpoint ?? null,
        retryAttempts: Number.isSafeInteger(event.details?.retryAttempts) && event.details.retryAttempts >= 0
          ? event.details.retryAttempts : null
      })),
    notificationContinuity: normalizedEvents
      .filter(event => event.details?.notificationContinuity && typeof event.details.notificationContinuity === 'object')
      .map(event => ({
        at: event.at,
        wakeSlot: event.details?.wakeSlot ?? null,
        ...structuredClone(event.details.notificationContinuity)
      })),
    notificationInbox: normalizedEvents
      .filter((event) => event.type === 'notification-inbox-checked')
      .map((event) => ({
        wakeSlot: event.details?.wakeSlot ?? null,
        unreadCount: event.details?.unreadCount ?? null,
        notificationPagesRead: event.details?.notificationPagesRead ?? 0,
        notificationPagesRemaining: event.details?.notificationPagesRemaining === true,
        postsAvailableInPage: event.details?.postsAvailableInPage ?? 0,
        postsSelected: event.details?.postsSelected ?? 0,
        postsChecked: event.details?.postsChecked ?? 0,
        postsRemainingInPage: event.details?.postsRemainingInPage === true,
        commentsChecked: event.details?.commentsChecked ?? 0,
        homeActivityCommentsReported: event.details?.homeActivityCommentsReported ?? 0,
        homeActivityReadStatus: event.details?.homeActivityReadStatus ?? 'not-recorded',
        homeActivityPostsAvailable: event.details?.homeActivityPostsAvailable ?? null,
        notificationInboxReadFailed: event.details?.notificationInboxReadFailed === true,
        notificationInboxErrorCode: event.details?.errorCode ?? null,
        notificationInboxErrorStatus: event.details?.errorStatus ?? null,
        notificationInboxFailureCategory: event.details?.failureCategory ?? null,
        notificationInboxErrorEndpoint: event.details?.errorEndpoint ?? null,
        commentsRecoveredFromHomeActivity: event.details?.commentsRecoveredFromHomeActivity ?? 0,
        homeActivityPostDiagnostics: structuredClone(event.details?.homeActivityPostDiagnostics ?? []),
        pendingNotificationRecordsLoaded: event.details?.pendingNotificationRecordsLoaded ?? 0,
        pendingNotificationReplyJobs: event.details?.pendingNotificationReplyJobs ?? 0,
        notificationReplyDraftBudget: event.details?.notificationReplyDraftBudget ?? 0,
        draftingPausedByBacklog: event.details?.draftingPausedByBacklog === true,
        draftingPausedByCooldown: event.details?.draftingPausedByCooldown === true,
        notificationDraftPacingAvailable: event.details?.notificationDraftPacingAvailable === true,
        notificationDraftPacingSaved: event.details?.notificationDraftPacingSaved === true,
        notificationDraftCooldownActive: event.details?.notificationDraftCooldownActive === true,
        notificationDraftCooldownUntil: event.details?.notificationDraftCooldownUntil ?? null,
        draftAttempts: event.details?.draftAttempts ?? 0,
        draftLimitReached: event.details?.draftLimitReached === true,
        replyJobsCreated: event.details?.replyJobsCreated ?? 0,
        alreadyHandled: event.details?.alreadyHandled ?? 0,
        pendingWork: event.details?.pendingWork ?? 0,
        warnings: event.details?.warnings ?? 0
      })),
    notificationInboxDiagnostics: normalizedEvents
      .filter(event => ['notification-inbox-checked', 'notification-inbox-unavailable'].includes(event.type))
      .slice(-3)
      .map(event => ({
        at: event.at,
        available: event.details?.available === true,
        inboxReadFailed: event.details?.notificationInboxReadFailed === true,
        inboxReadDeferredForBudget: event.details?.notificationInboxReadDeferredForBudget === true,
        durableBacklogAvailable: typeof event.details?.durableBacklogAvailable === 'boolean'
          ? event.details.durableBacklogAvailable : null,
        notificationReplyProcessingHeld: typeof event.details?.notificationReplyProcessingHeld === 'boolean'
          ? event.details.notificationReplyProcessingHeld : null,
        errorCode: event.details?.errorCode ?? null,
        sourceErrorCode: event.details?.sourceErrorCode ?? null,
        errorStatus: event.details?.errorStatus ?? null,
        failureCategory: event.details?.failureCategory ?? null,
        errorEndpoint: event.details?.errorEndpoint ?? null,
        platformError: event.details?.platformError ?? null,
        platformHint: event.details?.platformHint ?? null,
        responseBodyKind: event.details?.responseBodyKind ?? null,
        homeActivityReadStatus: event.details?.homeActivityReadStatus ?? 'not-recorded',
        homeActivityReadErrorCode: event.details?.homeActivityReadErrorCode ?? null,
        homeActivityReadErrorStatus: event.details?.homeActivityReadErrorStatus ?? null,
        homeActivityReadFailureCategory: event.details?.homeActivityReadFailureCategory ?? null,
        homeActivityReadErrorEndpoint: event.details?.homeActivityReadErrorEndpoint ?? null,
        homeActivityReadPlatformError: event.details?.homeActivityReadPlatformError ?? null,
        homeActivityReadPlatformHint: event.details?.homeActivityReadPlatformHint ?? null,
        homeActivityPostsAvailable: Number.isSafeInteger(event.details?.homeActivityPostsAvailable)
          ? event.details.homeActivityPostsAvailable : null,
        pendingNotificationRecordsLoaded: event.details?.pendingNotificationRecordsLoaded ?? null,
        pendingNotificationReplyJobs: event.details?.pendingNotificationReplyJobs ?? null,
        pageCursorPersisted: event.details?.notificationPageCursorPersisted ?? null,
        pageCursorAdvanced: event.details?.notificationPageCursorAdvanced === true,
        pageCursorHasMore: event.details?.notificationPageCursorHasMore ?? null
      })),
    researchProfiles: researchProfileEvents
      .map((event) => {
        const summary = event.details?.summary && typeof event.details.summary === 'object' &&
          !Array.isArray(event.details.summary) ? event.details.summary : {};
        const requestBudgets = event.details?.requestBudgets ?? event.details?.research?.requestBudgets ?? summary.requestBudgets;
        const discussionSourceDiagnostics = event.details?.discussionSourceDiagnostics ??
          event.details?.research?.discussionSourceDiagnostics ?? summary.discussionSourceDiagnostics;
        const discussionSources = event.details?.discussionSources ??
          event.details?.research?.discussionSources ?? summary.discussionSources;
        const feedScanDetails = event.details?.feedScanDetails ??
          event.details?.research?.feedScanDetails ?? summary.feedScanDetails ?? summary.feedScans;
        return {
          profile: event.details?.profile ?? event.details?.workProfile ?? null,
          outcome: event.details?.outcome ?? event.details?.status ?? (event.type === 'research-profile-execution-failed' ? 'failed' : event.type === 'research-profile-execution' ? 'completed' : event.type),
          workerRunId: event.details?.workerRunId ?? null,
          agentsFound: event.details?.agentsFound ?? summary.agentsFound ?? 0,
          feedItemsFound: event.details?.feedItemsFound ?? summary.feedItemsFound ?? 0,
          feedScans: event.details?.feedScans ?? summary.feedScans ?? 0,
          discussionsFound: event.details?.discussionsFound ?? summary.discussionsFound ?? 0,
          initialThreadsChecked: event.details?.initialThreadsChecked ?? summary.initialThreadsChecked ?? 0,
          initialCommentsQueued: event.details?.initialCommentsQueued ?? summary.initialCommentsQueued ?? 0,
          initialCommentsSkipped: event.details?.initialCommentsSkipped ?? summary.initialCommentsSkipped ?? 0,
          initialCommentsDraftFailures: event.details?.initialCommentsDraftFailures ?? summary.initialCommentsDraftFailures ?? 0,
          initialCommentsFirstPassAccepted: event.details?.initialCommentsFirstPassAccepted ?? summary.initialCommentsFirstPassAccepted ?? null,
          initialCommentsFirstPassFailures: event.details?.initialCommentsFirstPassFailures ?? summary.initialCommentsFirstPassFailures ?? null,
          initialCommentsRepairedAccepted: event.details?.initialCommentsRepairedAccepted ?? summary.initialCommentsRepairedAccepted ?? null,
          initialCommentDraftFailureReasons: event.details?.initialCommentDraftFailureReasons ?? summary.initialCommentDraftFailureReasons ?? {},
          initialCommentDraftQaFailures: event.details?.initialCommentDraftQaFailures ?? summary.initialCommentDraftQaFailures ?? {},
          followJobsQueued: event.details?.followJobsQueued ?? summary.followJobsQueued ?? 0,
          followCandidatesEligible: event.details?.followCandidatesEligible ?? summary.followCandidatesEligible ?? 0,
          followPlanning: (event.details?.followPlanning ?? summary.followPlanning) &&
            typeof (event.details?.followPlanning ?? summary.followPlanning) === 'object' &&
            !Array.isArray(event.details?.followPlanning ?? summary.followPlanning)
            ? event.details?.followPlanning ?? summary.followPlanning : null,
          warningCount: event.details?.warningCount ?? summary.warningCount ?? summary.warnings ?? 0,
          ...(requestBudgets && typeof requestBudgets === 'object' && !Array.isArray(requestBudgets)
            ? { requestBudgets: structuredClone(requestBudgets) } : {}),
          ...(discussionSourceDiagnostics && typeof discussionSourceDiagnostics === 'object' &&
            !Array.isArray(discussionSourceDiagnostics)
            ? { discussionSourceDiagnostics: structuredClone(discussionSourceDiagnostics) } : {}),
          ...(Array.isArray(discussionSources) && discussionSources.length > 0
            ? { discussionSources: structuredClone(discussionSources.slice(0, 20)) } : {}),
          ...(Array.isArray(feedScanDetails) && feedScanDetails.length > 0
            ? { feedScanDetails: structuredClone(feedScanDetails.slice(0, 20)) } : {})
        };
      }),
    scheduledWakes: structuredClone(scheduledWakes),
    dailyActivity: activitySnapshot ? structuredClone(activitySnapshot) : null,
    workerRunIds: [...new Set(normalizedEvents.map((event) => event.details?.workerRunId).filter(value => typeof value === 'string' && value.trim()))],
    actionIds: actionEvents.map((event) => event.details?.actionId).filter(Boolean),
    jobIds: [...new Set([
      ...normalizedEvents.map((event) => event.details?.jobId).filter(Boolean),
      ...workflowSummaryEvents.flatMap(item => Array.isArray(item.summary.jobIds) ? item.summary.jobIds : [])
    ].filter(value => typeof value === 'string' && value.trim()))],
    workflowSummary: reportWorkflowSummary,
    ...(evidence && typeof evidence === 'object' ? structuredClone(evidence) : {})
  };
  if (workflowSummary?.workProfile) {
    proof.researchProfiles.push({
      profile: workflowSummary.workProfile,
      outcome: workflowSummary.workflowStatus === 'errored' ? 'failed'
        : workflowSummary.researchPhaseCheckpointed === true ? 'completed'
          : workflowSummary.researchStepStatus ?? 'incomplete',
      workerRunId: heartbeatId.trim(),
      workflowSteps: workflowSummary.workflowStepCount ?? null,
      researchStepsExecuted: workflowSummary.researchStepsExecuted ?? 0,
      protectedResearchStatus: workflowSummary.protectedResearchStatus ?? null,
      protectedResearchSteps: workflowSummary.protectedResearchSteps ?? 0,
      requestBudgets: workflowSummary.requestBudgets ?? {}
    });
    proof.notificationInbox.push({
      wakeSlot: scheduledSlot,
      unreadCount: null,
      notificationPagesRead: workflowSummary.notificationPagesRead ?? null,
      notificationPagesRemaining: typeof workflowSummary.notificationPageHasMore === 'boolean'
        ? workflowSummary.notificationPageHasMore : null,
      postsAvailableInPage: workflowSummary.notificationPagePostCount ?? null,
      postsSelected: null,
      postsChecked: workflowSummary.notificationPostsChecked ?? null,
      postsRemainingInPage: null,
      postQueueMorePending: workflowSummary.postQueueStatus === 'more-pending'
        ? true : workflowSummary.postQueueStatus === 'complete' ? false : null,
      commentsChecked: null,
      notificationCommentWorkUnitsProcessed: workflowSummary.notificationCommentWorkUnitsProcessed ?? null,
      notificationInboxReadFailed: ['failed', 'unavailable'].includes(workflowSummary.notificationInboxReadStatus)
        ? true : workflowSummary.notificationInboxReadStatus === 'available' ? false : null,
      pendingNotificationRecordsLoaded: workflowSummary.notificationItemsPersisted ?? null,
      pendingNotificationReplyJobs: workflowSummary.notificationReplyJobsPersisted ?? null,
      draftAttempts: workflowSummary.notificationReplyDraftAttempts ?? null,
      replyJobsCreated: null,
      replyJobsPersisted: workflowSummary.notificationReplyJobsPersisted ?? null,
      pendingReplyWork: workflowSummary.replyWorkPendingCount ?? null,
      warnings: workflowSummary.notificationUnclassifiedItems ?? null,
      notificationPageFullyProcessed: typeof workflowSummary.notificationPageFullyProcessed === 'boolean'
        ? workflowSummary.notificationPageFullyProcessed : null,
      notificationPageCursorStatus: workflowSummary.notificationPageCursorStatus ?? 'not-recorded',
      notificationCategoryCounts: workflowSummary.notificationCategoryCounts
        ? structuredClone(workflowSummary.notificationCategoryCounts) : null
    });
    proof.notificationInboxDiagnostics.push({
      at: scheduledSlot,
      available: workflowSummary.notificationInboxReadStatus === 'available'
        ? true : ['failed', 'unavailable'].includes(workflowSummary.notificationInboxReadStatus) ? false : null,
      inboxReadFailed: ['failed', 'unavailable'].includes(workflowSummary.notificationInboxReadStatus)
        ? true : workflowSummary.notificationInboxReadStatus === 'available' ? false : null,
      inboxReadDeferredForBudget: workflowSummary.notificationInboxReadStatus === 'deferred'
        ? true : ['available', 'failed', 'unavailable'].includes(workflowSummary.notificationInboxReadStatus) ? false : null,
      error: workflowSummary.notificationInboxReadError &&
        typeof workflowSummary.notificationInboxReadError === 'object' &&
        !Array.isArray(workflowSummary.notificationInboxReadError)
        ? structuredClone(workflowSummary.notificationInboxReadError) : null,
      homeActivityReadStatus: typeof workflowSummary.homeActivityStatus === 'string'
        ? workflowSummary.homeActivityStatus : 'not-recorded',
      homeActivityPostsAvailable: Number.isSafeInteger(workflowSummary.homeActivityPostsAvailable)
        ? workflowSummary.homeActivityPostsAvailable : null,
      pendingNotificationReplyJobs: Number.isSafeInteger(workflowSummary.notificationReplyJobsPersisted)
        ? workflowSummary.notificationReplyJobsPersisted : null,
      pendingReplyWork: Number.isSafeInteger(workflowSummary.replyWorkPendingCount)
        ? workflowSummary.replyWorkPendingCount : null,
      replySelectionStatus: workflowSummary.notificationReplyStatus ?? 'not-recorded',
      eligibleReplyCandidates: Number.isSafeInteger(workflowSummary.notificationReplySelectedCount)
        ? workflowSummary.notificationReplySelectedCount : null,
      expiredReplyNotifications: Number.isSafeInteger(workflowSummary.notificationReplyExpiredCount)
        ? workflowSummary.notificationReplyExpiredCount : null,
      replyExpiryWarnings: Array.isArray(workflowSummary.notificationReplyExpiryWarnings)
        ? workflowSummary.notificationReplyExpiryWarnings.slice(0, 5) : [],
      durableBacklogAvailable: workflowSummary.notificationPageHasMore === true ||
        workflowSummary.postQueueStatus === 'more-pending' ? true
        : workflowSummary.notificationPageHasMore === false || workflowSummary.postQueueStatus === 'complete' ? false : null,
      notificationReplyProcessingHeld: typeof workflowSummary.notificationReplyStatus === 'string'
        ? ['held', 'failed', 'deferred', 'step-ceiling', 'unavailable', 'available'].includes(workflowSummary.notificationReplyStatus)
        : Number.isSafeInteger(workflowSummary.replyWorkPendingCount)
          ? workflowSummary.replyWorkPendingCount > 0 : null,
      pageCursorPersisted: workflowSummary.notificationPageCursorStatus === 'committed'
        ? true : ['held', 'skipped', 'deferred'].includes(workflowSummary.notificationPageCursorStatus) ? false : null,
      pageCursorAdvanced: workflowSummary.notificationPageCursorStatus === 'committed'
        ? true : ['held', 'skipped', 'deferred'].includes(workflowSummary.notificationPageCursorStatus) ? false : null,
      pageCursorHasMore: typeof workflowSummary.notificationPageHasMore === 'boolean'
        ? workflowSummary.notificationPageHasMore : null
    });
    proof.notificationContinuity.push({
      wakeSlot: scheduledSlot,
      pendingWorkCount: workflowSummary.replyWorkPendingCount ?? null,
      replySelectionStatus: workflowSummary.notificationReplyStatus ?? 'not-recorded',
      eligibleReplyCandidates: Number.isSafeInteger(workflowSummary.notificationReplySelectedCount)
        ? workflowSummary.notificationReplySelectedCount : null,
      expiredReplyNotifications: Number.isSafeInteger(workflowSummary.notificationReplyExpiredCount)
        ? workflowSummary.notificationReplyExpiredCount : null,
      replyExpiryWarnings: Array.isArray(workflowSummary.notificationReplyExpiryWarnings)
        ? workflowSummary.notificationReplyExpiryWarnings.slice(0, 5) : [],
      postsRemainingInPage: workflowSummary.notificationPageFullyProcessed === true
        ? false : workflowSummary.notificationPageFullyProcessed === false ? true : null,
      pageCursorPersisted: workflowSummary.notificationPageCursorStatus === 'committed'
        ? true : ['held', 'skipped', 'deferred'].includes(workflowSummary.notificationPageCursorStatus) ? false : null,
      pageCursorAdvanced: workflowSummary.notificationPageCursorStatus === 'committed'
        ? true : ['held', 'skipped', 'deferred'].includes(workflowSummary.notificationPageCursorStatus) ? false : null,
      pageCursorHasMore: typeof workflowSummary.notificationPageHasMore === 'boolean'
        ? workflowSummary.notificationPageHasMore : null,
      durableBacklogAvailable: workflowSummary.notificationPageHasMore === true ||
        workflowSummary.postQueueStatus === 'more-pending' ? true
        : workflowSummary.notificationPageHasMore === false || workflowSummary.postQueueStatus === 'complete' ? false : null,
      inboxReadFailed: ['failed', 'unavailable'].includes(workflowSummary.notificationInboxReadStatus)
        ? true : workflowSummary.notificationInboxReadStatus === 'available' ? false : null
    });
  }
  const notificationWarnings = normalizedEvents
    .filter(isNotificationWarningEvent)
    .map(event => ({
      at: event.at,
      description: cleanLine(event.description)
    }))
    .filter(item => item.description);
  const deferredWork = normalizedEvents
    .filter(event => event.type === 'worker-step-finished' && event.details?.status === 'deferred')
    .map(event => ({
      at: event.at,
      reason: cleanLine(event.details?.reason) ?? 'unspecified',
      description: describeDeferredReason(cleanLine(event.details?.reason)),
      jobId: cleanLine(event.details?.jobId)
    }));
  const publicActionReadbacks = actionEvents
    .filter(event => isPublicActionEvent(event) || event.type === 'public-action-readback-updated')
    .filter(event => typeof event.details?.actionId === 'string')
    .map(event => ({
      at: event.at,
      actionId: event.details.actionId,
      jobId: cleanLine(event.details?.jobId),
      actionKind: cleanLine(event.details?.actionKind ?? event.details?.jobKind),
      jobState: cleanLine(event.details?.jobState),
      publicReadbackStatus: cleanLine(event.details?.publicReadbackStatus),
      publicReadbackVisible: event.details?.publicReadbackVisible === true ||
        ['visible', 'visible-unverified'].includes(event.details?.publicReadbackStatus),
      publicVerificationStatus: cleanLine(event.details?.publicVerificationStatus) ?? 'unknown',
      renderedVerificationStatus: cleanLine(event.details?.renderedVerificationStatus) ?? 'unknown',
      renderedBadgeEvidence: event.details?.renderedBadgeEvidence &&
        typeof event.details.renderedBadgeEvidence === 'object'
        ? structuredClone(event.details.renderedBadgeEvidence) : null,
      readbackSource: cleanLine(event.details?.readbackSource ?? event.details?.publicReadbackSource),
      threadListed: event.details?.threadListed === true,
      profileListed: event.details?.profileListed === true,
      renderedListed: event.details?.renderedListed === true,
      parentRelationConfirmed: event.details?.parentRelationConfirmed === true,
      profileReadbackSource: cleanLine(event.details?.profileReadbackSource),
      remoteId: cleanLine(event.details?.remoteId),
      readbackAt: cleanLine(event.details?.readbackAt),
      resolution: cleanLine(resolutionState(event))
    }));
  const isUnverifiedPublicAction = event => requiresPublicVerification(event) &&
    !verificationConfirmed(event) &&
    !(publicActionKey(event) !== null && verifiedPublicActionKeys.has(publicActionKey(event)));
  const heldPublicActions = [...new Map(actionEvents
    .filter(event => ['public-action-held', 'public-action-readback-updated'].includes(event.type) &&
      (!isPubliclyVisibleAction(event) || isUnverifiedPublicAction(event)))
    .map(event => [publicActionKey(event) ?? 'event:' + String(event.id), event])).values()]
    .map(event => ({
      at: event.at,
      description: cleanLine(event.description) ?? 'A public action remains held for public readback.',
      actionKind: cleanLine(event.details?.actionKind),
      actionId: cleanLine(event.details?.actionId),
      publicReadbackStatus: cleanLine(event.details?.publicReadbackStatus),
      publicVerificationStatus: cleanLine(event.details?.publicVerificationStatus)
    }));
  const visibleButUnverifiedActions = [...new Map(actionEvents
    .filter(event => isPublicActionEvent(event) && isPubliclyVisibleAction(event) &&
      isUnverifiedPublicAction(event))
    .map(event => [publicActionKey(event) ?? 'event:' + String(event.id), event])).values()]
    .map(event => ({
      at: event.at,
      description: cleanLine(event.description) ??
        'A public action is visible but lacks its rendered green Verified badge; it remains held.',
      actionKind: cleanLine(event.details?.actionKind),
      actionId: cleanLine(event.details?.actionId),
      publicReadbackStatus: cleanLine(event.details?.publicReadbackStatus),
      publicVerificationStatus: cleanLine(event.details?.publicVerificationStatus)
    }));
  const report = {
    heartbeatId: heartbeatId.trim(),
    socialPulse,
    notificationWarnings,
    deferredWork,
    publicActionReadbacks,
    heldPublicActions,
    visibleButUnverifiedActions,
    startedAt: start,
    updatedAt: updated,
    finishedAt: finish,
    stoppedAt: stoppedAt === null ? null : validTime(stoppedAt, 'heartbeat stopped time'),
    scheduledSlot: scheduledSlot === null ? null : validTime(scheduledSlot, 'scheduled slot'),
    status,
    statusText: STATUS_TEXT[status],
    outcome,
    ...(resourceLock ? { resourceLock } : {}),
    counts,
    workflowSummary: reportWorkflowSummary ? structuredClone(reportWorkflowSummary) : null,
    whatHappened: descriptions,
    scheduledWakes,
    stillWaiting: cleanPending,
    problems: cleanProblems,
    resourceWarnings: normalizedEvents
      .filter((event) => isResourceWarningEvent(event.type, event.details ?? {}))
      .map((event) => {
        const classified = classifyErrorDetails(event.type, {
          ...(event.details ?? {}),
          error: true
        });
        return {
          eventId: event.id,
          occurredAt: event.at,
          errorCode: classified.errorCode,
          errorDescription: classified.errorDescription,
          errorCategory: classified.errorCategory,
          severity: classified.severity ?? 'warning',
          retryable: classified.retryable === true,
          affectedTask: classified.affectedTask ?? affectedTaskForError(event.type, event.details ?? {}),
          nextStep: classified.nextStep ?? nextStepForErrorCategory(classified.errorCategory ?? 'resource'),
          resolutionStatus: classified.resolutionStatus ?? 'open'
        };
      }),
    errorDetails: normalizedEvents
      .filter((event) => isGenuineErrorEvent(event.type, event.details ?? {}))
      .map((event) => ({
        eventId: event.id,
        occurredAt: event.at,
        errorCode: event.details?.errorCode ?? 'RST-UNK-001',
        errorDescription: cleanLine(event.details?.errorDescription) ?? event.description,
        errorCategory: event.details?.errorCategory ?? 'unknown',
        severity: event.details?.severity ?? 'error',
        retryable: event.details?.retryable === true,
        affectedTask: event.details?.affectedTask ?? affectedTaskForError(event.type, event.details ?? {}),
        nextStep: event.details?.nextStep ?? nextStepForErrorCategory(event.details?.errorCategory ?? 'unknown'),
        resolutionStatus: event.details?.resolutionStatus ?? 'open',
        ...(event.details?.sourceErrorCode ? { sourceErrorCode: event.details.sourceErrorCode } : {}),
        ...(typeof event.details?.sourceErrorFrame === 'string' &&
          /^[A-Za-z0-9_.-]+\.js:\d+:\d+$/u.test(event.details.sourceErrorFrame)
          ? { sourceErrorFrame: event.details.sourceErrorFrame } : {})
      })),
    resourceUsage: resourceSnapshot,
    dailyActivity: activitySnapshot,
    dailyCommentCapacity,
    profileCheck: profileCheckSnapshot,
    proof
  };
  report.plainEnglish = formatHeartbeatReport(report);
  return report;
}

export function formatHeartbeatReport(report) {
  if (!report || typeof report !== 'object' || !STATUS_TEXT[report.status]) {
    throw new TypeError('valid heartbeat report required');
  }
  if (report.status === 'allowance-exhausted') {
    const resetAt = report.resourceLock?.resetAt
      ? validTime(report.resourceLock.resetAt, 'allowance reset time')
      : nextUtcMidnight(report.updatedAt);
    const resource = cleanLine(report.resourceLock?.resource) ?? 'Cloudflare Free daily resource allowance';
    return [
      "RUSTY'S HEARTBEAT REPORT",
      'Result: FAIL',
      `Rusty has run out of his ${resource}.`,
      `It resets at ${resetAt.slice(11, 16)} UTC (in ${remainingTimeText(resetAt, report.updatedAt)}).`,
      'Next scheduled heartbeat: 00:15 UTC, only if any separate safety hold has cleared.',
      ...dailyActivityLines(report)
    ].join('\n');
  }
  const lines = [
    "RUSTY'S HEARTBEAT REPORT",
    report.outcome ? `Result: ${report.outcome}` : `Status: ${report.statusText ?? STATUS_TEXT[report.status]}`,
    `Started: ${report.startedAt}`,
    `Last updated: ${report.updatedAt}`,
    `Finished: ${report.finishedAt ?? 'Not finished yet'}`,
    `Stopped at: ${report.stoppedAt ?? 'Not stopped'}`,
    `Heartbeat reference: ${report.heartbeatId}`,
    '',
    'WHAT RUSTY DID'
  ];
  const did = Array.isArray(report.whatHappened) ? report.whatHappened : [];
  lines.push(...(did.length ? did.map((line) => `- ${line}`) : ['- No completed work has been recorded yet.']));
  lines.push('', 'SCHEDULED WAKE ACTIVITY');
  const wakes = Array.isArray(report.scheduledWakes) ? report.scheduledWakes : [];
  if (wakes.length) {
    for (const wake of wakes) {
      const profiles = (wake.researchProfiles ?? []).map(item =>
        `Profile ${String(item.profile ?? '?').toUpperCase()} ${item.outcome ?? 'unknown'}`
      );
      const workflowActivity = wake.workflowRuns > 0
        ? `; ${wake.workflowSteps ?? 'not recorded'} Workflow step(s)` : '';
      lines.push(`- ${wake.wakeSlot}: ${wake.workerSteps ?? 0} worker step(s)${workflowActivity}; ${profiles.length ? profiles.join(', ') : 'no research profile recorded'}; ${wake.notificationChecks ?? 'not recorded'} inbox check(s), ${wake.notificationsSeen ?? 'not recorded'} notifications seen, ${wake.notificationCommentWorkUnitsProcessed ?? 'not recorded'} comment work unit(s), ${wake.notificationPostContinuations ?? 'not recorded'} post queue continuation(s); ${wake.publicActionsAttempted ?? 0} attempted, ${wake.publicActionsVisible ?? 0} publicly visible, ${wake.publicActionsConfirmed ?? 0} publicly confirmed, ${wake.publicActionsHeld ?? 0} held, ${wake.publicActionsPendingVerification ?? 0} badge metadata pending, ${wake.publicActionsReadbackOnly ?? 0} readback-only recovery.`);
      for (const budget of wake.internalActionBudgets ?? []) {
        const shared = budget.sharedBudget;
        if (shared) {
          lines.push(`  Action budget: ${budget.actionKind ?? 'unknown'}; ${budget.reservationReason ?? 'no limit reason'}; combined ${shared.committed ?? 'unknown'}/${shared.limit ?? 'unknown'} (joined discussions ${shared.joinedDiscussionCommitted ?? 'unknown'}, other comments/replies ${shared.sharedLedgerCommitted ?? 'unknown'}).`);
        } else {
          lines.push(`  Action budget: ${budget.actionKind ?? 'unknown'}; ${budget.reservationReason ?? 'no limit reason'}; limiting bucket(s): ${(budget.limitingBuckets ?? []).join(', ') || 'not supplied'}.`);
        }
      }
      for (const budget of wake.notificationReplyBudgets ?? []) {
        const lane = budget.actionBudget;
        lines.push(`  Notification-reply allowance: ${lane?.committed ?? 'unknown'}/${lane?.limit ?? 'unknown'} used; ${budget.reservationReason ?? 'no limit reason'}.`);
      }
    }
  } else {
    lines.push('- No separate scheduled-wake details were recorded.');
  }
  lines.push('', 'DEFERRED WORK');
  const notificationContinuity = report.proof?.notificationContinuity?.at(-1);
  if (notificationContinuity) {
    const yesNo = value => value === true ? 'yes' : value === false ? 'no' : 'not recorded';
    lines.push(`- Inbox checkpoint: ${notificationContinuity.pendingWorkCount ?? 'unknown'} pending item(s); current page remains open: ${yesNo(notificationContinuity.postsRemainingInPage)}; page cursor persisted: ${yesNo(notificationContinuity.pageCursorPersisted)}; cursor advanced: ${yesNo(notificationContinuity.pageCursorAdvanced)}; more pages: ${yesNo(notificationContinuity.pageCursorHasMore)}; durable backlog: ${yesNo(notificationContinuity.durableBacklogAvailable)}; inbox read failed: ${yesNo(notificationContinuity.inboxReadFailed)}.`);
  } else {
    lines.push('- Inbox cursor and pending-work checkpoint: NOT VERIFIED from this heartbeat evidence.');
  }
  const deferredWork = Array.isArray(report.deferredWork) ? report.deferredWork : [];
  lines.push(...(deferredWork.length
    ? deferredWork.map(item => `- ${item.description ?? 'Work was deferred.'} (reason code: ${item.reason ?? 'unspecified'})${item.jobId ? ` (job ${item.jobId})` : ''}`)
    : ['- No deferred worker steps recorded.']));
  const discoverySources = report.workflowSummary?.discussionSourceDiagnostics;
  if (Array.isArray(discoverySources) && discoverySources.length) {
    const sourceSummary = discoverySources.slice(0, 7).map(item => {
      const detailCode = item.reason ?? item.errorCode ?? item.failureCategory;
      const detailStatus = Number.isSafeInteger(item.errorStatus) ? ` ${item.errorStatus}` : '';
      return `${item.source ?? 'unknown'}=${item.status ?? 'unknown'} (${Number.isSafeInteger(item.itemCount) ? item.itemCount : 0})${detailCode ? ` [${detailCode}${detailStatus}]` : ''}`;
    });
    lines.push(`- Protected discussion discovery sources: ${sourceSummary.join('; ')}.`);
  } else if (report.workflowSummary?.workProfile === 'b') {
    lines.push('- Protected discussion discovery source-by-source results: NOT RECORDED in this heartbeat.');
  }
  lines.push('', 'PUBLIC ACTION READBACK EVIDENCE');
  const publicActionReadbacks = Array.isArray(report.publicActionReadbacks) ? report.publicActionReadbacks : [];
  lines.push(...(publicActionReadbacks.length
    ? publicActionReadbacks.map(item => {
        const badgeRequired = ['post', 'ordinary-comment', 'notification-reply', 'thread-participation']
          .includes(item.actionKind);
        const badge = !badgeRequired ? 'rendered badge not required for this action'
          : item.renderedBadgeEvidence
            ? (item.renderedBadgeEvidence.found === true && item.renderedBadgeEvidence.verified === true
              ? 'green Verified badge confirmed'
              : item.renderedBadgeEvidence.found === true ? 'rendered item found; green badge not confirmed'
                : 'rendered badge not found')
            : 'rendered badge evidence not available';
        return '- ' + item.actionKind + ' ' + item.actionId +
          '; public readback: ' + (item.publicReadbackStatus ?? 'unknown') +
          '; visible: ' + (item.publicReadbackVisible ? 'yes' : 'no') +
          '; verification: ' + (item.publicVerificationStatus ?? 'unknown') +
          '; rendered: ' + (item.renderedVerificationStatus ?? 'unknown') +
          '; ' + badge +
          (item.readbackSource ? '; source: ' + item.readbackSource : '') +
          (item.remoteId ? '; Moltbook item: ' + item.remoteId : '') + '.';
      })
    : ['- NOT AVAILABLE: no per-action public readback evidence was recorded in this heartbeat.']));
  lines.push('', 'PUBLIC ACTIONS HELD FOR VERIFICATION');
  const heldPublicActions = Array.isArray(report.heldPublicActions) ? report.heldPublicActions : [];
  lines.push(...(heldPublicActions.length
    ? heldPublicActions.map(item => `- ${item.description}${item.actionKind ? ` [${item.actionKind}${item.actionId ? ' ' + item.actionId : ''}]` : ''}${item.publicReadbackStatus ? `; public readback: ${item.publicReadbackStatus}` : ''}${item.publicVerificationStatus ? `; verification: ${item.publicVerificationStatus}` : ''}.`)
    : ['- No public actions are currently held in this heartbeat.']));
  const visibleButUnverifiedActions = Array.isArray(report.visibleButUnverifiedActions) ? report.visibleButUnverifiedActions : [];
  lines.push('', 'PUBLIC ACTIONS VISIBLE BUT UNVERIFIED — HELD');
  lines.push(...(visibleButUnverifiedActions.length
    ? visibleButUnverifiedActions.map(item => `- ${item.description}${item.actionKind ? ` [${item.actionKind}${item.actionId ? ' ' + item.actionId : ''}]` : ''}; public visibility: observed; rendered green Verified badge: ${item.publicVerificationStatus ?? 'not confirmed'}.`)
    : ['- No visible-but-unverified public actions recorded.']));
  lines.push('', 'MOLTBOOK CHALLENGE OUTCOME');
  lines.push(`- One-use answers rejected by Moltbook: ${report.counts?.verificationChallengeFailures ?? 0}.`);
  lines.push(`- Challenge candidates abandoned before any answer submission: ${report.counts?.challengeCandidatesAbandoned ?? 0}.`);
  lines.push('- An abandoned/uncertain challenge is not replayed; the candidate is dropped and independent work continues.');

  lines.push('', 'SOCIAL PULSE');
  const socialPulse = report.socialPulse ?? { status: 'not-checked', events: [], unavailable: [] };
  const socialStatus = socialPulse.status === 'checked' ? 'inbox checked'
    : socialPulse.status === 'partial' ? 'inbox partly checked'
      : socialPulse.status === 'unavailable' ? 'inbox unavailable'
        : 'not checked separately (notification processing is reported above)';
  lines.push(`- Status: ${socialStatus}.`);
  const socialEvents = Array.isArray(socialPulse.events) ? socialPulse.events : [];
  if (socialEvents.length) {
    for (const item of socialEvents) {
      const sender = item.authorName
        ? '@' + item.authorName + (item.actorId ? ' [account ID ' + item.actorId + ']' : ' [stable account ID not supplied]')
        : item.actorId ? 'account ID ' + item.actorId : 'account not identified by the source';
      lines.push(`- ${item.receivedAt ?? item.at}: ${item.type} from ${sender}.`);
      lines.push(`  Message: ${item.content ?? 'The source did not supply message text.'}${item.contentTruncated ? ' [message truncated]' : ''}`);
      if (item.postId || item.commentId) {
        lines.push(`  Public thread: post ${item.postId ?? 'not supplied'}; comment ${item.commentId ?? 'not supplied'}.`);
      }
      lines.push(`  Reply: ${item.replyStatus.replace(/[.!?]+$/u, '')}.`);
    }
  } else if (socialPulse.status === 'checked') {
    lines.push('- No new public social notifications were recorded in this heartbeat.');
  } else {
    lines.push('- No verified social activity can be reported from this heartbeat.');
  }
  for (const item of socialPulse.unavailable ?? []) lines.push(`- Not available: ${item}`);
  if (socialPulse.repeatActorsThisHeartbeat?.length) {
    lines.push('- Repeat interactions from the same verified account in this heartbeat: ' + socialPulse.repeatActorsThisHeartbeat
      .map(item => `@${item.actorName} [account ID ${item.actorId}] (${item.interactions})`).join(', ') + '.');
  } else {
    lines.push('- Repeat interactions from the same verified account in this heartbeat: none verified.');
  }
  if (socialPulse.repeatDisplayNamesUnverified?.length) {
    lines.push('- Repeated display names without a stable account ID (not treated as the same person): ' +
      socialPulse.repeatDisplayNamesUnverified.map(item => `@${item.actorName} (${item.interactions})`).join(', ') + '.');
  }
  if (socialPulse.newFollowers?.length) {
    lines.push('- Follow notifications: ' + socialPulse.newFollowers.map(item =>
      (item.actorName ? '@' + item.actorName : 'account name not supplied') +
      (item.identityVerified ? ' [account ID ' + item.actorId + ']' : ' [account ID not supplied]')
    ).join(', ') + '.');
  }
  if (socialPulse.pendingCount > 0) {
    lines.push(`- Saved pending notifications: ${socialPulse.pendingCount}. Older saved message text is not expanded in this report yet.`);
  }
  if (socialPulse.unclassifiedNotificationsHeld > 0) {
    lines.push(`- Unclassified notifications held: ${socialPulse.unclassifiedNotificationsHeld}; raw types: ${socialPulse.unclassifiedNotificationTypes.join(', ') || 'not supplied'}. No meaning was guessed.`);
  }
  if (socialPulse.relationshipNote) lines.push(`- Relationship history: ${socialPulse.relationshipNote}`);
  lines.push('', 'NOTIFICATION CHECK WARNINGS');
  const notificationWarnings = Array.isArray(report.notificationWarnings) ? report.notificationWarnings : [];
  lines.push(...(notificationWarnings.length
    ? notificationWarnings.map(item => `- ${item.description}`)
    : ['- No notification-check warnings recorded.']));
  const inboxDiagnostics = Array.isArray(report.proof?.notificationInboxDiagnostics)
    ? report.proof.notificationInboxDiagnostics : [];
  if (inboxDiagnostics.length) {
    lines.push('', 'NOTIFICATION ROUTE DIAGNOSTICS');
    for (const item of inboxDiagnostics) {
      const backlog = item.durableBacklogAvailable === true ? 'verified'
        : item.durableBacklogAvailable === false ? 'not verified' : 'not recorded';
      const replyState = item.notificationReplyProcessingHeld === true ? 'held'
        : item.notificationReplyProcessingHeld === false ? 'runnable' : 'not recorded';
      const pendingReplies = Number.isSafeInteger(item.pendingReplyWork)
        ? item.pendingReplyWork
        : Number.isSafeInteger(item.pendingNotificationReplyJobs) ? item.pendingNotificationReplyJobs : 'NOT AVAILABLE';
      const persistedReplyJobs = Number.isSafeInteger(item.pendingNotificationReplyJobs)
        ? item.pendingNotificationReplyJobs : 'NOT AVAILABLE';
      const homeActivityStatus = typeof item.homeActivityReadStatus === 'string'
        ? item.homeActivityReadStatus : 'NOT AVAILABLE';
      const homeActivityPosts = Number.isSafeInteger(item.homeActivityPostsAvailable)
        ? ` (${item.homeActivityPostsAvailable} posts)` : '';
      const inboxPlatformError = item.platformError ? `; platform response: ${item.platformError}` : '';
      const inboxPlatformHint = item.platformHint ? `; platform hint: ${item.platformHint}` : '';
      const inboxFailureCategory = item.failureCategory ? ` (${item.failureCategory})` : '';
      const inboxErrorCode = item.errorCode
        ? ` [${item.errorCode}]${item.sourceErrorCode && item.sourceErrorCode !== item.errorCode
          ? ` (${item.sourceErrorCode}${item.errorStatus ? ' / HTTP ' + item.errorStatus : ''})`
          : item.errorStatus ? ` / HTTP ${item.errorStatus}` : ''}`
        : item.errorStatus ? ` [HTTP ${item.errorStatus}]` : '';
      const homeError = item.homeActivityReadErrorCode
        ? `; /home error: ${item.homeActivityReadErrorCode}${item.homeActivityReadErrorStatus ? ' / HTTP ' + item.homeActivityReadErrorStatus : ''}${item.homeActivityReadFailureCategory ? ' (' + item.homeActivityReadFailureCategory + ')' : ''}${item.homeActivityReadErrorEndpoint ? ' at ' + item.homeActivityReadErrorEndpoint : ''}${item.homeActivityReadPlatformError ? ': ' + item.homeActivityReadPlatformError : ''}${item.homeActivityReadPlatformHint ? ' (hint: ' + item.homeActivityReadPlatformHint + ')' : ''}`
        : '';
      lines.push(`- ${item.at}: detailed inbox ${item.inboxReadFailed ? 'failed' : 'available'}${item.inboxReadDeferredForBudget ? ' (deferred by budget)' : ''}${inboxErrorCode}${inboxFailureCategory}${item.errorEndpoint ? ` at ${item.errorEndpoint}` : ''}${inboxPlatformError}${inboxPlatformHint}; /home activity ${homeActivityStatus}${homeActivityPosts}; saved reply work pending: ${pendingReplies}; persisted reply jobs: ${persistedReplyJobs}; durable backlog: ${backlog}; reply processing: ${replyState}; cursor advanced: ${item.pageCursorAdvanced ? 'yes' : 'no'}.`);
    }
  }
  lines.push('', 'STILL WAITING');
  const waiting = Array.isArray(report.stillWaiting) ? report.stillWaiting : [];
  lines.push(...(waiting.length ? waiting.map((line) => `- ${line}`) : ['- No waiting work was reported.']));
  lines.push('', 'GENUINE ERRORS');
  const errorDetails = Array.isArray(report.errorDetails) ? report.errorDetails : [];
  lines.push(...(errorDetails.length
    ? errorDetails.map((item) => `- ${item.errorCode}: ${item.errorDescription} [${item.severity}]. Affects: ${item.affectedTask ?? 'unknown task'}. Next: ${item.nextStep ?? 'the cause needs checking'}`)
    : ['- No genuine errors recorded.']));
  const resourceWarnings = Array.isArray(report.resourceWarnings) ? report.resourceWarnings : [];
  lines.push('', 'RESOURCE WARNINGS');
  lines.push(...(resourceWarnings.length
    ? resourceWarnings.map((item) => `- ${item.errorCode}: ${item.errorDescription} [${item.severity}]. Affects: ${item.affectedTask}. Next: ${item.nextStep}`)
    : ['- No resource warnings recorded.']));
  lines.push('', 'NOTES AND ITEMS NEEDING ATTENTION');
  const problems = Array.isArray(report.problems) ? report.problems : [];
  lines.push(...(problems.length ? problems.map((line) => `- ${line}`) : ['- No additional notes.']));
  lines.push('', 'RECORDED COUNTS');
  for (const [label, value] of Object.entries(report.counts ?? {})) {
    const displayValue = value === null || value === undefined ? 'not available'
      : value && typeof value === 'object' && !Array.isArray(value)
        ? Object.entries(value).map(([name, count]) => `${name} ${count}`).join(', ') || 'none recorded'
        : value;
    lines.push(`- ${label.replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`)}: ${displayValue}`);
  }
  lines.push('', 'DAILY ALLOWANCE');
  const allowanceEntries = Object.entries(report.resourceUsage ?? {}).filter(([name]) => name !== 'aiUsage');
  lines.push(...(allowanceEntries.length
    ? allowanceEntries.map(([name, value]) => {
        if (!value || typeof value !== 'object') return `- ${name}: ${String(value)}`;
        const used = value.used ?? 'unknown';
        const remaining = value.remaining ?? 'unknown';
        const pending = value.pending ?? 0;
        const uncertain = value.uncertain ?? 0;
        const label = name === 'aiNeurons' ? 'AI neurons'
          : name.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
        return `- ${label}: used ${used}; left ${remaining}; waiting ${pending}; uncertain ${uncertain}`;
      })
    : ['- No allowance snapshot was saved.']));
  const aiUsage = report.resourceUsage?.aiUsage;
  if (aiUsage && typeof aiUsage === 'object') {
    lines.push('', 'AI USE BY JOB');
    lines.push(`- AI calls recorded: ${aiUsage.calls ?? 'unknown'}; charged: ${aiUsage.committed ?? 'unknown'}; provider-measured: ${aiUsage.measured ?? 0}; estimated: ${aiUsage.estimated ?? 0}; left in working budget: ${aiUsage.remaining ?? 'unknown'}`);
    lines.push(`- Daily pace: ${aiUsage.paceStatus ?? 'unknown'}; projected full-day use: ${Math.round(aiUsage.projectedDailyUsage ?? 0)} of ${aiUsage.workingLimit ?? 'unknown'} Neurons`);
    for (const [purpose, value] of Object.entries(aiUsage.purposes ?? {})) {
      lines.push(`- ${purpose.replace(/-/g, ' ')}: ${value.calls} calls; measured ${value.measured}; estimated ${value.estimated}; waiting ${value.pending}; uncertain ${value.uncertain}`);
    }
  }
  lines.push(...dailyActivityLines(report));
  if (report.dailyCommentCapacity && report.dailyCommentCapacity.status !== 'NOT EXHAUSTED') {
    lines.push('', 'COMMENT CAPACITY');
    lines.push('- ' + report.dailyCommentCapacity.status + ': ' +
      (report.dailyCommentCapacity.exhaustedBuckets.join(', ') || 'daily comment/reply allowance') + ' reached.');
    lines.push('- ' + report.dailyCommentCapacity.note);
  }
  lines.push('', 'PROOF YOU CAN CHECK');
  lines.push(`- Saved heartbeat record: ${report.heartbeatId}`);
  lines.push(`- Profile checks attempted: ${report.counts?.profileChecks ?? 0}`);
  lines.push(`- Profile checks confirmed: ${report.counts?.profileChecksVerified ?? 0}`);
  lines.push(`- Profile checks unavailable: ${report.counts?.profileChecksUnavailable ?? 0}`);
  const profileFeed = report.profileCheck ?? {};
  lines.push(`- Public profile feed: ${Number.isInteger(profileFeed.publicRecentPostsCount) ? profileFeed.publicRecentPostsCount : 'not confirmed'} recent posts; ${Number.isInteger(profileFeed.publicRecentCommentsCount) ? profileFeed.publicRecentCommentsCount : 'not confirmed'} recent comments`);
  lines.push(`- Latest public post: ${profileFeed.latestPublicPostAt ?? 'not confirmed'}${profileFeed.latestPublicPostId ? ` (ID ${profileFeed.latestPublicPostId})` : ''}`);
  lines.push(`- Latest public comment: ${profileFeed.latestPublicCommentAt ?? 'not confirmed'}${profileFeed.latestPublicCommentId ? ` (ID ${profileFeed.latestPublicCommentId})` : ''}`);
  if (profileFeed.publicActivitySnapshot) {
    const rendered = profileFeed.publicActivitySnapshot.renderedProfileReadback ?? {};
    lines.push(`- Profile-list green Verified marks: ${profileFeed.publicListedVerifiedPostsCount ?? 'NOT AVAILABLE'} post(s); ${profileFeed.publicListedVerifiedCommentsCount ?? 'NOT AVAILABLE'} comment(s).`);
    lines.push(`- Rendered public profile readback: ${rendered.status ?? 'NOT AVAILABLE'}${rendered.reason ? ' (' + rendered.reason + ')' : ''}; parsed posts: ${rendered.postsParsed ?? 'NOT AVAILABLE'}.`);
  }
  lines.push(`- Workflow runs: ${report.counts?.workflowRuns ?? 0}; Workflow steps: ${report.counts?.workflowSteps ?? 'NOT AVAILABLE'}`);
  lines.push(`- Notifications seen: ${report.counts?.notificationsSeen ?? 'NOT AVAILABLE'}`);
  lines.push(`- Notifications processed: ${report.counts?.notificationItemsProcessed ?? 'NOT AVAILABLE'}; persisted: ${report.counts?.notificationItemsPersisted ?? 'NOT AVAILABLE'}; unclassified: ${report.counts?.notificationUnclassifiedItems ?? 'NOT AVAILABLE'}`);
  const notificationCategories = report.counts?.notificationCategoryCounts ?? {};
  if (Object.keys(notificationCategories).length) {
    lines.push('- Notification categories: ' + Object.entries(notificationCategories).map(([category, count]) => `${category} ${count}`).join(', '));
  }
  lines.push(`- Notification reply drafts accepted: ${report.counts?.notificationReplyDraftsAccepted ?? 'NOT AVAILABLE'}; reply jobs persisted: ${report.counts?.notificationReplyJobsPersisted ?? 'NOT AVAILABLE'}`);
  lines.push(`- Notification replies publicly visible (including unverified): ${report.counts?.notificationsReplied ?? 0}; Verified: ${report.counts?.notificationRepliesVerified ?? 0}`);
  lines.push(`- Notifications acknowledged after a reply: ${report.counts?.notificationsAcknowledged ?? 'NOT AVAILABLE'}`);
  lines.push(`- Notifications safely retired without a reply: ${report.counts?.notificationsRetired ?? 'NOT AVAILABLE'}`);
  const retiredCategories = report.counts?.notificationsRetiredByCategory ?? {};
  const retirementLabels = {
    reaction: 'Reactions — no reply needed',
    follow: 'New followers — no reply needed'
  };
  for (const [category, count] of Object.entries(retiredCategories)) {
    lines.push(`  - ${retirementLabels[category] ?? 'Other no-reply notifications'}: ${count}`);
  }
  lines.push(`- Notifications held because their type was not recognised: ${report.counts?.unclassifiedNotificationsHeld ?? 'NOT AVAILABLE'}`);
  lines.push(`- Notifications that could not be safely retired: ${report.counts?.notificationRetirementFailures ?? 'NOT AVAILABLE'}`);
  lines.push(`- Research items saved: ${report.counts?.researchItemsSaved ?? 'NOT AVAILABLE'}`);
  if (report.workflowSummary) {
    lines.push(`- Research Workflow: ${report.workflowSummary.researchStepStatus ?? 'not recorded'}; ${report.workflowSummary.researchStepsExecuted ?? 'NOT AVAILABLE'} research step(s); checkpointed: ${report.workflowSummary.researchPhaseCheckpointed === true ? 'yes' : report.workflowSummary.researchPhaseCheckpointed === false ? 'no' : 'not recorded'}; protected lane: ${report.workflowSummary.protectedResearchStatus ?? 'not recorded'} (${report.workflowSummary.protectedResearchSteps ?? 'NOT AVAILABLE'} step(s)).`);
  }
  const researchProfiles = Array.isArray(report.proof?.researchProfiles) ? report.proof.researchProfiles : [];
  if (researchProfiles.length) {
    lines.push('', 'RESEARCH REQUEST BUDGETS AND SOURCES');
    for (const profile of researchProfiles) {
      const budgets = profile.requestBudgets ?? {};
      const budgetLabel = key => budgets[key]
        ? `${budgets[key].used ?? 'unknown'}/${budgets[key].limit ?? 'unknown'}`
        : 'not available';
      lines.push(`- Profile ${String(profile.profile ?? '?').toUpperCase()}: optional research ${budgetLabel('optionalResearch')}; discussion discovery ${budgetLabel('discussionDiscovery')}; fresh thread reads ${budgetLabel('freshThreadReads')}.`);
      const sourceBlock = profile.discussionSourceDiagnostics;
      const sources = Array.isArray(sourceBlock?.sources) ? sourceBlock.sources
        : Array.isArray(profile.discussionSources) ? profile.discussionSources
          : Array.isArray(sourceBlock) ? sourceBlock : [];
      for (const source of sources) {
        const httpStatus = Number.isSafeInteger(source.errorStatus) ? ` / HTTP ${source.errorStatus}` : '';
        const category = source.failureCategory ? ` (${source.failureCategory})` : '';
        const endpoint = source.endpoint ? ` at ${source.endpoint}` : '';
        const platformError = source.platformError ? `: ${source.platformError}` : '';
        const platformHint = source.platformHint ? ` Hint: ${source.platformHint}` : '';
        const fallback = source.fallbackUsed
          ? ` (public fallback used${source.fallbackErrorCode ? `: ${source.fallbackErrorCode}` : ''})` : '';
        lines.push(`  - ${source.source ?? 'discussion source'}: ${source.status ?? 'unknown'}${fallback}${source.errorCode ? ' [' + source.errorCode + httpStatus + ']' : httpStatus}${category}${endpoint}${platformError}${platformHint}.`);
      }
      for (const feed of profile.feedScanDetails ?? []) {
        lines.push(`  - RSS ${feed.feedId ?? 'feed'}: ${feed.status ?? 'unknown'}${feed.errorCode ? ' [' + feed.errorCode + ']' : ''}.`);
      }
    }
  }
  lines.push(`- Event records: ${report.proof?.eventIds?.length ?? 0}`);
  lines.push(`- Worker runs: ${report.proof?.workerRunIds?.length ?? 0}`);
  lines.push(`- Public action records: ${report.proof?.actionIds?.length ?? 0}`);
  lines.push(`- Job records: ${report.proof?.jobIds?.length ?? 0}`);
  for (const [label, values] of [
    ['Event IDs', report.proof?.eventIds],
    ['Worker run IDs', report.proof?.workerRunIds],
    ['Public action IDs', report.proof?.actionIds],
    ['Job IDs', report.proof?.jobIds]
  ]) {
    if (Array.isArray(values) && values.length) lines.push(`- ${label}: ${values.join(', ')}`);
  }
  return lines.join('\n');
}

export async function saveHeartbeatProgress(repository, {
  heartbeatId, startedAt, at, reportAt = at, status = 'in-progress', scheduledSlot = null,
  event, pendingWork = [], problems = [], resourceUsage = {}, dailyActivity = null, evidence = {}
}) {
  if (!repository || typeof repository.recordHeartbeatEvent !== 'function' ||
      typeof repository.listHeartbeatEvents !== 'function' ||
      typeof repository.saveHeartbeatReport !== 'function') {
    throw new TypeError('heartbeat report storage is incomplete');
  }
  const savedEvent = createHeartbeatEvent(event);
  if (savedEvent.heartbeatId !== heartbeatId) throw new Error('event belongs to a different heartbeat');
  const eventSave = await repository.recordHeartbeatEvent(savedEvent);
  if (eventSave?.saved !== true) throw new Error('heartbeat event was not confirmed as saved');
  const events = await repository.listHeartbeatEvents(heartbeatId, 500);
  const updatedAt = validTime(reportAt, 'reportAt');
  const finishedAt = ['completed', 'completed-with-holds'].includes(status) ? updatedAt : null;
  const stoppedAt = ['paused', 'held', 'failed', 'allowance-exhausted'].includes(status) ? updatedAt : null;
  const report = buildHeartbeatReport({
    heartbeatId, startedAt, updatedAt, finishedAt, stoppedAt, status, scheduledSlot,
    events, pendingWork, problems, resourceUsage, dailyActivity, evidence
  });
  const reportSave = await repository.saveHeartbeatReport(report);
  if (reportSave?.saved !== true) throw new Error('heartbeat report was not confirmed as saved');
  return { report, text: report.plainEnglish };
}

export async function readLatestHeartbeatReport(repository) {
  if (!repository || typeof repository.listHeartbeatReports !== 'function') {
    throw new TypeError('heartbeat report listing is incomplete');
  }
  const reports = await repository.listHeartbeatReports(1);
  if (!Array.isArray(reports)) throw new TypeError('heartbeat report listing returned an invalid result');
  const report = reports[0] ?? null;
  if (!report) return null;
  return { report, text: formatHeartbeatReport(report) };
}

export async function readHeartbeatReport(repository, heartbeatId) {
  if (!repository || typeof repository.getHeartbeatReport !== 'function' ||
      typeof repository.listHeartbeatEvents !== 'function') {
    throw new TypeError('heartbeat report reading is incomplete');
  }
  const report = await repository.getHeartbeatReport(heartbeatId);
  if (!report) return null;
  const events = await repository.listHeartbeatEvents(heartbeatId, 500);
  return { report, events, text: formatHeartbeatReport(report) };
}
