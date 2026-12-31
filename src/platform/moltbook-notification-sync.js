import { isAiWritingProof } from '../content/ai-writing-proof.js';
import { isD1DailyResourceLimitError } from '../persistence/d1-resource-errors.js';
import { isCompleteMoltbookNotificationReplyDraft as isCompleteNotificationReply } from '../content/moltbook-comment-draft.js';
import { createJob, transitionJob } from '../domain/jobs.js';
import { buildInspirationContext } from '../content/inspiration-context.js';
import { sanitiseWritingExampleReview } from '../content/writing-quality-spec.js';
import { getSharedCommentReplyBudget } from '../domain/shared-comment-reply-budget.js';

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function dataRoot(response) {
  const root = object(response);
  return object(root?.data) ?? root;
}

function authorName(comment) {
  return comment?.author?.name ?? comment?.author_name ?? comment?.agent?.name ?? null;
}

function* flattenComments(rows) {
  // Yield lazily: when inbox targets have all been found, older comments and
  // their reply trees are never traversed or copied into a second array.
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    yield effectiveParentId && !explicitParentId
      ? { ...item, parent_id: effectiveParentId }
      : item;
    const ownId = commentId(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({
        item: reply,
        inheritedParentId: ownId
      });
    }
  }
}

function isPrivateMessageNotification(item) {
  if (!object(item)) return false;
  const typeValues = [
    item.type, item.notification_type, item.notificationType,
    item.kind, item.event_type, item.eventType, item.activity_type,
    item.activityType, item.action
  ].filter((value) => typeof value === 'string');
  if (typeValues.some((value) =>
    /(?:message|conversation|\bdm\b)/iu.test(value)
  )) return true;
  if (item.is_private === true || item.isPrivate === true || item.direct_message === true ||
      item.directMessage === true || item.private === true) return true;
  const hasPublicCommentTarget = Boolean(
    item.post_id ?? item.post?.id ?? item.target_post_id ?? item.target?.post_id
  ) && Boolean(
    item.comment_id ?? item.comment?.id ?? item.target_comment_id ?? item.target?.comment_id
  );
  return !hasPublicCommentTarget && Boolean(item.message_id ?? item.messageId ?? item.conversation_id ?? item.conversationId);
}

// Keep this list limited to exact no-reply event names confirmed by an
// observed Moltbook response fixture or an authoritative API contract.
// A live 2026-12-23 inbox response contained `new_follower` with a stable ID
// and timestamp but no post/comment target. Record and retire it as a follower
// notice; never turn it into a follow-back or public reply.
const NO_REPLY_NOTIFICATION_TYPES = new Map([
  ['new_follower', 'follower']
]);
const REPLY_NOTIFICATION_TYPES = new Set([
  'mention', 'comment', 'reply', 'comment_reply',
  'reply_to_post', 'reply_to_comment', 'post_comment'
]);

function normalizedNotificationType(item) {
  if (!object(item)) return null;
  const value = [
    item.type, item.notification_type, item.notificationType,
    item.kind, item.event_type, item.eventType, item.activity_type,
    item.activityType, item.action
  ].find(candidate => typeof candidate === 'string' && candidate.trim());
  return typeof value === 'string'
    ? value.trim().toLowerCase().replace(/[\s-]+/gu, '_')
    : null;
}

function noReplyNotificationCategory(item) {
  const type = normalizedNotificationType(item);
  return type ? NO_REPLY_NOTIFICATION_TYPES.get(type) ?? null : null;
}

function stableNotificationEventId(item) {
  const value = item?.id ?? item?.event_id ?? item?.eventId ??
    item?.notification_id ?? item?.notificationId ?? null;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function safePublicInboxWorkflowItem(item) {
  const id = stableNotificationEventId(item);
  if (!id) throw new TypeError('public inbox Workflow item requires a stable event ID');
  const type = normalizedNotificationType(item);
  const postId = item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? null;
  const commentId = item?.comment_id ?? item?.comment?.id ?? item?.target_comment_id ?? item?.target?.comment_id ?? null;
  const safe = { id };
  if (type) safe.type = type;
  if (typeof postId === 'string' && postId.trim() && postId.length <= 160) safe.post_id = postId.trim();
  if (typeof commentId === 'string' && commentId.trim() && commentId.length <= 160) safe.comment_id = commentId.trim();
  const receivedAt = item?.created_at ?? item?.createdAt ?? item?.received_at ?? item?.receivedAt;
  if (typeof receivedAt === 'string' && Number.isFinite(Date.parse(receivedAt))) {
    safe.created_at = new Date(Date.parse(receivedAt)).toISOString();
  }
  const actor = object(item?.author) ?? object(item?.actor) ?? object(item?.agent) ?? null;
  const name = typeof actor?.name === 'string' ? actor.name.slice(0, 120) : null;
  const actorId = actor?.id ?? item?.author_id ?? item?.actor_id ?? null;
  if (name || (typeof actorId === 'string' && actorId.length <= 160)) {
    safe.author = {
      ...(name ? { name } : {}),
      ...(typeof actorId === 'string' && actorId.trim() && actorId.length <= 160 ? { id: actorId } : {})
    };
  }
  // Only an explicitly recognised public reply event with both public target
  // IDs may carry comment text into a durable Workflow snapshot. Unknown event
  // payloads are held for classification, but their text is never retained.
  const publicReply = Boolean(type && REPLY_NOTIFICATION_TYPES.has(type) &&
    safe.post_id && safe.comment_id);
  const content = item?.content ?? item?.comment?.content ?? item?.target?.comment?.content;
  if (publicReply && typeof content === 'string') safe.content = content.slice(0, 16_000);
  return Object.freeze(safe);
}

function isUnclassifiedTypedNotification(item) {
  if (!object(item) || isPrivateMessageNotification(item)) return false;
  const type = normalizedNotificationType(item);
  return Boolean(type && !NO_REPLY_NOTIFICATION_TYPES.has(type) && !REPLY_NOTIFICATION_TYPES.has(type));
}

function commentText(comment) {
  return comment?.content ?? comment?.text ?? null;
}

function isDeletedComment(comment) {
  return comment?.is_deleted === true || comment?.isDeleted === true ||
    Boolean(comment?.deleted_at ?? comment?.deletedAt);
}

function commentId(comment) {
  const id = comment?.id ?? comment?.comment_id ?? null;
  return typeof id === 'string' && id.trim() ? id.trim() : null;
}

function postId(row) {
  const id = row?.post_id ?? row?.id ?? null;
  return typeof id === 'string' && id.trim() ? id.trim() : null;
}

function publicHomeActivity(response) {
  const root = dataRoot(response);
  const rows = Array.isArray(root?.activity_on_your_posts) ? root.activity_on_your_posts : [];
  return rows.map((row) => ({
    postId: typeof row?.post_id === 'string' ? row.post_id.trim() : '',
    newNotificationCount: Number.isSafeInteger(row?.new_notification_count)
      ? row.new_notification_count : Number.isSafeInteger(Number(row?.new_notification_count))
        ? Number(row.new_notification_count) : 0,
    latestAt: iso(row?.latest_at)
  })).filter((row) => row.postId && row.newNotificationCount > 0);
}

/**
 * Classify one already-fetched inbox page without performing reads, writes or
 * advancing cursors. Keeping this pure makes page classification independently
 * resumable from later per-notification and per-post processing steps.
 */
/** Select a bounded, resumable comment-processing unit from one post. */
export function selectNotificationPostWorkUnit(postIds, processedPostIds, limit = 1) {
  if (!Array.isArray(postIds)) throw new TypeError('notification post IDs must be an array');
  if (!(processedPostIds instanceof Set)) throw new TypeError('processed notification post IDs must be a Set');
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError('notification post work-unit limit must be from 1 to 100');
  }
  const seen = new Set();
  const remaining = [];
  for (const value of postIds) {
    const id = typeof value === 'string' ? value.trim() : '';
    if (!id || id.length > 160 || /[\u0000-\u001f]/u.test(id) ||
        seen.has(id) || processedPostIds.has(id)) continue;
    seen.add(id);
    remaining.push(id);
  }
  const items = remaining.slice(0, limit);
  return {
    items,
    hasMore: remaining.length > items.length,
    remainingCount: Math.max(0, remaining.length - items.length)
  };
}

/**
 * Build the bounded post order for the resumable notification Workflow.
 * /home posts lead; saved notification replies and retry markers are
 * interleaved so one stale post cannot starve fresh work.
 */
export function planNotificationPostQueueWorkUnit({
  homeActivityRows = [],
  pendingNotifications = [],
  retryStates = [],
  currentPagePostIds = [],
  lastPostId = null,
  lastPostPageCursor = null,
  lastPostPagePostIds = [],
  pageCursor = null,
  now,
  limit = 9
} = {}) {
  const checkedAt = iso(now);
  if (!checkedAt) throw new TypeError('notification post queue requires a valid checked-at timestamp');
  if (!Array.isArray(homeActivityRows) || !Array.isArray(pendingNotifications) ||
      !Array.isArray(retryStates) || !Array.isArray(currentPagePostIds)) {
    throw new TypeError('notification post queue inputs must be arrays');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError('notification post queue limit must be from 1 to 100');
  }
  if (lastPostId !== null && (typeof lastPostId !== 'string' || !lastPostId.trim())) {
    throw new TypeError('notification post queue cursor must be null or a non-empty post ID');
  }
  const validPageCursor = value => value === null ||
    (typeof value === 'string' && value.length <= 512 && !/[\u0000-\u001f]/u.test(value));
  if (!validPageCursor(pageCursor) || !validPageCursor(lastPostPageCursor) ||
      !Array.isArray(lastPostPagePostIds) || lastPostPagePostIds.length > 100 ||
      lastPostPagePostIds.some(id => typeof id !== 'string' || !id.trim() ||
        id.length > 160 || /[\u0000-\u001f]/u.test(id))) {
    throw new TypeError('notification post queue page-bound cursor is invalid');
  }

  const homeByPost = new Map();
  for (const row of homeActivityRows) {
    const id = typeof row?.postId === 'string' ? row.postId.trim() : '';
    const count = row?.newNotificationCount;
    if (!id || id.length > 160 || /[\u0000-\u001f]/u.test(id) ||
        !Number.isSafeInteger(count) || count < 1 || count > 200 ||
        isNotificationReplyExpired(row.latestAt, checkedAt)) continue;
    homeByPost.set(id, {
      postId: id,
      newNotificationCount: count,
      latestAt: iso(row.latestAt)
    });
  }

  const notificationsByPost = new Map();
  for (const item of pendingNotifications) {
    if (!item || item.acknowledgedAt || item.expiredAt || item.retiredAt ||
        isNotificationReplyExpired(item.receivedAt, checkedAt)) continue;
    const post = typeof item.postId === 'string' ? item.postId.trim() : '';
    const comment = typeof item.commentId === 'string' ? item.commentId.trim() : '';
    if (!post || post.length > 160 || /[\u0000-\u001f]/u.test(post) ||
        !comment || comment.length > 160 || /[\u0000-\u001f]/u.test(comment)) continue;
    if (!notificationsByPost.has(post)) notificationsByPost.set(post, []);
    const list = notificationsByPost.get(post);
    if (!list.some(entry => entry.commentId === comment)) {
      list.push({
        commentId: comment,
        eventType: typeof item.eventType === 'string' ? item.eventType : null
      });
    }
  }

  const retryByPost = new Map();
  for (const state of retryStates) {
    const id = typeof state?.postId === 'string' ? state.postId.trim() : '';
    if (!id || id.length > 160 || /[\u0000-\u001f]/u.test(id)) continue;
    retryByPost.set(id, state);
  }
  const homeIds = [...homeByPost.keys()];
  const notificationIds = [...notificationsByPost.keys()];
  const retryIds = [...retryByPost.keys()];
  const pageIds = currentPagePostIds
    .filter(id => typeof id === 'string' && id.trim() && id.length <= 160 &&
      !/[\u0000-\u001f]/u.test(id))
    .map(id => id.trim());
  // Workflow inbox reads can shrink or expand the same API page to fit the
  // remaining durable-step budget. Retain its stable ordered inventory with
  // the scan cursor so a narrower later view does not restart at item one.
  const sameInboxPage = lastPostPagePostIds.length > 0 &&
    lastPostPageCursor === pageCursor;
  const isPrefix = (prefix, values) =>
    prefix.length <= values.length && prefix.every((id, index) => id === values[index]);
  const pageInventoryConflict = sameInboxPage &&
    !isPrefix(lastPostPagePostIds, pageIds) && !isPrefix(pageIds, lastPostPagePostIds);
  let stablePagePostIds = pageIds;
  // Legacy cursors without page metadata retain their post-ID anchor when it
  // is still present in the current ordered inventory. New page-bound cursors
  // reset only when their saved inbox page token changes.
  let effectiveLastPostId = lastPostPagePostIds.length === 0 ? lastPostId : null;
  if (sameInboxPage && !pageInventoryConflict) {
    stablePagePostIds = lastPostPagePostIds.length >= pageIds.length
      ? [...lastPostPagePostIds] : [...pageIds];
    effectiveLastPostId = lastPostId;
  }
  // Saved page IDs anchor cursor position only. They are not new runnable work
  // unless they are present in this GET page or another live retry lane.
  const postIds = [...new Set([...pageIds, ...notificationIds, ...homeIds, ...retryIds])];
  const postIdSet = new Set(postIds);
  const homePriority = new Set(homeIds);
  const orderedPostIds = [...new Set([...stablePagePostIds, ...postIds])].sort((a, b) =>
    Number(homePriority.has(b)) - Number(homePriority.has(a))
  );
  const cursorIndex = effectiveLastPostId === null ? -1 : orderedPostIds.indexOf(effectiveLastPostId);
  const afterCursor = cursorIndex >= 0 ? orderedPostIds.slice(cursorIndex + 1) : orderedPostIds;
  // Home activity is a priority forward-scan lane, not a retry lane. Only
  // choose home posts still after the durable scan cursor; otherwise a
  // persistent home snapshot would reselect its first post on every wake.
  const currentPagePostIdSet = new Set(currentPagePostIds
    .filter(id => typeof id === 'string' && id.trim())
    .map(id => id.trim()));
  // Saved notifications belonging to the inbox page currently being drained
  // are forward-scan work, not retries. Putting them in the retry lane causes
  // the first page post to be selected ahead of the durable cursor on every
  // wake, so later page posts can never be reached. Only saved notifications
  // outside the current page belong in this independent retry lane.
  const retryNotificationIds = notificationIds.filter(id => !currentPagePostIdSet.has(id));
  const retryPrioritySet = new Set([...retryIds, ...retryNotificationIds]);
  const retryPostIds = [...new Set([
    ...homeIds.filter(id => afterCursor.includes(id)),
    ...retryIds,
    ...retryNotificationIds
  ])]
    .filter(id => orderedPostIds.includes(id))
    .slice(0, limit > 2 ? Math.floor(limit / 3) : 1);
  const retryPriority = new Set(retryPostIds);
  const pendingBeforeCursor = cursorIndex >= 0
    ? orderedPostIds.slice(0, cursorIndex + 1).filter(id =>
        retryByPost.has(id) || notificationsByPost.has(id))
    : [];
  const normalScanOrder = [
    ...afterCursor.filter(id => postIdSet.has(id) && !retryPriority.has(id)),
    ...pendingBeforeCursor.filter(id => postIdSet.has(id) && !retryPriority.has(id))
  ];
  // The inbox page remains open only for posts whose comment-page work has
  // not passed the durable scan cursor, plus explicit retry checkpoints that
  // still need comment-page work. A notification awaiting reply acknowledgement
  // must not keep its already-processed inbox page pinned.
  const currentPagePendingPostIds = [...new Set([
    ...afterCursor.filter(id => currentPagePostIdSet.has(id)),
    ...pendingBeforeCursor.filter(id =>
      currentPagePostIdSet.has(id) && retryByPost.has(id))
  ])];
  const scanOrder = [];
  let retryIndex = 0;
  let normalPostsSinceRetry = 0;
  const firstHomePriorityRetry = retryPostIds.find(id => homePriority.has(id)) ?? null;
  if (firstHomePriorityRetry) {
    scanOrder.push(firstHomePriorityRetry);
    retryIndex = retryPostIds.indexOf(firstHomePriorityRetry) + 1;
  }
  if (limit <= 1 && retryIndex === 0 && retryPostIds.length > 0) {
    scanOrder.push(retryPostIds[retryIndex++]);
  }
  const normalPostsBeforeRetry = limit > 2 ? 2 : 1;
  for (const id of normalScanOrder) {
    scanOrder.push(id);
    normalPostsSinceRetry += 1;
    if (normalPostsSinceRetry >= normalPostsBeforeRetry && retryIndex < retryPostIds.length) {
      scanOrder.push(retryPostIds[retryIndex++]);
      normalPostsSinceRetry = 0;
    }
  }
  while (retryIndex < retryPostIds.length) scanOrder.push(retryPostIds[retryIndex++]);

  if (pageInventoryConflict) {
    return Object.freeze({
      posts: Object.freeze([]),
      hasMore: true,
      remainingCount: 1,
      nextScanCursor: null,
      currentPagePendingPostIds: Object.freeze([]),
      pagePostIds: Object.freeze([]),
      pageInventoryConflict: true,
      scanOrder: Object.freeze([])
    });
  }
  const selected = selectNotificationPostWorkUnit(scanOrder, new Set(), limit);
  const posts = selected.items.map(postIdValue => {
    const home = homeByPost.get(postIdValue);
    const notifications = notificationsByPost.get(postIdValue) ?? [];
    const retry = retryByPost.get(postIdValue);
    return Object.freeze({
      postId: postIdValue,
      postNotifiedCommentIds: Object.freeze(notifications.map(item => item.commentId).slice(0, 200)),
      homeReportedCount: home?.newNotificationCount ?? 0,
      homeLatestAt: home?.latestAt ?? null,
      eventType: notifications.find(item => item.eventType)?.eventType ?? null,
      pageCursor: retry?.cursor ?? null,
      processedCommentIds: Object.freeze(Array.isArray(retry?.processedCommentIds)
        ? retry.processedCommentIds.filter(id => typeof id === 'string').slice(-500) : []),
      isPrioritizedRetry: retryPrioritySet.has(postIdValue) &&
        (!currentPagePostIdSet.has(postIdValue) || retryByPost.has(postIdValue))
    });
  });
  return Object.freeze({
    posts: Object.freeze(posts),
    hasMore: selected.hasMore,
    remainingCount: selected.remainingCount,
    orderedPostIds: Object.freeze(orderedPostIds),
    currentPagePendingPostIds: Object.freeze(currentPagePendingPostIds),
    pagePostIds: Object.freeze(stablePagePostIds),
    pageInventoryConflict,
    scanOrder: Object.freeze(scanOrder),
    nextScanCursor: (() => {
      const normalPosts = posts.filter(post => post.isPrioritizedRetry !== true);
      return normalPosts.length ? normalPosts[normalPosts.length - 1].postId : null;
    })(),
    expiredHomeActivityPostIds: Object.freeze(homeActivityRows
      .filter(row => isNotificationReplyExpired(row?.latestAt, checkedAt))
      .map(row => typeof row?.postId === 'string' ? row.postId.trim() : '')
      .filter(Boolean))
  });
}

export function selectNotificationCommentWorkUnit(selectedComments, processedCommentIds, limit = 1) {
  if (!(selectedComments instanceof Map)) throw new TypeError('selected notification comments must be a Map');
  if (!(processedCommentIds instanceof Set)) throw new TypeError('processed notification comment IDs must be a Set');
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) throw new TypeError('notification comment work-unit limit must be from 1 to 200');
  const remaining = [...selectedComments.values()].filter(item =>
    typeof item?.id === 'string' && item.id &&
    (!processedCommentIds.has(item.id) || item.resumePending === true)
  );
  return Object.freeze({
    items: remaining.slice(0, limit),
    hasMore: remaining.length > limit,
    remainingCount: Math.max(0, remaining.length - limit)
  });
}

/**
 * Select one resumable comment from a single fetched post page. The selector
 * is pure: it does not read, write, draft, acknowledge or advance any cursor.
 */
export function selectNotificationPostCommentWorkUnit({
  comments,
  postNotifiedCommentIds = [],
  processedCommentIds = [],
  processedCommentIdsThisWake = [],
  homeReportedCount = 0,
  pendingNotifications = [],
  agentName,
  homeLatestAt = null,
  limit = 1
} = {}) {
  const asSet = (value, label) => {
    if (value instanceof Set) return new Set(value);
    if (Array.isArray(value)) return new Set(value);
    throw new TypeError(label + ' must be an array or Set');
  };
  if (!Array.isArray(comments)) throw new TypeError('notification post comments must be an array');
  if (!Array.isArray(pendingNotifications)) throw new TypeError('pending notification records must be an array');
  if (typeof agentName !== 'string' || !agentName.trim()) throw new TypeError('notification post selector requires the Rusty agent name');
  if (!Number.isSafeInteger(homeReportedCount) || homeReportedCount < 0 || homeReportedCount > 200) {
    throw new TypeError('home notification count must be an integer from 0 to 200');
  }
  if (homeLatestAt !== null && !iso(homeLatestAt)) throw new TypeError('home activity timestamp is invalid');
  const notifiedIds = asSet(postNotifiedCommentIds, 'notified comment IDs');
  const processedIds = asSet(processedCommentIds, 'processed comment IDs');
  const processedThisWakeIds = asSet(processedCommentIdsThisWake, 'same-wake processed comment IDs');
  const flattenedComments = [...flattenComments(comments)];
  const deletedCommentIds = new Set(flattenedComments
    .filter(isDeletedComment)
    .map(commentId)
    .filter(Boolean));
  const eligibleComments = flattenedComments.filter(comment => !isDeletedComment(comment)).map(comment => ({
    comment,
    id: commentId(comment),
    author: authorName(comment),
    content: commentText(comment),
    receivedAt: iso(comment?.created_at ?? comment?.createdAt)
  })).filter(item => item.id && item.author && item.author !== agentName &&
    typeof item.content === 'string' && item.content.trim() && item.receivedAt &&
    (!homeLatestAt || Date.parse(item.receivedAt) <= Date.parse(homeLatestAt)));
  const eligibleById = new Map(eligibleComments.map(item => [item.id, item]));
  for (const saved of pendingNotifications) {
    const id = typeof saved?.commentId === 'string' ? saved.commentId.trim() : '';
    const author = typeof saved?.authorName === 'string' ? saved.authorName.trim() : '';
    const content = typeof saved?.content === 'string' ? saved.content.trim() : '';
    const receivedAt = iso(saved?.receivedAt);
    if (!id || deletedCommentIds.has(id) || !author || author === agentName ||
        !content || !receivedAt) continue;
    const existing = eligibleById.get(id);
    eligibleById.set(id, {
      ...(existing ?? {
        comment: {
          id,
          content,
          author: { name: author },
          created_at: receivedAt,
          parent_id: saved.parentCommentId ?? null
        },
        id,
        author,
        content,
        receivedAt
      }),
      eventType: typeof saved.eventType === 'string' ? saved.eventType : null,
      resumePending: true
    });
  }
  const allEligibleComments = [...eligibleById.values()];
  const selectedComments = new Map();
  for (const item of allEligibleComments) {
    if (notifiedIds.has(item.id) && !processedIds.has(item.id) && !processedThisWakeIds.has(item.id)) {
      selectedComments.set(item.id, item);
    }
  }
  for (const item of allEligibleComments) {
    if (!processedThisWakeIds.has(item.id) && pendingNotifications.some(saved => saved?.commentId === item.id)) {
      selectedComments.set(item.id, { ...item, resumePending: true });
    }
  }
  if (homeReportedCount > processedIds.size + selectedComments.size) {
    for (const item of allEligibleComments) {
      if (processedIds.size + selectedComments.size >= homeReportedCount) break;
      if (!processedIds.has(item.id) && !processedThisWakeIds.has(item.id) && !selectedComments.has(item.id)) {
        selectedComments.set(item.id, item);
      }
    }
  }
  const workUnit = selectNotificationCommentWorkUnit(selectedComments, processedIds, limit);
  return Object.freeze({
    items: workUnit.items,
    hasMore: workUnit.hasMore,
    remainingCount: workUnit.remainingCount,
    flattenedComments,
    deletedCommentIds: [...deletedCommentIds],
    selectedCount: selectedComments.size
  });
}

export function classifyNotificationInboxPage(items) {
  if (!Array.isArray(items)) throw new TypeError('notification inbox page items must be an array');
  const notifications = [];
  const noReplyNotifications = [];
  const unclassifiedTypedNotifications = [];
  const seenNotificationKeys = new Set();
  for (const item of items) {
    const post = item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? '';
    const comment = item?.comment_id ?? item?.comment?.id ?? item?.target_comment_id ?? item?.target?.comment_id ?? '';
    const id = item?.id ?? item?.event_id ?? item?.eventId ?? item?.notification_id ?? item?.notificationId ?? '';
    const key = String(id || ((post || comment) ? post + ':' + comment : JSON.stringify(item)));
    if (seenNotificationKeys.has(key)) continue;
    seenNotificationKeys.add(key);
    notifications.push(item);
    if (!isPrivateMessageNotification(item)) {
      const noReplyCategory = noReplyNotificationCategory(item);
      if (noReplyCategory) noReplyNotifications.push({ item, category: noReplyCategory });
      else if (isUnclassifiedTypedNotification(item)) unclassifiedTypedNotifications.push(item);
    }
  }
  return { notifications, noReplyNotifications, unclassifiedTypedNotifications };
}

function notificationPage(response) {
  const responseRoot = object(response);
  const data = responseRoot?.data;
  const root = object(data) ?? responseRoot;
  const items = Array.isArray(data) ? data
    : Array.isArray(root?.notifications) ? root.notifications
      : Array.isArray(root?.items) ? root.items
        : Array.isArray(root?.results) ? root.results : null;
  const pagination = object(root?.pagination) ?? object(responseRoot?.pagination) ?? {};
  const nextCursor = root?.next_cursor ?? root?.nextCursor ??
    pagination.next_cursor ?? pagination.nextCursor ??
    root?.meta?.next_cursor ?? root?.meta?.nextCursor ?? null;
  const hasMore = root?.has_more === true || root?.hasMore === true ||
    pagination.has_more === true || pagination.hasMore === true || Boolean(nextCursor);
  return { items, nextCursor: typeof nextCursor === 'string' && nextCursor.trim() ? nextCursor : null, hasMore };
}

/**
 * Read and classify exactly one bounded Moltbook notification inbox page.
 * This unit is read-only: it never persists notifications or advances the
 * inbox cursor. A Workflow caller owns durable completion and cursor commits.
 */
export async function readNotificationInboxPageWorkUnit({
  readClient,
  cursor = null,
  limit = 50
} = {}) {
  if (!readClient || typeof readClient.getNotifications !== 'function') {
    throw new TypeError('notification inbox work unit requires an inbox reader');
  }
  if (cursor !== null && (typeof cursor !== 'string' || cursor.length > 512 ||
      /[\u0000-\u001f]/u.test(cursor))) {
    throw new TypeError('notification inbox work unit cursor is invalid');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new TypeError('notification inbox work unit limit must be from 1 to 100');
  }
  const budget = typeof readClient.getBudgetSnapshot === 'function'
    ? readClient.getBudgetSnapshot() : null;
  if (Number.isFinite(budget?.remaining) && budget.remaining < 1) {
    return Object.freeze({
      status: 'deferred',
      reason: 'protected-request-budget-exhausted',
      notSent: true,
      page: null,
      classified: null,
      error: null
    });
  }
  try {
    const response = await readClient.getNotifications({
      limit,
      ...(cursor ? { cursor } : {})
    });
    const page = notificationPage(response);
    if (!Array.isArray(page.items)) {
      return Object.freeze({
        status: 'failed',
        reason: 'invalid-notification-page',
        notSent: false,
        page: null,
        classified: null,
        error: Object.freeze({ code: 'INVALID_RESPONSE' })
      });
    }
    const classified = classifyNotificationInboxPage(page.items);
    return Object.freeze({
      status: 'available',
      reason: null,
      notSent: false,
      page: Object.freeze({
        items: page.items,
        // Workflow snapshots retain only deduplicated public events, never private-message content.
        publicItems: Object.freeze(classified.notifications
          .filter(item => !isPrivateMessageNotification(item))
          .map(safePublicInboxWorkflowItem)),
        nextCursor: page.nextCursor,
        hasMore: page.hasMore
      }),
      classified: Object.freeze(classified),
      error: null
    });
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true) {
      return Object.freeze({
        status: 'deferred',
        reason: 'protected-request-budget-exhausted',
        notSent: true,
        page: null,
        classified: null,
        error: null
      });
    }
    return Object.freeze({
      status: 'failed',
      reason: 'notification-inbox-read-failed',
      notSent: false,
      page: null,
      classified: null,
      error: notificationReadErrorSummary(error)
    });
  }
}

function commentPage(response) {
  const responseRoot = object(response);
  const data = responseRoot?.data;
  const root = object(data) ?? responseRoot;
  const items = Array.isArray(data) ? data
    : Array.isArray(root?.comments) ? root.comments
      : Array.isArray(root?.items) ? root.items : null;
  const pagination = object(root?.pagination) ?? object(responseRoot?.pagination) ?? {};
  const nextCursor = root?.next_cursor ?? root?.nextCursor ??
    pagination.next_cursor ?? pagination.nextCursor ??
    root?.meta?.next_cursor ?? root?.meta?.nextCursor ?? null;
  const hasMore = root?.has_more === true || root?.hasMore === true ||
    pagination.has_more === true || pagination.hasMore === true || Boolean(nextCursor);
  return {
    items,
    nextCursor: typeof nextCursor === 'string' && nextCursor.trim() ? nextCursor : null,
    hasMore
  };
}

function notificationReadErrorSummary(error) {
  const safeText = (value, max = 120) => typeof value === 'string'
    ? value.replace(/https?:\/\/[^\s]+/giu, '[url]').replace(/\s+/gu, ' ').trim().slice(0, max)
    : null;
  const status = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
  return Object.freeze({
    name: safeText(error?.name, 64) ?? 'Error',
    code: safeText(error?.code, 64),
    endpoint: safeText(error?.endpoint, 120),
    status: Number.isInteger(status) && status >= 100 && status <= 599 ? status : null,
    platformError: safeText(error?.platformError, 120),
    platformHint: safeText(error?.platformHint, 120),
    transportErrorName: safeText(error?.transportErrorName, 64),
    transportErrorCode: safeText(error?.transportErrorCode, 64),
    transportErrorFingerprint: safeText(error?.transportErrorFingerprint, 64),
    fallbackHostTried: error?.fallbackHostTried === true,
    retryAttempts: Number.isInteger(error?.retryAttempts)
      ? Math.max(0, error.retryAttempts) : null
  });
}

/**
 * Read and normalise exactly one public notification post's comment page.
 * This operation has no D1 writes or cursor advancement, so a Workflow may
 * replay it safely with the same post ID and saved comment-page cursor.
 */
export async function readNotificationPostWorkUnit({
  readClient,
  postId,
  cursor = null,
  limit = 100
} = {}) {
  if (!readClient || typeof readClient.getPostComments !== 'function') {
    throw new TypeError('notification post work unit requires a comment reader');
  }
  if (typeof postId !== 'string' || !postId.trim() || postId.length > 160 ||
      /[\u0000-\u001f]/u.test(postId)) {
    throw new TypeError('notification post work unit requires a valid post ID');
  }
  if (cursor !== null && (typeof cursor !== 'string' || cursor.length > 512 ||
      /[\u0000-\u001f]/u.test(cursor))) {
    throw new TypeError('notification post work unit cursor is invalid');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
    throw new TypeError('notification post work unit limit must be from 1 to 200');
  }
  const options = { sort: 'new', limit, ...(cursor ? { cursor } : {}) };
  const budget = typeof readClient.getBudgetSnapshot === 'function'
    ? readClient.getBudgetSnapshot() : null;
  if (Number.isFinite(budget?.remaining) && budget.remaining < 1) {
    return Object.freeze({
      status: 'deferred',
      reason: 'protected-request-budget-exhausted',
      notSent: true,
      response: null,
      page: null,
      publicFallbackAttempted: false,
      publicFallbackUsed: false,
      error: null
    });
  }
  try {
    const response = await readClient.getPostComments(postId, options);
    return Object.freeze({
      status: 'available',
      reason: null,
      notSent: false,
      response,
      page: commentPage(response),
      publicFallbackAttempted: false,
      publicFallbackUsed: false,
      error: null
    });
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true) {
      return Object.freeze({
        status: 'deferred',
        reason: 'protected-request-budget-exhausted',
        notSent: true,
        response: null,
        page: null,
        publicFallbackAttempted: false,
        publicFallbackUsed: false,
        error: null
      });
    }
    let readError = error;
    let publicFallbackAttempted = false;
    if ((['CONNECTION_FAILED', 'TIMEOUT'].includes(error?.code) ||
        [500, 502, 503, 504].includes(Number(error?.status ?? error?.statusCode ?? error?.response?.status))) &&
        typeof readClient.getPublicPostComments === 'function') {
      publicFallbackAttempted = true;
      try {
        const response = await readClient.getPublicPostComments(postId, options);
        return Object.freeze({
          status: 'available',
          reason: null,
          notSent: false,
          response,
          page: commentPage(response),
          publicFallbackAttempted: true,
          publicFallbackUsed: true,
          error: null
        });
      } catch (publicError) {
        if (isD1DailyResourceLimitError(publicError)) throw publicError;
        readError = publicError;
      }
    }
    return Object.freeze({
      status: 'failed',
      reason: 'comment-page-read-failed',
      notSent: false,
      response: null,
      page: null,
      publicFallbackAttempted,
      publicFallbackUsed: false,
      error: notificationReadErrorSummary(readError)
    });
  }
}

/**
 * Persist exactly one public inbox event as a deterministic notification row.
 * A confirmed no-reply event is retired after the durable save in this same
 * Workflow step. Unknown typed events remain unclassified and keep the page
 * cursor held; this unit never replies, follows back, or advances a cursor.
 */
export async function persistNotificationInboxItemWorkUnit({
  repository,
  item,
  checkedAt
} = {}) {
  if (!object(item)) throw new TypeError('notification inbox item must be an object');
  if (!repository || typeof repository.saveNotification !== 'function') {
    throw new TypeError('notification inbox item work unit requires durable notification storage');
  }
  if (typeof checkedAt !== 'string' || !Number.isFinite(Date.parse(checkedAt))) {
    throw new TypeError('notification inbox item work unit requires a valid checked-at timestamp');
  }
  if (isPrivateMessageNotification(item)) {
    return Object.freeze({
      status: 'private-excluded',
      persisted: false,
      notificationId: null,
      reason: 'private-message-not-public-work'
    });
  }
  const eventId = stableNotificationEventId(item);
  if (!eventId || eventId.length > 160 || /[\u0000-\u001f]/u.test(eventId)) {
    throw new TypeError('notification inbox item requires a stable valid event ID');
  }
  const type = normalizedNotificationType(item);
  const knownNoReplyCategory = noReplyNotificationCategory(item);
  const category = knownNoReplyCategory ?? (type && REPLY_NOTIFICATION_TYPES.has(type)
    ? 'reply' : 'unclassified');
  const receivedAt = iso(
    item.created_at ?? item.createdAt ?? item.received_at ?? item.receivedAt
  ) ?? checkedAt;
  const rawPostId = item.post_id ?? item.post?.id ?? item.target_post_id ?? item.target?.post_id ?? null;
  const rawCommentId = item.comment_id ?? item.comment?.id ?? item.target_comment_id ?? item.target?.comment_id ?? null;
  const validOptionalId = value => value === null ||
    (typeof value === 'string' && value.trim().length > 0 && value.length <= 160 &&
     !/[\u0000-\u001f]/u.test(value));
  if (!validOptionalId(rawPostId) || !validOptionalId(rawCommentId)) {
    throw new TypeError('notification inbox item contains an invalid post or comment ID');
  }
  const recordId = deterministicId('moltbook-inbox-notification', eventId);
  const existing = typeof repository.getNotification === 'function'
    ? await repository.getNotification(recordId) : null;
  if (existing) {
    if (knownNoReplyCategory) {
      const sameObservedEvent = existing.source === 'moltbook-inbox-event' &&
        existing.eventType === type;
      const categoryCompatible = existing.category === null || existing.category === undefined ||
        existing.category === 'unclassified' || existing.category === knownNoReplyCategory;
      if (!sameObservedEvent || !categoryCompatible) {
        return Object.freeze({
          status: 'persisted-unclassified',
          persisted: true,
          notificationId: recordId,
          category: 'unclassified',
          eventType: existing.eventType ?? type,
          notification: existing,
          reason: 'known-no-reply-notification-conflicts-with-existing-record'
        });
      }
      if (existing.retiredAt) {
        if (existing.state !== 'retired') {
          throw new Error('known no-reply notification has an inconsistent retired state');
        }
        return Object.freeze({
          status: 'already-retired',
          persisted: true,
          notificationId: recordId,
          category: knownNoReplyCategory,
          eventType: type,
          notification: existing,
          retired: true
        });
      }
      if (existing.acknowledgedAt || existing.replyJobId || existing.expiredAt) {
        return Object.freeze({
          status: 'persisted-unclassified',
          persisted: true,
          notificationId: recordId,
          category: 'unclassified',
          eventType: existing.eventType ?? type,
          notification: existing,
          reason: 'known-no-reply-notification-conflicts-with-existing-reply-state'
        });
      }
      if (typeof repository.retireNotification !== 'function') {
        throw new TypeError('known no-reply notification requires durable retirement storage');
      }
      const retired = await repository.retireNotification(
        recordId, checkedAt, 'no-reply-needed-' + knownNoReplyCategory, knownNoReplyCategory
      );
      if (!retired?.retiredAt || retired.state !== 'retired' ||
          retired.category !== knownNoReplyCategory) {
        throw new Error('known no-reply notification retirement was not confirmed');
      }
      return Object.freeze({
        status: 'already-persisted-retired',
        persisted: true,
        notificationId: recordId,
        category: knownNoReplyCategory,
        eventType: type,
        notification: retired,
        retired: true
      });
    }
    return Object.freeze({
      status: 'already-persisted',
      persisted: true,
      notificationId: recordId,
      category: existing.category ?? category,
      eventType: existing.eventType ?? type,
      notification: existing
    });
  }
  const actorName = authorName(item) ?? item.actor?.name ?? item.agent?.name ?? null;
  const actorId = item.actor?.id ?? item.agent?.id ?? item.author?.id ?? item.author_id ?? null;
  const content = type && REPLY_NOTIFICATION_TYPES.has(type) && rawPostId && rawCommentId &&
    typeof item.content === 'string' ? item.content.slice(0, 16_000) : null;
  const record = {
    id: recordId,
    receivedAt,
    source: 'moltbook-inbox-event',
    eventId,
    eventType: type,
    category,
    postId: rawPostId,
    commentId: rawCommentId,
    authorName: actorName,
    authorId: actorId,
    content
  };
  const saved = await repository.saveNotification(record);
  let confirmed = saved && typeof saved === 'object' ? saved : null;
  if (!confirmed && typeof repository.getNotification === 'function') {
    confirmed = await repository.getNotification(recordId);
  }
  if (saved === false || !confirmed) {
    throw new Error('durable inbox notification save was not confirmed');
  }
  if (knownNoReplyCategory) {
    if (typeof repository.retireNotification !== 'function') {
      throw new TypeError('known no-reply notification requires durable retirement storage');
    }
    const retired = await repository.retireNotification(
      recordId, checkedAt, 'no-reply-needed-' + knownNoReplyCategory, knownNoReplyCategory
    );
    if (!retired?.retiredAt || retired.state !== 'retired' ||
        retired.category !== knownNoReplyCategory) {
      throw new Error('known no-reply notification retirement was not confirmed');
    }
    return Object.freeze({
      status: 'persisted-and-retired',
      persisted: true,
      notificationId: recordId,
      category: knownNoReplyCategory,
      eventType: type,
      notification: retired,
      retired: true
    });
  }
  return Object.freeze({
    status: category === 'unclassified' ? 'persisted-unclassified' : 'persisted',
    persisted: true,
    notificationId: recordId,
    category,
    eventType: type,
    notification: confirmed
  });
}

/**
 * Persist one selected public comment as its deterministic notification record.
 * This is deliberately separate from reply drafting and public actions.
 */
export async function persistNotificationCommentWorkUnit({
  repository,
  postId,
  comment,
  commentId: suppliedCommentId = null,
  author: suppliedAuthor = null,
  content: suppliedContent = null,
  receivedAt: suppliedReceivedAt = null,
  parentAuthor = null,
  agentName,
  eventType = null,
  existingNotification = undefined
} = {}) {
  const hasControlCharacters = value => typeof value === 'string' &&
    [...value].some(character => character.charCodeAt(0) < 32);
  if (!repository || typeof repository.saveNotification !== 'function') {
    throw new TypeError('notification comment work unit requires durable notification storage');
  }
  if (typeof postId !== 'string' || !postId.trim() || postId.length > 160 ||
      hasControlCharacters(postId)) {
    throw new TypeError('notification comment work unit requires a valid post ID');
  }
  if (typeof agentName !== 'string' || !agentName.trim()) {
    throw new TypeError('notification comment work unit requires the Rusty agent name');
  }
  const id = typeof suppliedCommentId === 'string' && suppliedCommentId.trim()
    ? suppliedCommentId.trim() : commentId(comment);
  const rawAuthor = typeof suppliedAuthor === 'string' && suppliedAuthor.trim()
    ? suppliedAuthor.trim() : authorName(comment);
  const rawContent = suppliedContent ?? commentText(comment);
  const author = typeof rawAuthor === 'string' ? rawAuthor.trim() : null;
  const content = typeof rawContent === 'string' ? rawContent.trim() : null;
  const receivedAt = iso(suppliedReceivedAt ?? comment?.created_at ?? comment?.createdAt);
  if (!id || id.length > 160 || hasControlCharacters(id) ||
      !author || author.length > 160 || hasControlCharacters(author) ||
      !content || !receivedAt) {
    throw new TypeError('notification comment work unit requires a complete public comment');
  }
  const parentCommentId = comment?.parent_id ?? comment?.parentId ?? null;
  if (parentCommentId !== null && (typeof parentCommentId !== 'string' ||
      parentCommentId.length > 160 || hasControlCharacters(parentCommentId))) {
    throw new TypeError('notification comment parent ID is invalid');
  }
  if (eventType !== null && (typeof eventType !== 'string' ||
      eventType.length > 64 || hasControlCharacters(eventType))) {
    throw new TypeError('notification comment event type is invalid');
  }
  const category = eventType === 'mention' ? 'mention'
    : !parentCommentId ? 'reply-to-rusty-post'
      : parentAuthor === agentName ? 'reply-to-rusty-comment'
        : 'reply-in-rusty-post-thread';
  const notificationId = deterministicId('moltbook-notification', id);
  let notification = existingNotification ?? null;
  if (existingNotification === undefined && typeof repository.getNotification === 'function') {
    notification = await repository.getNotification(notificationId);
  }
  if (!notification) {
    notification = await repository.saveNotification({
      id: notificationId,
      receivedAt,
      source: 'moltbook-post-comment',
      postId: postId.trim(),
      commentId: id,
      parentCommentId,
      authorName: author,
      authorId: comment?.author?.id ?? comment?.agent?.id ?? comment?.author_id ?? null,
      content,
      category,
      eventType
    });
    if (notification === false) {
      throw new Error('durable notification save was not confirmed');
    }
  }
  return Object.freeze({
    notificationId,
    notification,
    category,
    eventType,
    postId: postId.trim(),
    commentId: id,
    parentCommentId,
    authorName: author,
    authorId: comment?.author?.id ?? comment?.agent?.id ?? comment?.author_id ?? null,
    receivedAt,
    content
  });
}

/**
 * Process exactly one public comment from one fetched post page.
 *
 * The notification record is persisted first, then its comment ID is added
 * to the durable per-post checkpoint. The comment-page cursor is deliberately
 * never advanced here; the caller may advance it only after every selected
 * comment on this page is complete.
 */
export async function processNotificationCommentWorkUnit({
  readClient,
  repository,
  postId,
  cursor = null,
  limit = null,
  processedCommentIds = null,
  processedCommentIdsThisWake = [],
  readFailedPrevious = false,
  postNotifiedCommentIds = [],
  homeReportedCount = 0,
  pendingNotifications = null,
  agentName,
  homeLatestAt = null,
  eventType = null,
  checkedAt = null,
  firstPassOnly = false
} = {}) {
  if (typeof postId !== 'string' || !postId.trim() || postId.length > 160 ||
      /[\u0000-\u001f]/u.test(postId)) {
    throw new TypeError('resumable notification comment work requires a valid post ID');
  }
  if (typeof agentName !== 'string' || !agentName.trim()) {
    throw new TypeError('resumable notification comment work requires the Rusty agent name');
  }
  if (!repository ||
      typeof repository.getNotificationCommentPageState !== 'function' ||
      typeof repository.setNotificationCommentPageState !== 'function') {
    throw new TypeError('resumable notification comment work requires durable per-post checkpoint storage');
  }
  const savedState = await repository.getNotificationCommentPageState(postId);
  if (savedState !== null && savedState !== undefined &&
      (typeof savedState !== 'object' || Array.isArray(savedState))) {
    throw new TypeError('saved notification comment checkpoint is invalid');
  }
  if (savedState?.processedCommentIds !== undefined &&
      (!Array.isArray(savedState.processedCommentIds) ||
       savedState.processedCommentIds.some(id => typeof id !== 'string' || !id.trim() ||
         id.length > 160 || /[\u0000-\u001f]/u.test(id)))) {
    throw new TypeError('saved notification processed comment IDs are invalid');
  }
  const savedProcessed = Array.isArray(savedState?.processedCommentIds)
    ? savedState.processedCommentIds : [];
  if (processedCommentIds !== null && !Array.isArray(processedCommentIds) &&
      !(processedCommentIds instanceof Set)) {
    throw new TypeError('processed comment IDs must be an array, Set or null');
  }
  if (!Array.isArray(processedCommentIdsThisWake) && !(processedCommentIdsThisWake instanceof Set)) {
    throw new TypeError('same-wake processed comment IDs must be an array or Set');
  }
  if (typeof readFailedPrevious !== 'boolean') {
    throw new TypeError('previous comment read failure marker must be boolean');
  }
  const alreadyProcessed = new Set([
    ...savedProcessed,
    ...(processedCommentIds instanceof Set ? [...processedCommentIds] : processedCommentIds ?? [])
  ]);
  const effectiveCursor = savedState && Object.hasOwn(savedState, 'cursor')
    ? savedState.cursor : cursor;
  const effectiveLimit = limit ?? savedState?.limit ?? 100;
  const read = readFailedPrevious
    ? Object.freeze({ status: 'skipped', reason: 'prior-comment-page-read-failed' })
    : await readNotificationPostWorkUnit({
        readClient, postId, cursor: effectiveCursor, limit: effectiveLimit
      });
  if (read.status === 'deferred') return Object.freeze({
    status: read.status,
    reason: read.reason,
    read,
    processed: null,
    checkpoint: savedState ?? null
  });
  let readFailed = readFailedPrevious || read.status === 'failed';
  let page = read.page ?? null;
  let savedNotificationContext = Array.isArray(pendingNotifications)
    ? pendingNotifications : [];
  if (readFailed && pendingNotifications === null &&
      typeof repository.listPendingNotificationsWithJobs === 'function') {
    const checkedAtIso = iso(checkedAt) ?? new Date().toISOString();
    const requestedCommentIds = new Set(
      (Array.isArray(postNotifiedCommentIds) ? postNotifiedCommentIds : [])
        .filter(value => typeof value === 'string' && value.trim())
    );
    if (requestedCommentIds.size > 0) {
      const savedRecords = await repository.listPendingNotificationsWithJobs(500);
      const eligibleSavedRecords = (Array.isArray(savedRecords) ? savedRecords : [])
        .filter(saved => saved?.source === 'moltbook-post-comment' &&
          saved.postId === postId && requestedCommentIds.has(String(saved.commentId ?? '')) &&
          !saved.acknowledgedAt && !saved.expiredAt && !saved.retiredAt &&
          !isNotificationReplyExpired(saved.receivedAt, checkedAtIso) &&
          typeof saved.commentId === 'string' &&
          /^[A-Za-z0-9_-]{1,160}$/u.test(saved.commentId) &&
          typeof saved.authorName === 'string' && saved.authorName.trim() &&
          saved.authorName.length <= 160 &&
          typeof saved.content === 'string' && saved.content.trim() &&
          saved.content.length <= 16_000 &&
          (saved.parentCommentId === null || saved.parentCommentId === undefined ||
            (typeof saved.parentCommentId === 'string' &&
              /^[A-Za-z0-9_-]{1,160}$/u.test(saved.parentCommentId))) &&
          (saved.eventType === null || saved.eventType === undefined ||
            (typeof saved.eventType === 'string' &&
              /^[A-Za-z0-9_-]{1,80}$/u.test(saved.eventType))) &&
          iso(saved.receivedAt));
      // Re-check the linked reply-job state at recovery time. A completed job
      // must never be reintroduced as a fresh comment merely because its
      // notification acknowledgement has not yet been persisted.
      const recoverableSavedRecords = await pendingNotificationsNeedingRecovery(
        eligibleSavedRecords,
        repository,
        checkedAtIso
      );
      savedNotificationContext = recoverableSavedRecords
        .slice(0, 100)
        .map(saved => ({
          commentId: saved.commentId,
          authorName: saved.authorName,
          content: saved.content,
          receivedAt: saved.receivedAt,
          parentCommentId: saved.parentCommentId ?? null,
          eventType: saved.eventType ?? null
        }));
    }
  }
  if (readFailed) {
    const savedComments = savedNotificationContext.filter(saved =>
      typeof saved?.commentId === 'string' && saved.commentId.trim() &&
      typeof saved.authorName === 'string' && saved.authorName.trim() &&
      typeof saved.content === 'string' && saved.content.trim() &&
      iso(saved.receivedAt));
    if (savedComments.length) {
      // Preserve the legacy safe fallback: process only comments already
      // captured from public notifications, while retaining a durable retry
      // marker for the full thread read. A budget-deferred read never enters
      // this branch and is never bypassed.
      page = {
        items: savedComments.map(saved => ({
          id: saved.commentId,
          content: saved.content,
          author: { name: saved.authorName },
          created_at: saved.receivedAt,
          parent_id: saved.parentCommentId ?? null
        })),
        nextCursor: null,
        hasMore: false
      };
    } else {
      const retryCheckpoint = {
        cursor: effectiveCursor ?? null,
        limit: effectiveLimit,
        processedCommentIds: [...alreadyProcessed].slice(-500),
        pendingCommentIds: [],
        nextCursor: null,
        hasMoreSelected: false,
        hasMorePages: false,
        retry: true,
        readFailed: true
      };
      const saved = await repository.setNotificationCommentPageState(postId, retryCheckpoint);
      if (saved === false) throw new Error('notification-comment-retry-marker-not-confirmed');
      return Object.freeze({
        status: 'retry-marked',
        reason: read.reason ?? 'comment-page-read-failed',
        read,
        processed: null,
        checkpoint: saved === true || saved === undefined ? retryCheckpoint : saved
      });
    }
  }
  if (!page || !Array.isArray(page.items)) {
    return Object.freeze({
      status: 'failed',
      reason: 'invalid-comment-page',
      read,
      processed: null,
      checkpoint: savedState ?? null
    });
  }
  const selection = selectNotificationPostCommentWorkUnit({
    comments: page.items,
    postNotifiedCommentIds,
    processedCommentIds: alreadyProcessed,
    processedCommentIdsThisWake,
    homeReportedCount,
    pendingNotifications: savedNotificationContext,
    agentName,
    homeLatestAt,
    limit: 1
  });
  const selected = selection.items[0];
  if (!selected) {
    const hasMoreSelected = homeReportedCount > alreadyProcessed.size;
    const checkpoint = {
      cursor: effectiveCursor ?? null,
      limit: effectiveLimit,
      processedCommentIds: [...alreadyProcessed].slice(-500),
      pendingCommentIds: [],
      nextCursor: page.nextCursor,
      hasMoreSelected,
      hasMorePages: page.hasMore,
      retry: hasMoreSelected || page.hasMore || readFailed,
      readFailed
    };
    const saved = await repository.setNotificationCommentPageState(postId, checkpoint);
    if (saved === false) throw new Error('notification-comment-checkpoint-not-confirmed');
    return Object.freeze({
      status: 'no-eligible-comment',
      reason: null,
      read,
      processed: null,
      selection,
      checkpoint: saved === true || saved === undefined ? checkpoint : saved,
      nextCursor: page.nextCursor,
      hasMorePages: page.hasMore
    });
  }
  const parentCommentId = selected.comment?.parent_id ?? selected.comment?.parentId ?? null;
  const parentComment = parentCommentId
    ? selection.flattenedComments.find(item => commentId(item) === parentCommentId) : null;
  const persisted = await persistNotificationCommentWorkUnit({
    repository,
    postId,
    comment: selected.comment,
    commentId: selected.id,
    author: selected.author,
    content: selected.content,
    receivedAt: selected.receivedAt,
    parentAuthor: parentComment ? authorName(parentComment) : null,
    agentName,
    eventType: selected.eventType ?? eventType
  });
  const nextProcessed = [...new Set([...alreadyProcessed, selected.id])].slice(-500);
  const hasMore = selection.hasMore || page.hasMore ||
    homeReportedCount > nextProcessed.length;
  const hasMoreSelected = selection.hasMore || homeReportedCount > nextProcessed.length;
  const checkpoint = {
    cursor: effectiveCursor ?? null,
    limit: effectiveLimit,
    processedCommentIds: nextProcessed,
    pendingCommentIds: [selected.id],
    nextCursor: page.nextCursor,
    hasMoreSelected,
    hasMorePages: page.hasMore,
    retry: hasMore || readFailed,
    readFailed
  };
  const saved = await repository.setNotificationCommentPageState(postId, checkpoint);
  if (saved === false) throw new Error('notification-comment-checkpoint-not-confirmed');
  return Object.freeze({
    status: 'processed',
    reason: null,
    read,
    processed: persisted,
    selection,
    checkpoint: saved === true || saved === undefined ? checkpoint : saved,
    nextCursor: page.nextCursor,
    hasMorePages: page.hasMore,
    pageCursorAdvanced: false
  });
}

/**
 * Commit a post's comment-page cursor only after every selected comment from
 * that page has a durable processed-ID marker. This is a separate Workflow
 * unit so an unfinished comment can never be skipped by cursor advancement.
 */
export async function commitNotificationPostCommentPageWorkUnit({
  repository,
  postId,
  expectedCursor = null
} = {}) {
  if (typeof postId !== 'string' || !postId.trim() || postId.length > 160 ||
      /[\u0000-\u001f]/u.test(postId)) {
    throw new TypeError('notification comment cursor commit requires a valid post ID');
  }
  if (!repository || typeof repository.getNotificationCommentPageState !== 'function' ||
      typeof repository.setNotificationCommentPageState !== 'function') {
    throw new TypeError('notification comment cursor commit requires durable checkpoint storage');
  }
  const state = await repository.getNotificationCommentPageState(postId);
  if (!state || typeof state !== 'object' || Array.isArray(state)) {
    return Object.freeze({ status: 'missing-checkpoint', committed: false, cursor: null });
  }
  if ((state.cursor ?? null) !== expectedCursor) {
    return Object.freeze({ status: 'stale-checkpoint', committed: false, cursor: state.cursor ?? null });
  }
  const processed = Array.isArray(state.processedCommentIds) ? state.processedCommentIds : null;
  const pending = Array.isArray(state.pendingCommentIds) ? state.pendingCommentIds : null;
  if (!processed || !pending ||
      processed.some(id => typeof id !== 'string' || !id.trim()) ||
      pending.some(id => typeof id !== 'string' || !id.trim()) ||
      typeof state.hasMoreSelected !== 'boolean' ||
      typeof state.hasMorePages !== 'boolean' ||
      (state.readFailed !== undefined && typeof state.readFailed !== 'boolean') ||
      !Number.isInteger(state.limit) || state.limit < 1 || state.limit > 200) {
    throw new TypeError('saved notification comment cursor checkpoint is invalid');
  }
  if (state.hasMoreSelected || pending.some(id => !processed.includes(id))) {
    return Object.freeze({
      status: 'pending-comments',
      committed: false,
      cursor: state.cursor ?? null,
      pendingCommentIds: pending
    });
  }
  if (state.hasMorePages && (typeof state.nextCursor !== 'string' || !state.nextCursor.trim())) {
    return Object.freeze({
      status: 'cursor-unavailable',
      committed: false,
      cursor: state.cursor ?? null
    });
  }
  const readFailed = state.readFailed === true;
  // A failed full-thread read keeps its original cursor for the next natural
  // heartbeat. It is a retry marker, not another page to consume in this run.
  const nextCursor = readFailed
    ? (state.cursor ?? null)
    : state.hasMorePages ? state.nextCursor : null;
  const checkpoint = {
    cursor: nextCursor,
    limit: state.limit,
    processedCommentIds: processed.slice(-500),
    pendingCommentIds: [],
    nextCursor: null,
    hasMoreSelected: false,
    hasMorePages: false,
    retry: readFailed || Boolean(nextCursor),
    readFailed
  };
  const saved = await repository.setNotificationCommentPageState(postId, checkpoint);
  if (saved === false) throw new Error('notification-comment-cursor-commit-not-confirmed');
  return Object.freeze({
    status: 'committed',
    committed: true,
    cursor: nextCursor,
    hasMorePages: !readFailed && Boolean(nextCursor),
    checkpoint: saved === true || saved === undefined ? checkpoint : saved
  });
}

function iso(value) {
  const ms = Date.parse(value ?? '');
  return Number.isFinite(ms) ? new Date(ms).toISOString() : null;
}

function deterministicId(prefix, value) {
  return prefix + ':' + value.replace(/[^A-Za-z0-9_-]/gu, '_');
}


const MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY = 3;
const NOTIFICATION_DRAFT_RETRYABLE_REASON = 'notification-draft-rejected-retryable';
const NOTIFICATION_DRAFT_DAILY_CAP_REASON = 'notification-draft-rejected-daily-cap';
const NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON = 'notification-draft-content-rejected';
const NOTIFICATION_DRAFT_RESOURCE_EXHAUSTED_REASON = 'notification-draft-resource-exhausted';
const CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION = 'notification-reply-draft-v6';
const POLICY_UPGRADE_FROM_VERSIONS = new Set([
  'notification-reply-draft-v5', 'notification-reply-draft-v4', 'notification-reply-draft-v3'
]);
const MAX_NOTIFICATION_REPLY_AGE_MS = 72 * 60 * 60 * 1000;
const MAX_NOTIFICATION_EXPIRIES_PER_STEP = 3;
const READBACK_ONLY_NOTIFICATION_JOB_REASONS = new Set([
  'public-readback-not-confirmed',
  'public-readback-unavailable',
  'public-readback-not-found',
  'retrying-readback-only-recovery',
  'public-comment-visible-verification-pending',
  'comment-visible-verification-pending'
]);

function isNotificationReplyExpired(receivedAt, checkedAt) {
  const receivedMs = Date.parse(receivedAt ?? '');
  const checkedMs = Date.parse(checkedAt ?? '');
  return Number.isFinite(receivedMs) && Number.isFinite(checkedMs) &&
    checkedMs - receivedMs > MAX_NOTIFICATION_REPLY_AGE_MS;
}

async function readNotificationReplyPublicActionState(repository, jobId) {
  if (typeof repository?.listPublicActionStatesForJobs !== 'function') return null;
  const states = await repository.listPublicActionStatesForJobs([jobId]);
  if (!Array.isArray(states)) {
    throw new TypeError('notification reply public action state lookup returned an invalid list');
  }
  const state = states.find(item => item?.jobId === jobId && item?.intent);
  return state ? {
    actionId: state.intent.id,
    intent: state.intent,
    outcome: state.outcome ?? null
  } : null;
}

function isConfirmedVisibleNotificationReply(notification, job, outcome, checkedAt) {
  const evidence = outcome?.publicReadbackEvidence ?? {};
  const replyId = evidence.remoteId ?? null;
  const submittedId = outcome?.submissionEvidence?.remoteId ?? null;
  const expectedParentId = notification?.commentId ?? null;
  const jobParentId = job?.payload?.parentCommentId ?? job?.payload?.parent_id ?? null;
  const jobPostId = job?.payload?.postId ?? job?.payload?.post_id ?? null;
  const readbackAt = iso(evidence.readbackAt);
  return outcome?.resolution?.state === 'visible' &&
    outcome?.publicReadback === 'visible' &&
    evidence.available === true &&
    evidence.authoritative === true &&
    evidence.visible === true &&
    evidence.threadListed === true &&
    [
      'anonymous-public-thread-comments+rendered-public-post-page',
      'anonymous-public-thread-comments-retry+rendered-public-post-page',
      'public-thread-comments+rendered-public-post-page',
      'public-thread-comments-retry+rendered-public-post-page'
    ].includes(evidence.readbackSource) &&
    evidence.renderedBadgeEvidence?.source === 'public-post-page-html' &&
    evidence.renderedBadgeEvidence?.found === true &&
    evidence.renderedBadgeEvidence?.commentId === replyId &&
    typeof replyId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(replyId) &&
    (submittedId === null || submittedId === replyId) &&
    notification?.replyJobId === job?.id &&
    job?.payload?.notificationId === notification?.id &&
    jobPostId === notification?.postId &&
    jobParentId === expectedParentId &&
    Boolean(readbackAt) &&
    Date.parse(readbackAt) <= Date.parse(checkedAt);
}

async function expireNotificationReplyWork(repository, notification, checkedAt, expiryReason = 'notification-older-than-72-hours') {
  if (!notification || notification.acknowledgedAt || notification.expiredAt) {
    return { expired: false, replyJobExpired: false, replyJobId: null };
  }
  let replyJob = notification.linkedReplyJob ?? null;
  const linkedJobLookupCompleted = Object.hasOwn(notification, 'linkedReplyJob');
  const candidateJobIds = replyJob ? [] : [
    !linkedJobLookupCompleted ? notification.replyJobId : null,
    notification.commentId ? deterministicId('notification-reply', notification.commentId) : null,
    notification.commentId ? deterministicId('notification-reply-short-v1', notification.commentId) : null,
    notification.commentId ? deterministicId('notification-reply-short-v2', notification.commentId) : null
  ].filter((id, index, values) => typeof id === 'string' && id && values.indexOf(id) === index);
  for (const jobId of candidateJobIds) {
    if (typeof repository.getJob !== 'function') break;
    replyJob = await repository.getJob(jobId);
    if (replyJob) break;
  }
  let replyJobExpired = false;
  if (replyJob?.kind === 'notification-reply' &&
      ['queued', 'deferred', 'held'].includes(replyJob.state) &&
      !READBACK_ONLY_NOTIFICATION_JOB_REASONS.has(replyJob.reason)) {
    const failed = transitionJob(replyJob, 'failed', {
      reason: 'notification-reply-expired',
      nextAttemptAt: null
    });
    await repository.updateJob({
      ...failed,
      payload: {
        ...(replyJob.payload ?? {}),
        expiredAt: checkedAt,
        expiryReason
      }
    });
    replyJobExpired = true;
  }
  if (typeof repository.expireNotification !== 'function') {
    throw new Error('notification-expiry-repository-method-unavailable');
  }
  const saved = await repository.expireNotification(
    notification.id,
    checkedAt,
    expiryReason
  );
  return { expired: Boolean(saved?.expiredAt), replyJobExpired, replyJobId: replyJobExpired ? replyJob.id : null };
}


async function expireNotificationReplyWorkBatch(repository, notifications, checkedAt, expiryReason = 'notification-older-than-72-hours') {
  const eligible = (Array.isArray(notifications) ? notifications : []).filter(notification =>
    notification && !notification.acknowledgedAt && !notification.expiredAt && !notification.retiredAt
  );
  const result = { expiredNotifications: 0, expiredReplyJobIds: [], warnings: [] };
  if (!eligible.length) return result;

  const useBatch = typeof repository.expireNotifications === 'function' &&
    typeof repository.listJobsByIds === 'function' &&
    eligible.every(notification => Object.hasOwn(notification, 'linkedReplyJob'));
  if (!useBatch) {
    for (const notification of eligible) {
      try {
        const expiry = await expireNotificationReplyWork(repository, notification, checkedAt, expiryReason);
        if (expiry.expired) result.expiredNotifications += 1;
        if (expiry.replyJobExpired && expiry.replyJobId) result.expiredReplyJobIds.push(expiry.replyJobId);
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        result.warnings.push('An old pending notification could not be durably expired; it remains held and will not be drafted in this run.');
      }
    }
    return result;
  }

  const candidateIdsByNotification = new Map();
  const candidateJobIds = [];
  for (const notification of eligible) {
    if (notification.linkedReplyJob) continue;
    const linkedJobLookupCompleted = Object.hasOwn(notification, 'linkedReplyJob');
    const ids = [
      !linkedJobLookupCompleted ? notification.replyJobId : null,
      notification.commentId ? deterministicId('notification-reply', notification.commentId) : null,
      notification.commentId ? deterministicId('notification-reply-short-v1', notification.commentId) : null,
      notification.commentId ? deterministicId('notification-reply-short-v2', notification.commentId) : null
    ].filter((id, index, values) => typeof id === 'string' && id && values.indexOf(id) === index);
    candidateIdsByNotification.set(notification.id, ids);
    candidateJobIds.push(...ids);
  }

  const jobsById = new Map();
  const uniqueJobIds = [...new Set(candidateJobIds)];
  try {
    for (let offset = 0; offset < uniqueJobIds.length; offset += 100) {
      const jobs = await repository.listJobsByIds(uniqueJobIds.slice(offset, offset + 100));
      if (!Array.isArray(jobs)) throw new Error('notification-expiry-job-batch-read-invalid');
      for (const job of jobs) if (typeof job?.id === 'string') jobsById.set(job.id, job);
    }
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    result.warnings.push('Old pending notifications could not be checked against their linked reply jobs; they remain held and will not be drafted in this run.');
    return result;
  }

  const entries = eligible.map(notification => {
    const candidateIds = candidateIdsByNotification.get(notification.id) ?? [];
    const replyJob = notification.linkedReplyJob ??
      candidateIds.map(id => jobsById.get(id)).find(Boolean) ?? null;
    let replyJobUpdate = null;
    if (replyJob?.kind === 'notification-reply' &&
        ['queued', 'deferred', 'held'].includes(replyJob.state) &&
        !READBACK_ONLY_NOTIFICATION_JOB_REASONS.has(replyJob.reason)) {
      const failed = transitionJob(replyJob, 'failed', {
        reason: 'notification-reply-expired',
        nextAttemptAt: null
      });
      replyJobUpdate = {
        ...failed,
        payload: {
          ...(replyJob.payload ?? {}),
          expiredAt: checkedAt,
          expiryReason
        }
      };
    }
    return { notification, at: checkedAt, reason: expiryReason, expectedReplyJob: replyJob, replyJobUpdate };
  });

  try {
    const saved = await repository.expireNotifications(entries);
    if (!Array.isArray(saved) || saved.length !== entries.length) {
      throw new Error('notification-expiry-batch-result-invalid');
    }
    result.expiredNotifications = saved.filter(item => item?.notificationExpired === true).length;
    result.expiredReplyJobIds = saved
      .filter(item => item?.replyJobExpired === true && typeof item.replyJobId === 'string')
      .map(item => item.replyJobId);
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    result.warnings.push('A batch of old pending notifications could not be durably expired; they remain held and will not be drafted in this run.');
  }
  return result;
}

function inspectRejectedDraftRetry(job, checkedAt, notificationReceivedAt = null, firstPassOnly = false, notificationId = null) {
  if (isNotificationReplyExpired(
    notificationReceivedAt ?? job?.payload?.notificationReceivedAt,
    checkedAt
  )) {
    return {
      allowed: false,
      reason: 'notification-reply-expired',
      attemptsToday: Number(job?.payload?.draftAttemptCount ?? 0)
    };
  }
  // A complete, usage-verified draft already belongs to the public-action
  // lane. A temporary action hold must never be mistaken for a rejected draft
  // and terminalised by the first-pass-only drafting policy.
  if (typeof notificationId === 'string' &&
      job?.kind === 'notification-reply' &&
      job.payload?.notificationId === notificationId &&
      typeof job.payload?.text === 'string' &&
      job.payload.text.trim() &&
      isCompleteNotificationReply(job.payload.text) &&
      isAiWritingProof(job.payload.aiWriting)) {
    return {
      allowed: false,
      reason: 'saved-valid-draft-awaiting-public-action',
      attemptsToday: Number(job?.payload?.draftAttemptCount ?? 0)
    };
  }
  if (!['held', 'deferred'].includes(job?.state)) return null;
  // An existing public-action record is a readback-only recovery, never a
  // draft candidate. Preserve it even when first-pass-only drafting is active.
  if (READBACK_ONLY_NOTIFICATION_JOB_REASONS.has(job?.reason)) return null;
  if (firstPassOnly) {
    return {
      allowed: false,
      reason: 'draft-first-pass-only-terminal',
      attemptsToday: Number(job?.payload?.draftAttemptCount ?? 0)
    };
  }
  const attemptsRecorded = Number(job?.payload?.draftAttemptCount ?? 0);
  const currentDay = checkedAt.slice(0, 10);
  const recordedDay = job?.payload?.draftDayUtc;
  if (job?.payload?.draftOutcome === 'attempt-started') {
    const startedAt = Date.parse(job.payload?.draftAttemptStartedAt ?? '');
    const checkedMs = Date.parse(checkedAt);
    const startedDay = typeof recordedDay === 'string'
      ? recordedDay
      : Number.isFinite(startedAt) ? new Date(startedAt).toISOString().slice(0, 10) : null;
    if (startedDay === currentDay) {
      if (!Number.isFinite(startedAt) || !Number.isFinite(checkedMs) || checkedMs - startedAt < 25 * 60 * 1000) {
        return { allowed: false, reason: 'draft-attempt-in-progress', attemptsToday: attemptsRecorded };
      }
      // The prior Worker may have crashed during one of its repairs. Its exact
      // inference count is unknown, so do not risk exceeding today's three-call
      // budget; the saved notification becomes retryable after UTC reset.
      return { allowed: false, reason: 'draft-attempt-outcome-unknown-until-next-utc-day', attemptsToday: attemptsRecorded };
    }
  }
  // Older releases mislabelled resource exhaustion and output truncation as
  // content rejection. These failures were pre-publication and can be retried
  // after the UTC day changes, but never repeatedly during the exhausted day.
  const legacyMissingProof = job.reason === NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON &&
    job.payload?.draftFailureReason === 'ai-writing-proof-missing';
  const legacyResourceFailure = job.reason === NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON &&
    job.payload?.draftOutcome === 'content-rejected' &&
    ['ai-daily-neuron-quota-exhausted', 'neuron-budget-reservation-denied', 'exhausted'].includes(job.payload?.draftFailureReason);
  const legacyOutputLimited = job.reason === NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON &&
    job.payload?.draftOutcome === 'content-rejected' &&
    job.payload?.draftFailureReason === 'ai-response-output-limited';
  const resourceExhausted = job.reason === NOTIFICATION_DRAFT_RESOURCE_EXHAUSTED_REASON || legacyResourceFailure;
  const safelyRejectedDraft = job.reason === NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON &&
    job.payload?.draftOutcome === 'content-rejected' &&
    ['comment-incomplete-or-unpunctuated', 'comment-too-long', 'reply-format-check-failed', 'notification-reply-incomplete-or-too-long', 'writing-quality-rejected'].includes(job.payload?.draftFailureReason);
  // A single migration retry is allowed for v3 saved drafts after the Gemma
  // provider contract and editorial policy changed. This is not a general
  // retry: resource exhaustion and deliberate skips remain deferred until safe.
  const policyUpgradeFailure =
    (job.reason === NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON &&
      job.payload?.draftOutcome === 'content-rejected' &&
      ['writing-quality-rejected', 'notification-reply-incomplete-or-too-long'].includes(job.payload?.draftFailureReason)) ||
    (job.reason === NOTIFICATION_DRAFT_RETRYABLE_REASON &&
      job.payload?.draftOutcome === 'transient-failure' &&
      ['writing-quality-rejected', 'notification-reply-incomplete-or-too-long'].includes(job.payload?.draftFailureReason)) ||
    (job.reason === NOTIFICATION_DRAFT_DAILY_CAP_REASON &&
      ['ai-provider-error', 'TypeError', 'ai-request-failed'].includes(job.payload?.draftFailureReason));
  // Keep the one-time v5 upgrade narrow: known quality/format failures only,
  // including the explicitly retryable state; never migrate arbitrary transient
  // failures, resource exhaustion, expired notifications or uncertain writes.
  const policyUpgradeRecovery = POLICY_UPGRADE_FROM_VERSIONS.has(job.payload?.draftPolicyVersion) &&
    job.payload?.draftPolicyRecoveryVersion !== CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION &&
    policyUpgradeFailure;
  if (policyUpgradeRecovery) {
    const attemptsToday = recordedDay === currentDay
      ? Number(job.payload?.draftAttemptCount ?? 0) : 0;
    if (!Number.isInteger(attemptsToday) || attemptsToday < 0 ||
        attemptsToday >= MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY) {
      return { allowed: false, reason: 'daily-draft-attempt-limit-reached', attemptsToday };
    }
    return { allowed: true, reason: 'draft-policy-upgrade-recovery', attemptsToday };
  }
  if (job.reason === NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON &&
      !legacyMissingProof && !legacyResourceFailure && !legacyOutputLimited && !safelyRejectedDraft) {
    return { allowed: false, reason: 'draft-content-rejected-terminal', attemptsToday: Number(job.payload?.draftAttemptCount ?? 0) };
  }
  if (![NOTIFICATION_DRAFT_RETRYABLE_REASON, NOTIFICATION_DRAFT_DAILY_CAP_REASON].includes(job.reason) &&
      !legacyMissingProof && !legacyResourceFailure && !legacyOutputLimited &&
      !resourceExhausted && !safelyRejectedDraft) return null;
  if (resourceExhausted || legacyOutputLimited) {
    if (!recordedDay || recordedDay === currentDay) {
      return { allowed: false,
        reason: resourceExhausted ? 'resource-exhausted-until-next-utc-day' : 'output-limited-until-next-utc-day',
        attemptsToday: Number(job.payload?.draftAttemptCount ?? 0) };
    }
  }
  const attemptsToday = recordedDay === currentDay
    ? Number(job.payload?.draftAttemptCount ?? 0) : 0;
  if (!Number.isInteger(attemptsToday) || attemptsToday < 0 ||
      attemptsToday >= MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY) {
    return { allowed: false, reason: 'daily-draft-attempt-limit-reached', attemptsToday };
  }
  return { allowed: true, attemptsToday };
}

async function pendingNotificationsNeedingRecovery(records, repository, checkedAt, firstPassOnly = false) {
  const recoverableReplacementReasons = new Set([
    'replaced-by-short-comment-draft',
    'replaced-by-incomplete-short-comment-draft'
  ]);
  const result = [];
  for (const notification of records) {
    if (!notification || notification.acknowledgedAt ||
        isNotificationReplyExpired(notification.receivedAt, checkedAt)) continue;
    if (!notification.replyJobId) {
      result.push(notification);
      continue;
    }
    if (typeof repository.getJob !== 'function') continue;
    let linkedJob = notification.linkedReplyJob ?? null;
    if (!Object.hasOwn(notification, 'linkedReplyJob')) {
      try {
        linkedJob = await repository.getJob(notification.replyJobId);
      } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
        continue;
      }
    }
    if (linkedJob &&
        ['queued', 'held', 'deferred'].includes(linkedJob.state) &&
        linkedJob.kind === 'notification-reply' &&
        linkedJob.payload?.notificationId === notification.id &&
        typeof linkedJob.payload?.text === 'string' &&
        linkedJob.payload.text.trim() &&
        isCompleteNotificationReply(linkedJob.payload.text) &&
        isAiWritingProof(linkedJob.payload.aiWriting)) {
      // Promote an already accepted notification draft so it outranks ordinary
      // comments. This is a one-time D1 update; subsequent wakes see priority 1.
      if (linkedJob.priority !== 1 && typeof repository.updateJob === 'function') {
        const promoted = Object.freeze({ ...linkedJob, priority: 1 });
        const saved = await repository.updateJob(promoted);
        if (saved === false) throw new Error('saved notification reply priority promotion failed');
        linkedJob = promoted;
      }
      continue;
    }
    if (!['held', 'deferred'].includes(linkedJob?.state)) continue;
    if (recoverableReplacementReasons.has(linkedJob.reason)) {
      result.push(notification);
      continue;
    }
    const retry = inspectRejectedDraftRetry(linkedJob, checkedAt, notification.receivedAt, firstPassOnly, notification.id);
    if (retry?.allowed === true && !['draft-content-rejected-terminal', 'notification-reply-expired'].includes(retry.reason)) {
      result.push(notification);
      continue;
    }
    // Migrate old retryable draft holds into scheduled deferred work. Only
    // uncertain public submissions/readbacks remain held for duplicate safety.
    if (retry && typeof repository.updateJob === 'function') {
      if (['held', 'deferred'].includes(linkedJob.state) &&
          ['draft-content-rejected-terminal', 'draft-first-pass-only-terminal'].includes(retry.reason)) {
        await repository.updateJob(transitionJob(linkedJob, 'failed', {
          reason: 'notification-draft-first-pass-only-terminal',
          nextAttemptAt: null
        }));
      } else if (['held', 'deferred'].includes(linkedJob.state) && [
        'draft-attempt-in-progress',
        'draft-attempt-outcome-unknown-until-next-utc-day',
        'resource-exhausted-until-next-utc-day',
        'output-limited-until-next-utc-day',
        'daily-draft-attempt-limit-reached'
      ].includes(retry.reason)) {
        const startedAt = Date.parse(linkedJob.payload?.draftAttemptStartedAt ?? '');
        const nextAttemptAt = retry.reason === 'draft-attempt-in-progress' && Number.isFinite(startedAt)
          ? new Date(startedAt + 25 * 60 * 1000).toISOString()
          : new Date(Date.parse(checkedAt.slice(0, 10) + 'T00:00:00.000Z') + 24 * 60 * 60 * 1000).toISOString();
        const needsDeferralUpdate = linkedJob.state === 'held' || linkedJob.nextAttemptAt !== nextAttemptAt;
        if (needsDeferralUpdate) {
          const deferred = linkedJob.state === 'held'
            ? transitionJob(linkedJob, 'deferred', { nextAttemptAt })
            : Object.freeze({ ...linkedJob, nextAttemptAt });
          if (await repository.updateJob(deferred) !== true) {
            throw new Error('notification-draft-retry-deferral-not-confirmed');
          }
        }
      }
    }
  }
  return result;
}

function sanitizeDraftDiagnostics(value) {
  if (!value || typeof value !== 'object') return null;
  const provider = {};
  const providerStringFields = {
    failureClass: 80, completionState: 60, finishReason: 80, incompleteReason: 80,
    responseShape: 60, providerCode: 80, failureStage: 80, providerErrorName: 60,
    providerCauseCode: 80, providerMessageClass: 80, providerMessageFingerprint: 40,
    providerModel: 120, pipelineErrorName: 60, pipelineErrorCode: 80
  };
  for (const [field, limit] of Object.entries(providerStringFields)) {
    if (typeof value[field] === 'string' && value[field].trim()) provider[field] = value[field].trim().slice(0, limit);
  }
  for (const field of ['providerHttpStatus', 'textCharacters', 'inputTokens', 'outputTokens']) {
    if (Number.isSafeInteger(value[field]) && value[field] >= 0) provider[field] = value[field];
  }
  for (const field of ['providerInvoked', 'textReturned']) {
    if (typeof value[field] === 'boolean') provider[field] = value[field];
  }
  const promptBudget = value.promptBudget && typeof value.promptBudget === 'object'
    ? Object.fromEntries(['systemPromptChars', 'inputLimit', 'minimumUserPromptChars', 'briefChars', 'skillInstructionChars']
        .filter(field => Number.isSafeInteger(value.promptBudget[field]) && value.promptBudget[field] >= 0)
        .map(field => [field, value.promptBudget[field]]))
    : null;
  return {
    valid: value.valid === true,
    wordCount: Number.isSafeInteger(value.wordCount) ? value.wordCount : null,
    ...(Object.hasOwn(value, 'characterCount') ? { characterCount: Number.isSafeInteger(value.characterCount) ? value.characterCount : null } : {}),
    sentenceCount: Number.isSafeInteger(value.sentenceCount) ? value.sentenceCount : null,
    hasLineBreak: Boolean(value.hasLineBreak),
    hasTerminalPunctuation: Boolean(value.hasTerminalPunctuation),
    endsWithEllipsis: Boolean(value.endsWithEllipsis),
    endsWithDanglingPunctuation: Boolean(value.endsWithDanglingPunctuation),
    finalWord: typeof value.finalWord === 'string' ? value.finalWord.slice(0, 24) : null,
    reasons: Array.isArray(value.reasons)
      ? value.reasons.filter(reason => typeof reason === 'string').slice(0, 8).map(reason => reason.slice(0, 60))
      : [],
    ...(promptBudget && Object.keys(promptBudget).length ? { promptBudget } : {}),
    ...(value.editorialReview && typeof value.editorialReview === 'object' ? {
      editorialReview: {
        scores: Object.fromEntries(['originality', 'specificity', 'personality', 'readerValue', 'witAndEdge']
          .filter(key => Number.isFinite(value.editorialReview.scores?.[key]))
          .map(key => [key, value.editorialReview.scores[key]])),
        total: Number.isFinite(value.editorialReview.total) ? value.editorialReview.total : null,
        passed: value.editorialReview.passed === true,
        failedCategories: Array.isArray(value.editorialReview.failedCategories)
          ? value.editorialReview.failedCategories.filter(item => typeof item === 'string').slice(0, 8).map(item => item.slice(0, 48)) : [],
        tier: ['gold', 'silver', 'rejected'].includes(value.editorialReview.tier) ? value.editorialReview.tier : null
      }
    } : {}),
    ...(Object.keys(provider).length ? { provider } : {})
  };
}


function recordNotificationDraftFailure(summary, reason) {
  const candidate = typeof reason === 'string' ? reason.trim().toLowerCase() : '';
  const code = /^[a-z0-9][a-z0-9-]{0,79}$/u.test(candidate) ? candidate : 'unknown';
  summary.draftFailures = (summary.draftFailures ?? 0) + 1;
  summary.draftFailureReasons ??= {};
  summary.draftFailureReasons[code] = (summary.draftFailureReasons[code] ?? 0) + 1;
}

function captureNotificationDraftFailureDiagnostics(error) {
  const existing = error?.responseDiagnostics ?? error?.draftDiagnostics;
  if (existing && typeof existing === 'object') return existing;
  const pipelineErrorName = typeof error?.name === 'string' &&
    /^[A-Za-z][A-Za-z0-9]{0,31}$/u.test(error.name) ? error.name : 'Error';
  const pipelineErrorCode = typeof error?.code === 'string' &&
    /^[A-Z0-9_]{2,48}$/iu.test(error.code) ? error.code.toUpperCase() : null;
  const knownStages = new Set([
    'creative-context', 'writing-pipeline', 'pre-inference-reservation',
    'workers-ai-inference', 'workers-ai-response', 'usage-settlement',
    'writing-history', 'writing-prompt-budget', 'notification-draft'
  ]);
  const failureStage = knownStages.has(error?.stage) ? error.stage : 'notification-draft';
  return {
    failureClass: 'pipeline-error',
    failureStage,
    pipelineErrorName,
    ...(pipelineErrorCode ? { pipelineErrorCode } : {}),
    ...(typeof error?.providerInvoked === 'boolean' ? { providerInvoked: error.providerInvoked } : {})
  };
}

async function saveRejectedDraftMarker({
  repository, previousJob, jobId, notificationId, currentPostId,
  notification, author, commentText, receivedAt, checkedAt,
  failureKind = 'transient', failureReason = 'draft-generation-failed', failureDiagnostics = null,
  attemptAlreadyReserved = false, additionalAttempts = 0, firstPassOnly = false
}) {
  const currentDay = checkedAt.slice(0, 10);
  const attemptsBefore = previousJob?.payload?.draftDayUtc === currentDay
    ? Number(previousJob.payload?.draftAttemptCount ?? 0) : 0;
  if (!Number.isInteger(additionalAttempts) || additionalAttempts < 0 || additionalAttempts > 2) {
    throw new TypeError('notification draft additionalAttempts must be from 0 to 2');
  }
  const attemptCount = attemptsBefore + (attemptAlreadyReserved ? 0 : 1) + additionalAttempts;
  const contentRejected = failureKind === 'content';
  const resourceExhausted = failureKind === 'resource';
  const attemptInProgress = failureReason === 'draft-generation-in-progress';
  const finalForDay = firstPassOnly
    ? !attemptInProgress
    : !attemptInProgress && (resourceExhausted || attemptCount >= MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY);
  const nextUtcMidnight = new Date(Date.parse(`${currentDay}T00:00:00.000Z`) + 24 * 60 * 60 * 1000).toISOString();
  const nextAttemptAt = firstPassOnly
    ? (attemptInProgress ? checkedAt : null)
    : finalForDay ? nextUtcMidnight : checkedAt;
  const marker = createJob({
    id: jobId,
    idempotencyKey: jobId,
    priority: 3,
    state: firstPassOnly && !attemptInProgress ? 'failed' : 'deferred',
    reason: firstPassOnly && !attemptInProgress ? 'notification-draft-first-pass-only' :
      resourceExhausted ? NOTIFICATION_DRAFT_RESOURCE_EXHAUSTED_REASON :
        contentRejected ? NOTIFICATION_DRAFT_CONTENT_REJECTED_REASON :
          finalForDay ? NOTIFICATION_DRAFT_DAILY_CAP_REASON : NOTIFICATION_DRAFT_RETRYABLE_REASON,
    nextAttemptAt,
    kind: 'notification-reply',
    sourceId: currentPostId,
    payload: {
      postId: currentPostId,
      parentCommentId: notification.parentCommentId ?? null,
      notificationId,
      originalAuthor: author,
      originalComment: notification.content ?? commentText,
      notificationReceivedAt: receivedAt,
      draftDayUtc: currentDay,
      draftAttemptCount: attemptCount,
      draftRejectedAt: checkedAt,
      draftAttemptStartedAt: failureReason === 'draft-generation-in-progress' ? checkedAt :
        previousJob?.payload?.draftAttemptStartedAt ?? checkedAt,
      draftOutcome: failureReason === 'draft-generation-in-progress' ? 'attempt-started' :
        resourceExhausted ? 'resource-exhausted' :
          contentRejected ? 'content-rejected' : 'transient-failure',
      draftFailureReason: String(failureReason ?? 'unknown').slice(0, 100),
      draftFailureDiagnostics: sanitizeDraftDiagnostics(failureDiagnostics),
      draftPolicyRecoveryCount: Number(previousJob?.payload?.draftPolicyRecoveryCount ?? 0) +
        (POLICY_UPGRADE_FROM_VERSIONS.has(previousJob?.payload?.draftPolicyVersion) &&
          previousJob?.payload?.draftPolicyRecoveryVersion !== CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION ? 1 : 0),
      draftPolicyRecoveryVersion: POLICY_UPGRADE_FROM_VERSIONS.has(previousJob?.payload?.draftPolicyVersion) &&
        previousJob?.payload?.draftPolicyRecoveryVersion !== CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION
          ? CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION
          : previousJob?.payload?.draftPolicyRecoveryVersion ?? null,
      draftPolicyVersion: CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION
    },
    createdAt: previousJob?.createdAt ?? checkedAt,
    scheduledAt: checkedAt
  });
  if (previousJob) {
    if (typeof repository.updateJob !== 'function') {
      throw new TypeError('repository.updateJob is required to update a held notification draft');
    }
    const updated = await repository.updateJob(marker);
    if (updated === false) throw new Error('notification-draft-attempt-update-not-confirmed');
  } else {
    const saved = await repository.saveJob(marker);
    if (saved === false) throw new Error('notification-draft-attempt-save-not-confirmed');
  }
  if (typeof repository.getJob === 'function') {
    const persisted = await repository.getJob(jobId);
    if (!persisted || persisted.state !== marker.state ||
        persisted.payload?.draftDayUtc !== currentDay ||
        persisted.payload?.draftAttemptCount !== attemptCount) {
      throw new Error('notification-draft-attempt-readback-not-confirmed');
    }
  }
  if (typeof repository.linkNotificationReplyJob === 'function') {
    await repository.linkNotificationReplyJob(notificationId, jobId);
    if (typeof repository.getNotification === 'function') {
      const linked = await repository.getNotification(notificationId);
      if (linked?.replyJobId !== jobId) throw new Error('notification-reply-link-not-confirmed');
    }
  }
  return { attemptCount, finalForDay, contentRejected, resourceExhausted, nextAttemptAt, job: marker };
}




/**
 * Draft and durably queue one reply for one already-persisted public comment.
 * The caller owns the zero-retry Workflow boundary; this operation preserves
 * the same daily-attempt, retry-eligibility, editorial-proof and deterministic-job rules
 * used by the compatibility synchroniser.
 */
async function draftNotificationReplyWorkUnit({
  repository,
  draftReply,
  clock,
  notification,
  currentPostId,
  id,
  notificationId,
  author,
  content,
  receivedAt,
  checkedAt,
  pendingRecord = null,
  expiredReplyJobIds = new Set(),
  summary,
  getNotificationWritingContext,
  firstPassOnly = false
} = {}) {
  if (!repository || typeof draftReply !== 'function' || !clock || typeof clock.now !== 'function' ||
      !notification || typeof notification !== 'object' || !summary ||
      typeof getNotificationWritingContext !== 'function' || !(expiredReplyJobIds instanceof Set)) {
    throw new TypeError('notification reply draft work unit dependencies are invalid');
  }
  const standardJobId = deterministicId('notification-reply', id);
  const shortV1JobId = deterministicId('notification-reply-short-v1', id);
  const shortV2JobId = deterministicId('notification-reply-short-v2', id);
  const joinedJobProvided = pendingRecord &&
    pendingRecord.replyJobId === notification.replyJobId &&
    Object.hasOwn(pendingRecord, 'linkedReplyJob');
  const linkedJobProvided = joinedJobProvided || Object.hasOwn(notification, 'linkedReplyJob');
  let existingJob = joinedJobProvided
    ? pendingRecord.linkedReplyJob ?? null
    : linkedJobProvided ? notification.linkedReplyJob ?? null : null;
  if (!linkedJobProvided && notification.replyJobId && typeof repository.getJob === 'function') {
    existingJob = await repository.getJob(notification.replyJobId);
  }
  if (!existingJob && standardJobId !== notification.replyJobId &&
      typeof repository.getJob === 'function') {
    // A stale linked id may coexist with the original deterministic job.
    // Keep that fallback without re-reading valid joined jobs.
    existingJob = await repository.getJob(standardJobId);
  }
  let jobId = standardJobId;
  let rejectedDraftRetry = null;
  const replacementReasons = ['replaced-by-short-comment-draft', 'replaced-by-incomplete-short-comment-draft'];
  if (existingJob) {
    const retryCheckedAt = iso(clock.now()) ?? checkedAt;
    const rejectedRetry = inspectRejectedDraftRetry(existingJob, retryCheckedAt, notification.receivedAt ?? receivedAt, firstPassOnly, notificationId);
    if (rejectedRetry) {
      if (!rejectedRetry.allowed) {
        if (rejectedRetry.reason === 'draft-first-pass-only-terminal' &&
            typeof repository.updateJob === 'function' && ['held', 'deferred'].includes(existingJob.state)) {
          await repository.updateJob(transitionJob(existingJob, 'failed', {
            reason: 'notification-draft-first-pass-only-terminal',
            nextAttemptAt: null
          }));
        }
        if (rejectedRetry.reason === 'notification-reply-expired') {
          try {
            const expiry = await expireNotificationReplyWork(repository, notification, retryCheckedAt);
            if (expiry.expired) summary.expiredNotifications += 1;
            if (expiry.replyJobExpired && expiry.replyJobId && !expiredReplyJobIds.has(expiry.replyJobId)) {
              expiredReplyJobIds.add(expiry.replyJobId);
              summary.expiredReplyJobs += 1;
            }
          } catch (error) {
  if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push('An expired reply could not be durably closed; it remains held without a new draft.');
          }
          summary.alreadyHandled += 1;
          return Object.freeze({ status: 'handled' });
        }
        if (typeof repository.linkNotificationReplyJob === 'function' && notification.replyJobId !== existingJob.id) {
          await repository.linkNotificationReplyJob(notificationId, existingJob.id);
        }
        summary.alreadyHandled += 1;
        summary.pendingWork.push(rejectedRetry.reason === 'draft-content-rejected-terminal'
          ? 'A rejected reply was closed as a terminal editorial outcome; it is not left in the held queue.'
          : rejectedRetry.reason === 'draft-attempt-in-progress'
            ? 'A reply has a live draft attempt in progress; duplicate drafting is prevented.'
            : rejectedRetry.reason === 'draft-attempt-outcome-unknown-until-next-utc-day'
              ? 'A previous draft attempt ended without a durable result; the reply is deferred until the next UTC day to protect the total attempt budget.'
              : rejectedRetry.reason === 'resource-exhausted-until-next-utc-day'
                ? 'A reply is deferred until the daily AI resource allowance refreshes at 00:00 UTC.'
                : rejectedRetry.reason === 'output-limited-until-next-utc-day'
                  ? 'An output-limited reply is deferred until the next UTC day.'
                  : 'A reply is deferred until the next UTC day after three total AI attempts.');
        return Object.freeze({ status: 'handled' });
      }
      jobId = existingJob.id;
      rejectedDraftRetry = rejectedRetry.reason === 'draft-policy-upgrade-recovery'
        ? { ...existingJob, policyUpgradeRecovery: true }
        : existingJob;
    } else {
      const replaceQueuedDraft = ['queued', 'deferred'].includes(existingJob.state) && !isCompleteNotificationReply(existingJob.payload?.text);
      const retryHeldDraft = existingJob.state === 'held' && replacementReasons.includes(existingJob.reason);
      if (replaceQueuedDraft) {
        const held = transitionJob(existingJob, 'held', { reason: 'replaced-by-incomplete-short-comment-draft' });
        await repository.updateJob(held);
        jobId = shortV2JobId;
      } else if (retryHeldDraft) {
        jobId = shortV2JobId;
      } else {
        if (typeof repository.linkNotificationReplyJob === 'function' && notification.replyJobId !== existingJob.id) {
          await repository.linkNotificationReplyJob(notificationId, existingJob.id);
        }
        summary.alreadyHandled += 1;
        return Object.freeze({ status: 'handled' });
      }
    }
  }
  if (!rejectedDraftRetry && jobId === shortV2JobId && typeof repository.getJob === 'function') {
    const oldShort = await repository.getJob(shortV1JobId);
    if (oldShort) {
      const oldShortIsReplaceable = ['queued', 'deferred'].includes(oldShort.state) && !isCompleteNotificationReply(oldShort.payload?.text);
      const oldShortWasHeldForReplacement = oldShort.state === 'held' && replacementReasons.includes(oldShort.reason);
      if (oldShortIsReplaceable) {
        await repository.updateJob(transitionJob(oldShort, 'held', { reason: 'replaced-by-incomplete-short-comment-draft' }));
      } else if (!oldShortWasHeldForReplacement) {
        if (typeof repository.linkNotificationReplyJob === 'function') await repository.linkNotificationReplyJob(notificationId, oldShort.id);
        summary.alreadyHandled += 1;
        return Object.freeze({ status: 'handled' });
      }
    }
  }
  if (!rejectedDraftRetry && typeof repository.getJob === 'function') {
    const replacement = await repository.getJob(jobId);
    if (replacement) {
      const retryCheckedAt = iso(clock.now()) ?? checkedAt;
      const rejectedRetry = inspectRejectedDraftRetry(replacement, retryCheckedAt, notification.receivedAt ?? receivedAt, firstPassOnly, notificationId);
      if (rejectedRetry) {
        if (!rejectedRetry.allowed) {
          if (typeof repository.linkNotificationReplyJob === 'function' && notification.replyJobId !== replacement.id) {
            await repository.linkNotificationReplyJob(notificationId, replacement.id);
          }
          summary.alreadyHandled += 1;
          summary.pendingWork.push(rejectedRetry.reason === 'draft-attempt-in-progress'
            ? `A reply to ${author} has a live draft attempt in progress; duplicate drafting is prevented.`
            : rejectedRetry.reason === 'resource-exhausted-until-next-utc-day'
              ? `A reply to ${author} is deferred until the daily AI resource allowance refreshes at 00:00 UTC.`
              : rejectedRetry.reason === 'output-limited-until-next-utc-day'
                ? `An output-limited reply to ${author} is deferred until the next UTC day.`
                : `A reply to ${author} is deferred until the next UTC day after three draft attempts.`);
          return Object.freeze({ status: 'handled' });
        }
        jobId = replacement.id;
        rejectedDraftRetry = replacement;
      } else {
        if (['queued', 'deferred'].includes(replacement.state) && !isCompleteNotificationReply(replacement.payload?.text)) {
          await repository.updateJob(transitionJob(replacement, 'held', { reason: 'replaced-by-incomplete-short-comment-draft' }));
          summary.pendingWork.push(`A complete reply to ${author} on post ${currentPostId} is still waiting.`);
          return Object.freeze({ status: 'handled' });
        }
        if (typeof repository.linkNotificationReplyJob === 'function' && notification.replyJobId !== replacement.id) {
          await repository.linkNotificationReplyJob(notificationId, replacement.id);
        }
        summary.alreadyHandled += 1;
        return Object.freeze({ status: 'handled' });
      }
    }
  }
  if (summary.draftAttempts >= summary.notificationReplyDraftBudget) {
    if (!summary.draftLimitReached) {
      summary.pendingWork.push(summary.draftingPausedByBacklog
        ? 'Inbox items were saved, but reply drafting remains paused until queue capacity is available.'
        : 'The three-draft per-wake capacity was reached; saved replies will resume on a later wake.');
    }
    summary.draftLimitReached = true;
    // Continue scanning the page; durable pending records resume on a later wake.
    return Object.freeze({ status: 'handled' });
  }
  const draftCheckedAt = iso(clock.now()) ?? checkedAt;
  summary.draftAttempts += 1;
  // Save the attempt marker BEFORE calling AI. A transient failure can retry
  // on the next natural heartbeat; if D1 cannot confirm this marker, no paid-for
  // draft call is allowed.
  const draftRetryAttempt = rejectedDraftRetry?.policyUpgradeRecovery
    ? 0
    : rejectedDraftRetry
      ? Number(rejectedDraftRetry.payload?.draftAttemptCount ?? 0) : 0;
  const draftAttemptsUsedBefore = rejectedDraftRetry?.payload?.draftDayUtc === draftCheckedAt.slice(0, 10)
    ? Number(rejectedDraftRetry.payload?.draftAttemptCount ?? 0) : 0;
  if (!Number.isInteger(draftAttemptsUsedBefore) || draftAttemptsUsedBefore < 0 ||
      draftAttemptsUsedBefore >= MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY) {
    throw new Error('notification-draft-attempt-budget-inconsistent');
  }
  const remainingDraftAttempts = MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY - draftAttemptsUsedBefore;
  const maxRewriteAttempts = firstPassOnly ? 0 : Math.max(0, remainingDraftAttempts - 1);
  // Preserve the previous QA result before the in-progress marker is
  // written. The next draft receives only structured diagnostics,
  // never the rejected draft text.
  const previousDraftFeedback = rejectedDraftRetry && [
    'comment-incomplete-or-unpunctuated',
    'comment-too-long',
    'reply-format-check-failed',
    'notification-reply-incomplete-or-too-long',
    'writing-quality-rejected'
  ].includes(rejectedDraftRetry.payload?.draftFailureReason)
    ? {
        failureReason: rejectedDraftRetry.payload.draftFailureReason,
        diagnostics: rejectedDraftRetry.payload.draftFailureDiagnostics ?? null
      }
    : null;
  let attemptMarker;
  try {
    attemptMarker = await saveRejectedDraftMarker({
      repository, previousJob: rejectedDraftRetry, jobId, notificationId, currentPostId,
      notification, author, commentText: content.trim(), receivedAt, checkedAt: draftCheckedAt,
      failureKind: 'transient', failureReason: 'draft-generation-in-progress', firstPassOnly
    });
  } catch (error) {
  if (isD1DailyResourceLimitError(error)) throw error;
    // A failed pre-AI marker write must not consume a pacing slot:
    // no paid AI request has been made. Release only our own marker.
    try {
      await repository.releaseNotificationDraftPacing?.({ lastDraftAt: draftCheckedAt });
    } catch (error) {
  if (isD1DailyResourceLimitError(error)) throw error;
  /* Preserve the original error and never call AI. */
        }
    throw error;
  }
  rejectedDraftRetry = attemptMarker.job;
  let draft;
  try {
    draft = await draftReply({
      notification: structuredClone(notification),
      currentPostId,
      untrustedCommentText: typeof notification.content === 'string' && notification.content.trim()
        ? notification.content : content.trim(),
      checkedAt: iso(clock.now()) ?? draftCheckedAt,
      retryAttempt: draftRetryAttempt,
      maxRewriteAttempts,
      previousDraftFeedback,
      writingBrief: await getNotificationWritingContext()
    });
  } catch (error) {
  if (isD1DailyResourceLimitError(error)) throw error;
    recordNotificationDraftFailure(summary, error?.code ?? error?.name ?? 'unknown');
    const failureDiagnostics = captureNotificationDraftFailureDiagnostics(error);
    summary.draftFailureDetails.push({
      reason: String(error?.code ?? error?.name ?? 'unknown').toLowerCase().slice(0, 80),
      diagnostics: sanitizeDraftDiagnostics(failureDiagnostics)
    });
    const held = await saveRejectedDraftMarker({
      repository, previousJob: rejectedDraftRetry, jobId, notificationId, currentPostId,
      notification, author, commentText: content.trim(), receivedAt, checkedAt: iso(clock.now()) ?? draftCheckedAt,
      failureKind: 'content', failureReason: error?.code ?? error?.name ?? 'unknown',
      failureDiagnostics,
      attemptAlreadyReserved: true, firstPassOnly
    });
    summary.warnings.push(`Reply draft failed for notification ${notificationId}: ${error?.code ?? error?.message ?? error?.name ?? 'unknown'}`);
    summary.pendingWork.push(firstPassOnly
      ? `A reply to ${author} failed its first-pass draft and was skipped; Rusty will move on without retrying it.`
      : held.resourceExhausted
        ? `A reply to ${author} is deferred until the daily AI resource allowance refreshes at 00:00 UTC.`
        : held.finalForDay
          ? `A reply to ${author} is deferred until the next UTC day after three draft attempts; it is not left in the held queue.`
          : `A reply to ${author} is scheduled for another controlled draft attempt on the next natural heartbeat.`);
    return Object.freeze({ status: 'handled' });
  }
  const replyText = typeof draft === 'string' ? draft : draft?.text;
  const aiWriting = draft && typeof draft === 'object' ? draft.aiWriting : null;
  if (draft?.accepted === false || !isAiWritingProof(aiWriting) || typeof replyText !== 'string' || !isCompleteNotificationReply(replyText)) {
    const draftFailureReason = typeof draft?.reason === 'string' ? draft.reason :
      !isAiWritingProof(aiWriting) ? 'ai-writing-proof-missing' : 'reply-format-check-failed';
    recordNotificationDraftFailure(summary, draftFailureReason);
    const formatFailure = [
      'comment-incomplete-or-unpunctuated',
      'comment-too-long',
      'reply-format-check-failed',
      'notification-reply-incomplete-or-too-long',
      'writing-quality-rejected'
    ].includes(draftFailureReason);
    const repairAttemptsUsed = Number.isInteger(draft?.repairAttempts) ? draft.repairAttempts : 0;
    const attemptsUsed = Number(rejectedDraftRetry?.payload?.draftAttemptCount ?? 1) + repairAttemptsUsed;
    const resourceFailure = [
      'ai-daily-neuron-quota-exhausted',
      'neuron-budget-reservation-denied',
      'exhausted'
    ].includes(draftFailureReason);
    const transientFailure = [
      'ai-request-failed',
      'ai-response-empty',
      'ai-response-output-limited',
      'ai-provider-error',
      'ai-provider-timeout',
      'ai-response-malformed',
      'ai-writing-proof-missing',
      'notification-ai-writer-unavailable'
    ].includes(draftFailureReason) ||
      (formatFailure && attemptsUsed < MAX_NOTIFICATION_DRAFT_ATTEMPTS_PER_UTC_DAY);
    const held = await saveRejectedDraftMarker({
      repository, previousJob: rejectedDraftRetry, jobId, notificationId, currentPostId,
      notification, author, commentText: content.trim(), receivedAt, checkedAt: iso(clock.now()) ?? draftCheckedAt,
      failureKind: resourceFailure ? 'resource' : transientFailure ? 'transient' : 'content',
      failureReason: draftFailureReason,
      firstPassOnly,
      failureDiagnostics: draft && typeof draft === 'object' ? {
        ...(draft.responseDiagnostics && typeof draft.responseDiagnostics === 'object' ? draft.responseDiagnostics : {}),
        ...(draft.draftDiagnostics && typeof draft.draftDiagnostics === 'object' ? draft.draftDiagnostics : {}),
        ...(draft.repairDiagnostics && typeof draft.repairDiagnostics === 'object' ? draft.repairDiagnostics : {})
      } : null,
      attemptAlreadyReserved: true,
      additionalAttempts: repairAttemptsUsed
    });
    summary.warnings.push('A reply draft was rejected (' + draftFailureReason + ') and recorded.');
    summary.pendingWork.push(held.resourceExhausted
      ? 'The reply is deferred until the daily AI resource allowance refreshes at 00:00 UTC.'
      : held.finalForDay
        ? 'The reply is deferred until the next UTC day after three draft attempts; it is not left in the held queue.'
        : 'The reply is scheduled for another controlled draft attempt on the next natural heartbeat.');
    return Object.freeze({ status: 'handled' });
  }
  const job = createJob({
    id: jobId,
    idempotencyKey: jobId,
    // Notification replies are time-sensitive and must outrank ordinary
    // discussion work so they are not left waiting until their source comment expires.
    priority: 1,
    reason: 'reply to a new Moltbook notification',
    kind: 'notification-reply',
    sourceId: currentPostId,
    payload: {
      text: replyText.trim(),
      aiWriting,
      commentDraftEditorialReview: sanitiseWritingExampleReview(draft),
      creativeContext: draft && typeof draft === 'object' && draft.creativeContext
        ? draft.creativeContext : null,
      postId: currentPostId,
      parentCommentId: id,
      notificationId,
      originalAuthor: author,
      originalComment: notification.content ?? content.trim(),
      notificationReceivedAt: receivedAt,
      ...(Number(rejectedDraftRetry?.payload?.draftPolicyRecoveryCount ?? 0) > 0 ? {
        draftDayUtc: rejectedDraftRetry.payload.draftDayUtc ?? checkedAt.slice(0, 10),
        draftAttemptCount: Number(rejectedDraftRetry.payload.draftAttemptCount ?? 1),
        draftPolicyRecoveryCount: Number(rejectedDraftRetry.payload.draftPolicyRecoveryCount),
        draftPolicyRecoveryVersion: rejectedDraftRetry.payload.draftPolicyRecoveryVersion ?? null,
        draftPolicyVersion: rejectedDraftRetry.payload.draftPolicyVersion ?? CURRENT_NOTIFICATION_DRAFT_POLICY_VERSION
      } : {})
    },
    createdAt: checkedAt,
    scheduledAt: checkedAt
  });
  if (rejectedDraftRetry) {
    const updated = await repository.updateJob(job);
    if (updated === false) throw new Error('notification-reply-draft-save-not-confirmed');
  } else {
    const saved = await repository.saveJob(job);
    if (saved === false) throw new Error('notification-reply-draft-save-not-confirmed');
  }
  if (typeof repository.getJob === 'function') {
    const persisted = await repository.getJob(job.id);
    if (persisted?.state !== 'queued' || persisted.payload?.text !== replyText.trim()) {
      throw new Error('notification-reply-draft-readback-not-confirmed');
    }
  }
  if (typeof repository.linkNotificationReplyJob === 'function') {
    await repository.linkNotificationReplyJob(notificationId, jobId);
  }
  summary.replyJobsCreated += 1;
  summary.draftAccepted += 1;
  summary.replyJobIds.push(jobId);
  return Object.freeze({ status: 'queued', jobId: summary.replyJobIds.at(-1) ?? null });
}
/**
 * Commit the inbox-page cursor only after every inbox item is durably saved.
 * A terminal page retains its current non-null cursor so later arrivals can
 * be polled from the tail without resetting the independent post scan cursor.
 */
export async function commitNotificationInboxPageWorkUnit({
  repository,
  pageFullyProcessed = false,
  pageCursorAtStart = null,
  nextPageCursor = null,
  hasMore = false
} = {}) {
  const validCursor = value => value === null ||
    (typeof value === 'string' && value.length <= 512 &&
     !/[\u0000-\u001f]/u.test(value));
  if (!repository || typeof repository !== 'object') {
    throw new TypeError('notification inbox cursor commit requires a repository');
  }
  if (typeof pageFullyProcessed !== 'boolean' || typeof hasMore !== 'boolean') {
    throw new TypeError('notification inbox cursor commit requires boolean completion and pagination flags');
  }
  if (!validCursor(pageCursorAtStart) || !validCursor(nextPageCursor)) {
    throw new TypeError('notification inbox cursor commit contains an invalid cursor');
  }
  if (!pageFullyProcessed) {
    return Object.freeze({
      status: 'held',
      reason: 'inbox-page-work-incomplete',
      pageCursorPersisted: null,
      pageCursorAdvanced: false,
      pageCursorHasMore: pageCursorAtStart !== null,
      scanCursorReset: false,
      atomic: false
    });
  }
  if (hasMore && (!nextPageCursor || nextPageCursor === pageCursorAtStart)) {
    return Object.freeze({
      status: 'held',
      reason: 'next-inbox-page-cursor-unavailable',
      pageCursorPersisted: null,
      pageCursorAdvanced: false,
      pageCursorHasMore: pageCursorAtStart !== null,
      scanCursorReset: false,
      atomic: false
    });
  }
  const targetCursor = hasMore ? nextPageCursor : pageCursorAtStart;
  // A terminal page is polled again with the same cursor. Do not rewrite the
  // paired checkpoint in that case: it would reset the independent post scan
  // cursor on every heartbeat and repeatedly select the same posts.
  if (targetCursor === pageCursorAtStart) {
    if (typeof repository.setNotificationPageCursor !== 'function') {
      return Object.freeze({
        status: 'unavailable',
        reason: 'notification-page-cursor-storage-unavailable',
        pageCursorPersisted: null,
        pageCursorAdvanced: false,
        pageCursorHasMore: targetCursor !== null,
        scanCursorReset: false,
        atomic: false
      });
    }
    try {
      const saved = await repository.setNotificationPageCursor(targetCursor, {
        expectedCursor: pageCursorAtStart
      });
      if (saved === false) throw new Error('notification-page-cursor-start-mismatch');
      return Object.freeze({
        status: 'committed',
        reason: null,
        pageCursorPersisted: true,
        pageCursorAdvanced: false,
        pageCursorHasMore: targetCursor !== null,
        scanCursorReset: false,
        atomic: false
      });
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      return Object.freeze({
        status: 'failed',
        reason: error?.code ?? error?.message ?? 'notification-page-cursor-save-failed',
        pageCursorPersisted: false,
        pageCursorAdvanced: false,
        pageCursorHasMore: pageCursorAtStart !== null,
        scanCursorReset: false,
        atomic: false
      });
    }
  }
  if (typeof repository.setNotificationContinuationCheckpoint === 'function') {
    try {
      const saved = await repository.setNotificationContinuationCheckpoint({
        pageCursor: targetCursor,
        scanCursor: null,
        expectedPageCursor: pageCursorAtStart
      });
      if (saved === false) throw new Error('notification-continuation-checkpoint-not-confirmed');
      return Object.freeze({
        status: 'committed',
        reason: null,
        pageCursorPersisted: true,
        pageCursorAdvanced: targetCursor !== pageCursorAtStart,
        pageCursorHasMore: targetCursor !== null,
        scanCursorReset: true,
        atomic: true
      });
    } catch (error) {
      if (isD1DailyResourceLimitError(error)) throw error;
      return Object.freeze({
        status: 'failed',
        reason: error?.code ?? error?.message ?? 'notification-continuation-checkpoint-failed',
        pageCursorPersisted: false,
        pageCursorAdvanced: false,
        pageCursorHasMore: pageCursorAtStart !== null,
        scanCursorReset: false,
        atomic: true
      });
    }
  }
  if (typeof repository.setNotificationPageCursor !== 'function') {
    return Object.freeze({
      status: 'unavailable',
      reason: 'notification-page-cursor-storage-unavailable',
      pageCursorPersisted: null,
      pageCursorAdvanced: false,
      pageCursorHasMore: pageCursorAtStart !== null,
      scanCursorReset: false,
      atomic: false
    });
  }
  try {
    const saved = await repository.setNotificationPageCursor(targetCursor, { expectedCursor: pageCursorAtStart });
    if (saved === false) throw new Error('notification-page-cursor-not-confirmed');
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    return Object.freeze({
      status: 'failed',
      reason: error?.code ?? error?.message ?? 'notification-page-cursor-save-failed',
      pageCursorPersisted: false,
      pageCursorAdvanced: false,
      pageCursorHasMore: pageCursorAtStart !== null,
      scanCursorReset: false,
      atomic: false
    });
  }
  if (typeof repository.setNotificationScanCursor !== 'function') {
    return Object.freeze({
      status: 'committed',
      reason: null,
      pageCursorPersisted: true,
      pageCursorAdvanced: targetCursor !== pageCursorAtStart,
      pageCursorHasMore: targetCursor !== null,
      scanCursorReset: null,
      atomic: false
    });
  }
  try {
    const reset = await repository.setNotificationScanCursor(null);
    if (reset === false) throw new Error('notification-scan-cursor-reset-not-confirmed');
    return Object.freeze({
      status: 'committed',
      reason: null,
      pageCursorPersisted: true,
      pageCursorAdvanced: targetCursor !== pageCursorAtStart,
      pageCursorHasMore: targetCursor !== null,
      scanCursorReset: true,
      atomic: false
    });
  } catch (error) {
    if (isD1DailyResourceLimitError(error)) throw error;
    return Object.freeze({
      status: 'partial',
      reason: error?.code ?? error?.message ?? 'notification-scan-cursor-reset-failed',
      pageCursorPersisted: true,
      pageCursorAdvanced: targetCursor !== pageCursorAtStart,
      pageCursorHasMore: targetCursor !== null,
      scanCursorReset: false,
      atomic: false
    });
  }
}

export function inspectNotificationReplyQueue(records, { readFailed = false, joined = false, limit = 500 } = {}) {
  const unavailable = { available: false, pending: 0, outstanding: 0, held: 0 };
  if (readFailed || !joined || !Array.isArray(records) || records.length >= limit) return unavailable;

  const jobs = new Map();
  const jobOwners = new Map();
  const notificationIds = new Set();
  const knownStates = new Set(['queued', 'deferred', 'running', 'held', 'completed', 'failed']);
  for (const notification of records) {
    if (!object(notification) || typeof notification.id !== 'string' ||
        !notification.id.trim() || notificationIds.has(notification.id) ||
        !Object.hasOwn(notification, 'linkedReplyJob')) return unavailable;
    notificationIds.add(notification.id);

    const rawJobId = notification.replyJobId ?? null;
    const linkedJob = notification.linkedReplyJob;
    if (rawJobId == null) {
      if (linkedJob !== null) return unavailable;
      continue;
    }
    if (typeof rawJobId !== 'string' || !rawJobId.trim()) return unavailable;
    const jobId = rawJobId.trim();
    if (!linkedJob || linkedJob.id !== jobId || linkedJob.kind !== 'notification-reply' ||
        !knownStates.has(linkedJob.state) ||
        linkedJob.payload?.notificationId !== notification.id) return unavailable;

    const previousOwner = jobOwners.get(jobId);
    if (previousOwner && previousOwner !== notification.id) return unavailable;
    jobOwners.set(jobId, notification.id);
    if (linkedJob.state === 'completed' || linkedJob.state === 'failed') continue;

    const previousState = jobs.get(jobId);
    if (previousState && previousState !== linkedJob.state) return unavailable;
    if (linkedJob.state === 'held') {
      jobs.set(jobId, 'held');
      continue;
    }
    // A saved public action awaiting verification is not draft backlog.
    if (READBACK_ONLY_NOTIFICATION_JOB_REASONS.has(linkedJob.reason)) continue;
    jobs.set(jobId, linkedJob.state);
  }

  const states = [...jobs.values()];
  return {
    available: true,
    pending: states.filter(state => state === 'queued' || state === 'deferred').length,
    outstanding: states.filter(state => state === 'queued' || state === 'deferred' || state === 'running').length,
    held: states.filter(state => state === 'held').length
  };
}

export function createMoltbookNotificationSynchronizer({
  readClient,
  homeReadClient = null,
  repository,
  agentName,
  agentId = null,
  draftReply,
  clock,
  maxPosts = 20,
  maxCommentsPerPost = 100,
  maxNotificationItemsPerPost = maxCommentsPerPost,
  maxDraftsPerSync = 5,
  firstPassOnly = false,
  // Queue-depth fields gate live first-pass drafting; held/readback-only work is diagnostic-only.
  maxPendingReplyJobs = maxDraftsPerSync,
  maxOutstandingReplyJobs = 15
} = {}) {
  if (!readClient || typeof readClient.getNotifications !== 'function' ||
      typeof readClient.getPostComments !== 'function') {
    throw new TypeError('Moltbook notification and post-comment read methods are required');
  }
  const homeClient = homeReadClient ?? readClient;
  if (!homeClient || typeof homeClient !== 'object') {
    throw new TypeError('Moltbook home activity reader must be a read client');
  }
  if (!repository || typeof repository.saveNotification !== 'function' ||
      typeof repository.saveJob !== 'function') {
    throw new TypeError('persistent notification and job storage is required');
  }
  if (typeof agentName !== 'string' || !agentName.trim()) throw new TypeError('agentName is required');
  if (agentId !== null && (typeof agentId !== 'string' || !agentId.trim())) throw new TypeError('agentId must be a non-empty string when supplied');
  if (typeof draftReply !== 'function') throw new TypeError('a guarded notification reply writer is required');
  if (!clock || typeof clock.now !== 'function') throw new TypeError('notification clock is required');
  if (!Number.isInteger(maxPosts) || maxPosts < 1 || maxPosts > 100) throw new TypeError('maxPosts must be from 1 to 100');
  if (!Number.isInteger(maxCommentsPerPost) || maxCommentsPerPost < 1 || maxCommentsPerPost > 200) {
    throw new TypeError('maxCommentsPerPost must be from 1 to 200');
  }
  if (!Number.isInteger(maxNotificationItemsPerPost) || maxNotificationItemsPerPost < 1 || maxNotificationItemsPerPost > 200) {
    throw new TypeError('maxNotificationItemsPerPost must be from 1 to 200');
  }
  if (!Number.isInteger(maxDraftsPerSync) || maxDraftsPerSync < 1 || maxDraftsPerSync > 20) {
    throw new TypeError('maxDraftsPerSync must be from 1 to 20');
  }
  if (!Number.isInteger(maxPendingReplyJobs) || maxPendingReplyJobs < 1 || maxPendingReplyJobs > 100) {
    throw new TypeError('maxPendingReplyJobs must be from 1 to 100');
  }
  if (!Number.isInteger(maxOutstandingReplyJobs) || maxOutstandingReplyJobs < 1 || maxOutstandingReplyJobs > 100) {
    throw new TypeError('maxOutstandingReplyJobs must be from 1 to 100');
  }

  return Object.freeze({
    async readHomeActivityWorkUnit() {
      if (typeof homeClient.getHome !== 'function') {
        return Object.freeze({ status: 'not-supported', rows: [], reason: 'home-read-not-supported' });
      }
      const budget = typeof homeClient.getBudgetSnapshot === 'function'
        ? homeClient.getBudgetSnapshot() : null;
      if (Number.isFinite(budget?.remaining) && budget.remaining < 1) {
        return Object.freeze({ status: 'deferred', rows: [], reason: 'core-read-budget-exhausted' });
      }
      try {
        const rows = publicHomeActivity(await homeClient.getHome());
        return Object.freeze({ status: 'available', rows: Object.freeze(rows) });
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        return Object.freeze({
          status: 'unavailable',
          rows: [],
          reason: error?.code ?? error?.name ?? 'home-read-failed'
        });
      }
    },
    async selectPostQueueWorkUnit(input = {}) {
      const checkedAt = iso(input.checkedAt ?? clock.now());
      if (!checkedAt) throw new TypeError('notification post selection requires a valid checked-at timestamp');
      const limit = input.limit ?? maxPosts;
      const listPending = typeof repository.listPendingNotificationsWithJobs === 'function'
        ? repository.listPendingNotificationsWithJobs.bind(repository)
        : typeof repository.listPendingNotifications === 'function'
          ? repository.listPendingNotifications.bind(repository) : null;
      if (!listPending) throw new TypeError('notification post selection cannot read saved notification records');
      const pendingRecords = await listPending(500);
      if (!Array.isArray(pendingRecords)) throw new TypeError('saved notification records are invalid');
      const recoverable = await pendingNotificationsNeedingRecovery(pendingRecords, repository, checkedAt, firstPassOnly);
      const activePending = recoverable.filter(item =>
        !isNotificationReplyExpired(item?.receivedAt, checkedAt)
      );
      let retryStates = [];
      if (typeof repository.listPendingNotificationCommentPageStates === 'function') {
        retryStates = await repository.listPendingNotificationCommentPageStates(100);
        if (!Array.isArray(retryStates)) throw new TypeError('notification comment retry state list is invalid');
      }
      const expiredHomeIds = new Set((input.homeActivityRows ?? [])
        .filter(row => isNotificationReplyExpired(row?.latestAt, checkedAt))
        .map(row => typeof row?.postId === 'string' ? row.postId.trim() : '')
        .filter(Boolean));
      const activeNotificationPostIds = new Set(activePending
        .map(item => typeof item?.postId === 'string' ? item.postId.trim() : '')
        .filter(Boolean));
      const retainedRetryStates = [];
      for (const state of retryStates) {
        const id = typeof state?.postId === 'string' ? state.postId.trim() : '';
        if (!id || !expiredHomeIds.has(id) || activeNotificationPostIds.has(id) ||
            typeof repository.setNotificationCommentPageState !== 'function') {
          retainedRetryStates.push(state);
          continue;
        }
        try {
          const cleared = await repository.setNotificationCommentPageState(id, null);
          if (cleared === false) retainedRetryStates.push(state);
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          retainedRetryStates.push(state);
        }
      }
      let lastPostId = null;
      let lastPostPageCursor = null;
      let lastPostPagePostIds = [];
      if (typeof repository.getNotificationScanCursor === 'function') {
        try {
          const saved = await repository.getNotificationScanCursor();
          lastPostId = typeof saved === 'string' ? saved : saved?.postId ?? null;
          lastPostPageCursor = typeof saved === 'object' && saved !== null
            ? saved.pageCursor ?? null : null;
          lastPostPagePostIds = typeof saved === 'object' && saved !== null &&
              Array.isArray(saved.pagePostIds) ? saved.pagePostIds : [];
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          return Object.freeze({
            status: 'unavailable',
            reason: 'notification-scan-cursor-read-failed',
            posts: Object.freeze([]),
            hasMore: false,
            remainingCount: 0,
            nextScanCursor: null,
            pendingNotificationRecordsLoaded: pendingRecords.length,
            pendingNotificationsSelected: activePending.length,
            retryStatesLoaded: retryStates.length
          });
        }
      }
      const queue = planNotificationPostQueueWorkUnit({
        homeActivityRows: Array.isArray(input.homeActivityRows) ? input.homeActivityRows : [],
        currentPagePostIds: Array.isArray(input.currentPagePostIds) ? input.currentPagePostIds : [],
        pendingNotifications: activePending,
        retryStates: retainedRetryStates,
        lastPostId,
        lastPostPageCursor,
        lastPostPagePostIds,
        pageCursor: input.pageCursor ?? null,
        now: checkedAt,
        limit
      });
      if (queue.pageInventoryConflict) {
        return Object.freeze({
          status: 'unavailable',
          reason: 'notification-page-post-inventory-conflict',
          posts: Object.freeze([]),
          hasMore: true,
          remainingCount: 1,
          nextScanCursor: lastPostId,
          currentPagePendingPostIds: Object.freeze([]),
          pagePostIds: Object.freeze([])
        });
      }
      const statesByPost = new Map();
      if (queue.posts.length && typeof repository.getNotificationCommentPageStates === 'function') {
        const states = await repository.getNotificationCommentPageStates(queue.posts.map(item => item.postId));
        if (!Array.isArray(states)) throw new TypeError('notification comment-page state batch is invalid');
        for (const state of states) {
          if (typeof state?.postId === 'string') statesByPost.set(state.postId, state);
        }
      }
      const selectedPostIds = new Set(queue.posts.map(item => item.postId));
      const pendingByPost = new Map();
      for (const notification of activePending) {
        const postId = typeof notification?.postId === 'string' ? notification.postId.trim() : '';
        const commentId = typeof notification?.commentId === 'string' ? notification.commentId.trim() : '';
        if (!selectedPostIds.has(postId) || !commentId) continue;
        if (!pendingByPost.has(postId)) pendingByPost.set(postId, []);
        const records = pendingByPost.get(postId);
        if (records.some(item => item.commentId === commentId)) continue;
        records.push(Object.freeze({
          commentId,
          authorName: typeof notification.authorName === 'string' ? notification.authorName : null,
          content: typeof notification.content === 'string' ? notification.content : null,
          receivedAt: iso(notification.receivedAt),
          parentCommentId: typeof notification.parentCommentId === 'string' ? notification.parentCommentId : null,
          eventType: typeof notification.eventType === 'string' ? notification.eventType : null
        }));
      }
      const posts = queue.posts.map(item => {
        const saved = statesByPost.get(item.postId);
        const pendingNotifications = pendingByPost.get(item.postId) ?? [];
        return Object.freeze({
          ...item,
          pageCursor: saved?.cursor ?? item.pageCursor ?? null,
          processedCommentIds: Object.freeze(Array.isArray(saved?.processedCommentIds)
            ? saved.processedCommentIds.filter(id => typeof id === 'string').slice(-500)
            : [...item.processedCommentIds]),
          pendingNotifications: Object.freeze(pendingNotifications.slice(0, 100)),
          pendingNotificationCount: pendingNotifications.length,
          pendingNotificationsTruncated: pendingNotifications.length > 100
        });
      });
      return Object.freeze({
        status: 'available',
        ...queue,
        posts: Object.freeze(posts),
        pendingNotificationRecordsLoaded: pendingRecords.length,
        pendingNotificationsSelected: activePending.length,
        retryStatesLoaded: retryStates.length,
        pagePostIds: queue.pagePostIds
      });
    },
    selectPostWorkUnit(input = {}) {
      return selectNotificationPostWorkUnit(
        input.postIds,
        input.processedPostIds,
        input.limit ?? 1
      );
    },
    selectPostCommentWorkUnit(input = {}) {
      return selectNotificationPostCommentWorkUnit(input);
    },
    readPostWorkUnit(input = {}) {
      return readNotificationPostWorkUnit({
        readClient,
        postId: input.postId,
        cursor: input.cursor ?? null,
        limit: input.limit ?? maxCommentsPerPost
      });
    },
    async commitPostQueueWorkUnit({
      nextScanCursor = null,
      pageCursor = null,
      pagePostIds = []
    } = {}) {
      if (nextScanCursor !== null &&
          (typeof nextScanCursor !== 'string' || !nextScanCursor.trim() ||
            nextScanCursor.length > 160 || /[\u0000-\u001f]/u.test(nextScanCursor))) {
        throw new TypeError('nextScanCursor must be null or a valid post ID');
      }
      if (pageCursor !== null &&
          (typeof pageCursor !== 'string' || pageCursor.length > 512 ||
            /[\u0000-\u001f]/u.test(pageCursor))) {
        throw new TypeError('pageCursor must be null or a valid inbox cursor');
      }
      if (!Array.isArray(pagePostIds) || pagePostIds.length > 100 ||
          pagePostIds.some(id => typeof id !== 'string' || !id.trim() ||
            id.length > 160 || /[\u0000-\u001f]/u.test(id))) {
        throw new TypeError('pagePostIds must be a bounded list of valid post IDs');
      }
      if (nextScanCursor === null) {
        return Object.freeze({ status: 'skipped', committed: false, scanCursor: null });
      }
      if (typeof repository.setNotificationScanCursor !== 'function') {
        return Object.freeze({ status: 'not-supported', committed: false, scanCursor: null });
      }
      const committed = await repository.setNotificationScanCursor(nextScanCursor.trim(), {
        pageCursor,
        pagePostIds: [...new Set(pagePostIds.map(id => id.trim()))]
      });
      if (committed === false) {
        return Object.freeze({
          status: 'failed',
          committed: false,
          reason: 'notification-scan-cursor-not-confirmed',
          scanCursor: null
        });
      }
      return Object.freeze({
        status: 'committed',
        committed: true,
        scanCursor: committed?.postId ?? nextScanCursor.trim()
      });
    },
    readInboxPageWorkUnit(input = {}) {
      return readNotificationInboxPageWorkUnit({
        readClient,
        cursor: input.cursor ?? null,
        limit: input.limit ?? 50
      });
    },
    getInboxPageCursorWorkUnit() {
      if (typeof repository.getNotificationPageCursor !== 'function') {
        throw new TypeError('notification inbox cursor storage is unavailable');
      }
      return repository.getNotificationPageCursor();
    },
    persistInboxItemWorkUnit(input = {}) {
      return persistNotificationInboxItemWorkUnit({
        ...input,
        repository,
        checkedAt: input.checkedAt ?? clock.now()
      });
    },
    commitInboxPageWorkUnit(input = {}) {
      return commitNotificationInboxPageWorkUnit({
        ...input,
        repository
      });
    },
    commitCommentPageWorkUnit(input = {}) {
      return commitNotificationPostCommentPageWorkUnit({
        ...input,
        repository
      });
    },
    processCommentWorkUnit(input = {}) {
      return processNotificationCommentWorkUnit({
        ...input,
        readClient,
        repository,
        agentName,
        limit: input.limit ?? maxCommentsPerPost,
        firstPassOnly
      });
    },
    async selectReplyAcknowledgementWorkUnit({ checkedAt = clock.now() } = {}) {
      const at = iso(checkedAt);
      if (!at) throw new TypeError('notification reply acknowledgement selection requires a valid timestamp');
      const listPending = typeof repository.listPendingNotificationsWithJobs === 'function'
        ? repository.listPendingNotificationsWithJobs.bind(repository)
        : typeof repository.listPendingNotifications === 'function'
          ? repository.listPendingNotifications.bind(repository) : null;
      if (!listPending || typeof repository.listPublicActionStatesForJobs !== 'function') {
        return Object.freeze({
          status: 'unavailable',
          reason: 'verified-notification-acknowledgement-storage-unavailable'
        });
      }
      const records = await listPending(500);
      if (!Array.isArray(records)) {
        throw new TypeError('notification reply acknowledgement selector returned an invalid list');
      }
      const candidates = records.filter(notification =>
        notification && notification.source === 'moltbook-post-comment' &&
        !notification.acknowledgedAt && !notification.expiredAt && !notification.retiredAt &&
        typeof notification.id === 'string' && notification.id.trim() &&
        notification.id.length <= 200 && !/[\u0000-\u001f]/u.test(notification.id) &&
        typeof notification.replyJobId === 'string' && notification.replyJobId.trim() &&
        notification.replyJobId.length <= 200 && !/[\u0000-\u001f]/u.test(notification.replyJobId) &&
        notification.linkedReplyJob?.state === 'completed' &&
        notification.linkedReplyJob?.kind === 'notification-reply' &&
        notification.linkedReplyJob?.id === notification.replyJobId &&
        notification.linkedReplyJob?.payload?.notificationId === notification.id
      );
      if (!candidates.length) return Object.freeze({ status: 'empty' });
      const jobIds = [...new Set(candidates.map(item => item.replyJobId))];
      const states = await repository.listPublicActionStatesForJobs(jobIds);
      if (!Array.isArray(states)) {
        throw new TypeError('notification reply acknowledgement outcome lookup returned an invalid list');
      }
      const statesByJobId = new Map(states.map(item => [item?.jobId, item]));
      for (const notification of candidates) {
        const state = statesByJobId.get(notification.replyJobId);
        const intent = state?.intent;
        const outcome = state?.outcome;
        if (!state || state.jobId !== notification.replyJobId || !intent ||
            typeof intent.id !== 'string' || !intent.id.trim() || intent.id.length > 200 ||
            /[\u0000-\u001f]/u.test(intent.id) ||
            intent.kind !== 'notification-reply' ||
            intent.payload?.notificationId !== notification.id ||
            !isConfirmedVisibleNotificationReply(notification, notification.linkedReplyJob, outcome, at)) continue;
        return Object.freeze({
          status: 'available',
          notificationId: notification.id,
          replyJobId: notification.replyJobId,
          renderedReadbackEvidence: outcome.publicReadbackEvidence
        });
      }
      return Object.freeze({ status: 'empty' });
    },
    async selectReplyWorkUnit({ checkedAt = clock.now() } = {}) {
      const at = iso(checkedAt);
      if (!at) throw new TypeError('notification reply selection requires a valid timestamp');
      const listPending = typeof repository.listPendingNotificationsWithJobs === 'function'
        ? repository.listPendingNotificationsWithJobs.bind(repository)
        : typeof repository.listPendingNotifications === 'function'
          ? repository.listPendingNotifications.bind(repository) : null;
      if (!listPending) {
        return Object.freeze({ status: 'unavailable', reason: 'pending-notification-list-unavailable' });
      }
      const records = await listPending(500);
      if (!Array.isArray(records)) throw new TypeError('pending notification reply selection returned an invalid list');
      // Workflow selection must durably retire expired inbox records itself.
      // Filtering them out without this transition leaves their queued reply
      // jobs pending forever. Existing public submissions awaiting verification
      // are preserved by READBACK_ONLY_NOTIFICATION_JOB_REASONS and remain GET-only.
      let expiredNotificationCount = 0;
      let expiryAttempts = 0;
      let expiryBatchLimitReached = false;
      const expiryWarnings = [];
      for (const notification of records) {
        if (!notification || notification.acknowledgedAt || notification.retiredAt ||
            notification.expiredAt || !isNotificationReplyExpired(notification.receivedAt, at)) continue;
        if (expiryAttempts >= MAX_NOTIFICATION_EXPIRIES_PER_STEP) {
          expiryBatchLimitReached = true;
          continue;
        }
        expiryAttempts += 1;
        try {
          const expiry = await expireNotificationReplyWork(repository, notification, at);
          if (expiry.expired) expiredNotificationCount += 1;
          else if (expiry.reason) expiryWarnings.push('notification-expiry-not-confirmed');
        } catch {
          expiryWarnings.push('notification-expiry-write-failed');
        }
      }
      if (expiryBatchLimitReached) expiryWarnings.push('notification-expiry-batch-limit-reached');
      const activeRecords = records.filter(notification =>
        !notification?.acknowledgedAt && !notification?.retiredAt &&
        !notification?.expiredAt && !isNotificationReplyExpired(notification?.receivedAt, at)
      );
      const recoverable = await pendingNotificationsNeedingRecovery(activeRecords, repository, at);
      const candidates = [];
      for (const item of recoverable) {
        if (item?.source !== 'moltbook-post-comment' ||
            typeof item.id !== 'string' || !item.id.trim() || item.id.length > 200 ||
            /[\u0000-\u001f]/u.test(item.id) ||
            typeof item.postId !== 'string' || !item.postId.trim() || item.postId.length > 160 ||
            /[\u0000-\u001f]/u.test(item.postId) ||
            typeof item.commentId !== 'string' || !item.commentId.trim() || item.commentId.length > 160 ||
            /[\u0000-\u001f]/u.test(item.commentId) ||
            typeof item.authorName !== 'string' || !item.authorName.trim() ||
            item.authorName.trim() === agentName.trim() || item.authorName.length > 160 ||
            /[\u0000-\u001f]/u.test(item.authorName) ||
            typeof item.content !== 'string' || !item.content.trim() || item.content.length > 16_000 ||
            !iso(item.receivedAt) || isNotificationReplyExpired(item.receivedAt, at) ||
            item.acknowledgedAt || item.expiredAt || item.retiredAt) continue;

        let linkedJob = item.linkedReplyJob ?? null;
        if (!Object.hasOwn(item, 'linkedReplyJob') && item.replyJobId &&
            typeof repository.getJob === 'function') {
          linkedJob = await repository.getJob(item.replyJobId);
        }
        if (linkedJob) {
          const retry = inspectRejectedDraftRetry(linkedJob, at, item.receivedAt, firstPassOnly, item.id);
          if (retry && !retry.allowed) continue;
        }
        candidates.push(item);
      }
      candidates.sort((a, b) =>
        Date.parse(a.receivedAt) - Date.parse(b.receivedAt) ||
        a.id.localeCompare(b.id)
      );
      const selected = candidates[0] ?? null;
      return Object.freeze({
        status: selected ? 'available' : 'empty',
        notificationId: selected?.id ?? null,
        selectedCount: candidates.length,
        expiredNotificationCount,
        expiryWarnings: [...new Set(expiryWarnings)].slice(0, 5)
      });
    },
    async draftReplyWorkUnit({ notificationId, checkedAt = clock.now() } = {}) {
      const safeNotificationId = typeof notificationId === 'string' ? notificationId.trim() : '';
      const at = iso(checkedAt);
      if (!safeNotificationId || safeNotificationId.length > 200 ||
          /[\u0000-\u001f]/u.test(safeNotificationId) || !at) {
        throw new TypeError('notification reply draft work requires a valid notification ID and timestamp');
      }
      if (typeof repository.getNotification !== 'function') {
        return Object.freeze({ status: 'unavailable', reason: 'notification-record-read-unavailable' });
      }
      const notification = await repository.getNotification(safeNotificationId);
      if (!notification) return Object.freeze({ status: 'not-found', notificationId: safeNotificationId });
      // Only comments already captured from public Moltbook post threads can
      // enter this route. Inbox reactions, follows, private messages and any
      // future unclassified event types cannot become reply drafts here.
      if (notification.source !== 'moltbook-post-comment') {
        return Object.freeze({
          status: 'not-supported',
          reason: 'notification-source-is-not-a-public-post-comment',
          notificationId: safeNotificationId
        });
      }
      if (notification.acknowledgedAt || notification.retiredAt) {
        return Object.freeze({ status: 'already-handled', notificationId: safeNotificationId });
      }
      if (notification.expiredAt || isNotificationReplyExpired(notification.receivedAt, at)) {
        const expiry = await expireNotificationReplyWork(repository, notification, at);
        return Object.freeze({
          status: expiry.expired ? 'expired' : 'held',
          reason: expiry.expired ? 'notification-reply-expired' : 'notification-expiry-not-confirmed',
          notificationId: safeNotificationId
        });
      }
      const currentPostId = typeof notification.postId === 'string' ? notification.postId.trim() : '';
      const id = typeof notification.commentId === 'string' ? notification.commentId.trim() : '';
      const author = typeof notification.authorName === 'string' ? notification.authorName.trim() : '';
      const content = typeof notification.content === 'string' ? notification.content.trim() : '';
      const receivedAt = iso(notification.receivedAt);
      if (!currentPostId || currentPostId.length > 160 || /[\u0000-\u001f]/u.test(currentPostId) ||
          !id || id.length > 160 || /[\u0000-\u001f]/u.test(id) ||
          !author || author.length > 160 || /[\u0000-\u001f]/u.test(author) ||
          author === agentName || !content || content.length > 16_000 || !receivedAt) {
        return Object.freeze({
          status: 'invalid',
          reason: author === agentName ? 'own-comment-cannot-be-replied-to' : 'public-comment-record-is-incomplete',
          notificationId: safeNotificationId
        });
      }

      const summary = {
        draftAttempts: 0,
        draftFailures: 0,
        draftFailureReasons: {},
        draftFailureDetails: [],
        draftAccepted: 0,
        draftLimitReached: false,
        notificationReplyDraftBudget: Math.min(3, maxDraftsPerSync),
        draftingPausedByBacklog: false,
        draftingPausedByCooldown: false,
        alreadyHandled: 0,
        replyJobsCreated: 0,
        replyJobIds: [],
        pendingWork: [],
        warnings: [],
        expiredNotifications: 0,
        expiredReplyJobs: 0
      };
      let writingContext = null;
      const getNotificationWritingContext = async () => {
        if (writingContext) return writingContext;
        writingContext = {
          recentHistory: [],
          recentStyleGuard: { window: 10, avoidTerms: [], avoidFrames: [], avoidOpenings: [] }
        };
        if (typeof repository.listResearchRecords !== 'function') return writingContext;
        try {
          const history = await repository.listResearchRecords({ kind: 'creative-use', limit: 40 });
          const context = buildInspirationContext({
            now: at,
            history: Array.isArray(history) ? history : [],
            research: [],
            ideaCards: [],
            maxInspiration: 0,
            maxResearch: 0,
            maxVocabulary: 0,
            maxIdeaPromptPool: 0
          });
          writingContext = {
            recentHistory: [...context.recentHistory].reverse().slice(0, 10),
            recentStyleGuard: context.recentStyleGuard
          };
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.warnings.push('Recent writing-style history was unavailable for this notification reply.');
        }
        return writingContext;
      };

      const result = await draftNotificationReplyWorkUnit({
        repository,
        draftReply,
        clock,
        notification,
        currentPostId,
        id,
        notificationId: safeNotificationId,
        author,
        content,
        receivedAt,
        checkedAt: at,
        pendingRecord: notification,
        expiredReplyJobIds: new Set(),
        summary,
        getNotificationWritingContext,
        firstPassOnly
      });
      const jobId = summary.replyJobIds.at(-1) ?? notification.replyJobId ?? null;
      const status = summary.replyJobsCreated > 0 ? 'queued'
        : summary.draftFailures > 0 || summary.draftAttempts > 0 ? 'held'
          : summary.alreadyHandled > 0 ? 'already-handled'
            : result?.status === 'handled' ? 'held'
              : result?.status ?? 'no-action';
      return Object.freeze({
        status,
        notificationId: safeNotificationId,
        jobId,
        draftAttempts: summary.draftAttempts,
        draftAccepted: summary.draftAccepted,
        draftFailureReasons: Object.freeze({ ...summary.draftFailureReasons }),
        warnings: Object.freeze(summary.warnings.slice(0, 5)),
        reason: summary.pendingWork[0] ?? null
      });
    },
    async acknowledgeReplyWorkUnit({
      notificationId,
      replyJobId,
      acknowledgedAt = clock.now()
    } = {}) {
      const safeNotificationId = typeof notificationId === 'string' ? notificationId.trim() : '';
      const safeReplyJobId = typeof replyJobId === 'string' ? replyJobId.trim() : '';
      const at = iso(acknowledgedAt);
      if (!safeNotificationId || safeNotificationId.length > 200 ||
          /[\u0000-\u001f]/u.test(safeNotificationId) ||
          !safeReplyJobId || safeReplyJobId.length > 200 ||
          /[\u0000-\u001f]/u.test(safeReplyJobId) || !at) {
        throw new TypeError('notification reply acknowledgement requires valid IDs and timestamp');
      }
      if (typeof repository.getNotification !== 'function' ||
          typeof repository.getJob !== 'function' ||
          typeof repository.listPublicActionStatesForJobs !== 'function' ||
          typeof repository.acknowledgeNotification !== 'function') {
        return Object.freeze({ status: 'unavailable', reason: 'verified-notification-acknowledgement-storage-unavailable' });
      }

      const notification = await repository.getNotification(safeNotificationId);
      if (!notification) return Object.freeze({ status: 'not-found', notificationId: safeNotificationId });
      if (notification.source !== 'moltbook-post-comment') {
        return Object.freeze({ status: 'not-supported', reason: 'notification-is-not-a-public-post-comment' });
      }
      if (notification.retiredAt || notification.expiredAt) {
        return Object.freeze({ status: 'terminal', reason: 'terminal-notification-cannot-be-acknowledged-by-reply' });
      }
      if (notification.replyJobId && notification.replyJobId !== safeReplyJobId) {
        return Object.freeze({ status: 'conflict', reason: 'notification-is-linked-to-another-reply-job' });
      }
      if (notification.acknowledgedAt) {
        if (notification.replyJobId === safeReplyJobId) {
          return Object.freeze({
            status: 'already-acknowledged',
            notificationId: safeNotificationId,
            replyJobId: safeReplyJobId,
            acknowledgedAt: notification.acknowledgedAt
          });
        }
        return Object.freeze({ status: 'conflict', reason: 'notification-already-acknowledged-by-another-reply' });
      }

      const job = await repository.getJob(safeReplyJobId);
      if (!job || job.kind !== 'notification-reply' ||
          job.payload?.notificationId !== safeNotificationId ||
          job.state !== 'completed') {
        return Object.freeze({ status: 'held', reason: 'reply-job-is-not-confirmed-complete' });
      }
      const publicActionState = await readNotificationReplyPublicActionState(repository, safeReplyJobId);
      const outcome = publicActionState?.outcome;
      if (!publicActionState || publicActionState.intent?.kind !== 'notification-reply' ||
          publicActionState.intent?.payload?.notificationId !== safeNotificationId ||
          !isConfirmedVisibleNotificationReply(notification, job, outcome, at)) {
        return Object.freeze({ status: 'held', reason: 'exact-public-visible-readback-not-confirmed' });
      }

      const saved = await repository.acknowledgeNotification(
        safeNotificationId, safeReplyJobId, at
      );
      if (!saved?.acknowledgedAt || saved.replyJobId !== safeReplyJobId) {
        throw new Error('notification-reply-acknowledgement-not-confirmed');
      }
      return Object.freeze({
        status: 'acknowledged',
        notificationId: safeNotificationId,
        replyJobId: safeReplyJobId,
        acknowledgedAt: saved.acknowledgedAt
      });
    },
    persistCommentWorkUnit(input = {}) {
      return persistNotificationCommentWorkUnit({
        ...input,
        repository,
        agentName
      });
    },
    async sync({ now = clock.now() } = {}) {
      const checkedAt = iso(now);
      if (!checkedAt) throw new TypeError('valid notification check time is required');
      let homeActivityRows = [];
      let homeReadStatus = typeof readClient.getHome === 'function' ? 'deferred' : 'not-supported';
      let homeReadError = null;
      let homeActivityPostsExpired = 0;
      const notifications = [];
      const noReplyNotifications = [];
      const unclassifiedTypedNotifications = [];
      let pageCursor = null;
      if (typeof repository.getNotificationPageCursor === 'function') {
        try { pageCursor = await repository.getNotificationPageCursor(); }
        catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          /* A missing cursor safely restarts at the first page. */
        }
      }
      const pageCursorAtStart = pageCursor;
      let nextPageCursor = null;
      let notificationPagesRead = 0;
      let notificationPagesRemaining = false;
      let paginationCursorUnavailable = false;
      let notificationInboxReadFailed = false;
      let notificationInboxReadDeferredForBudget = false;
      let notificationInboxReadError = null;
      let notificationInboxRecoveryRetries = 0;
      let notificationInboxItemCount = 0;
      // Moltbook's current heartbeat contract says /home is the first
      // check-in call. It gives the account-level activity summary before
      // Rusty spends any of the remaining protected notification reads.
      const homeRequestBudget = typeof homeClient.getBudgetSnapshot === 'function'
        ? homeClient.getBudgetSnapshot() : null;
      if (typeof homeClient.getHome === 'function' &&
          (!Number.isFinite(homeRequestBudget?.remaining) || homeRequestBudget.remaining > 0)) {
        try {
          homeActivityRows = publicHomeActivity(await homeClient.getHome());
          homeReadStatus = 'available';
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          homeReadStatus = 'failed';
          homeReadError = {
            code: error?.code ?? error?.name ?? 'unknown',
            status: Number.isInteger(error?.status) ? error.status : null,
            failureCategory: typeof error?.failureCategory === 'string' ? error.failureCategory : null,
            endpoint: typeof error?.endpoint === 'string' ? error.endpoint : null,
            platformError: typeof error?.platformError === 'string' ? error.platformError.slice(0, 160) : null,
            platformHint: typeof error?.platformHint === 'string' ? error.platformHint.slice(0, 200) : null,
            responseBodyKind: typeof error?.responseBodyKind === 'string' ? error.responseBodyKind : null
          };
        }
      } else if (typeof homeClient.getHome === 'function') {
        homeReadStatus = 'deferred';
      }
      const inboxRequestBudget = typeof readClient.getBudgetSnapshot === 'function'
        ? readClient.getBudgetSnapshot() : null;
      if (Number.isFinite(inboxRequestBudget?.remaining) && inboxRequestBudget.remaining < 1) {
        // The protected lane is already spent in this heartbeat. Leave the
        // durable inbox cursor untouched and continue with saved D1 work only.
        notificationInboxReadDeferredForBudget = true;
      } else {
        try {
          // Read one bounded API page per wake. A second read is safe because
          // this is an idempotent GET with the exact same saved cursor. Never
          // advance that cursor unless the page is fully processed.
          let pageResponse;
          try {
            pageResponse = await readClient.getNotifications({ limit: 50, cursor: pageCursor });
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            if (!['CONNECTION_FAILED', 'TIMEOUT'].includes(error?.code)) throw error;
            notificationInboxRecoveryRetries = 1;
            await new Promise(resolve => setTimeout(resolve, 250));
            pageResponse = await readClient.getNotifications({ limit: 50, cursor: pageCursor });
          }
          const page = notificationPage(pageResponse);
          if (!Array.isArray(page.items)) {
            notificationInboxReadFailed = true;
            notificationInboxReadError = { code: 'INVALID_RESPONSE', message: 'Moltbook notifications response had no valid list.' };
          } else {
            notificationInboxItemCount = page.items.length;
            const classifiedPage = classifyNotificationInboxPage(page.items);
            notifications.push(...classifiedPage.notifications);
            noReplyNotifications.push(...classifiedPage.noReplyNotifications);
            unclassifiedTypedNotifications.push(...classifiedPage.unclassifiedTypedNotifications);
            notificationPagesRead = 1;
            notificationPagesRemaining = page.hasMore;
            nextPageCursor = page.nextCursor;
            if (page.hasMore && (!nextPageCursor || nextPageCursor === pageCursorAtStart)) {
              paginationCursorUnavailable = true;
            }
          }
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED') {
            // The local lane refused this GET before fetch. This is safe work
            // deferral, not evidence that Moltbook or Cloudflare is unavailable.
            notificationInboxReadDeferredForBudget = true;
          } else {
            // Do not abandon durable notification work when the live inbox endpoint
            // is unavailable. The saved records below remain safe to process; the
            // inbox cursor is retained so this page is retried on the next wake.
            notificationInboxReadFailed = true;
            notificationInboxReadError = {
            code: error?.code ?? error?.name ?? 'unknown',
            retryAttempts: Number.isSafeInteger(error?.retryAttempts) && error.retryAttempts >= 0
              ? error.retryAttempts : null,
            fallbackHostTried: error?.fallbackHostTried === true,
            transportErrorName: typeof error?.transportErrorName === 'string' ? error.transportErrorName : null,
            transportErrorCode: typeof error?.transportErrorCode === 'string' ? error.transportErrorCode : null,
            transportErrorFingerprint: typeof error?.transportErrorFingerprint === 'string' ? error.transportErrorFingerprint : null,
            message: typeof error?.message === 'string' && error.message ? error.message.slice(0, 180) : null,
            status: Number.isInteger(error?.status) ? error.status : null,
            failureCategory: typeof error?.failureCategory === 'string' ? error.failureCategory : null,
            endpoint: typeof error?.endpoint === 'string' ? error.endpoint : null,
            platformError: typeof error?.platformError === 'string' ? error.platformError : null,
            platformHint: typeof error?.platformHint === 'string' ? error.platformHint : null,
              responseBodyKind: typeof error?.responseBodyKind === 'string' ? error.responseBodyKind : null
            };
          }
        }
      }

      // /home has already been checked first; keep its account-level activity
      // independent of whether the detailed notifications page is available.
      // Home activity older than the 72-hour reply window is terminally
      // expired work. It must not keep a per-post retry marker pinning a newer
      // notification API page indefinitely.
      const expiredHomeActivityPostIds = new Set(homeActivityRows
        .filter(row => isNotificationReplyExpired(row.latestAt, checkedAt))
        .map(row => row.postId));
      homeActivityPostsExpired = expiredHomeActivityPostIds.size;
      homeActivityRows = homeActivityRows.filter(row =>
        !expiredHomeActivityPostIds.has(row.postId)
      );

      // Saved pending notifications remain eligible after the API page advances.
      // Inbox coverage must not be coupled to the AI reply-draft allowance.
      let pendingNotificationRecords = [];
      let pendingNotificationReadFailed = false;
      const pendingNotificationJobsJoined = typeof repository.listPendingNotificationsWithJobs === 'function';
      const listPendingNotifications = pendingNotificationJobsJoined
        ? repository.listPendingNotificationsWithJobs.bind(repository)
        : typeof repository.listPendingNotifications === 'function'
          ? repository.listPendingNotifications.bind(repository) : null;
      if (listPendingNotifications) {
        try {
          pendingNotificationRecords = await listPendingNotifications(500);
          if (!Array.isArray(pendingNotificationRecords)) throw new Error('invalid-pending-notification-list');
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          pendingNotificationReadFailed = true;
        }
      }

      let expiredNotifications = 0;
      let expiredReplyJobs = 0;
      let notificationExpiryAttempts = 0;
      let notificationExpiryBatchLimitReached = false;
      const expiredReplyJobIds = new Set();
      const expiryWarnings = [];
      const expiredPendingNotificationIds = new Set();
      const expiredPendingNotifications = pendingNotificationRecords.filter(pendingNotification =>
        isNotificationReplyExpired(pendingNotification?.receivedAt, checkedAt)
      );
      // Never draft expired records in this wake, even when only a bounded
      // subset can be retired. The remaining records stay eligible for a later
      // natural wake and are not mistaken for completed cleanup.
      for (const pendingNotification of expiredPendingNotifications) {
        if (typeof pendingNotification?.id === 'string') expiredPendingNotificationIds.add(pendingNotification.id);
      }
      const expiryBatch = expiredPendingNotifications.slice(0, MAX_NOTIFICATION_EXPIRIES_PER_STEP);
      if (expiryBatch.length) {
        notificationExpiryAttempts += expiryBatch.length;
        const expiry = await expireNotificationReplyWorkBatch(repository, expiryBatch, checkedAt);
        expiredNotifications += expiry.expiredNotifications;
        expiryWarnings.push(...expiry.warnings);
        for (const replyJobId of expiry.expiredReplyJobIds) {
          if (expiredReplyJobIds.has(replyJobId)) continue;
          expiredReplyJobIds.add(replyJobId);
          expiredReplyJobs += 1;
        }
      }
      if (expiredPendingNotifications.length > expiryBatch.length) {
        notificationExpiryBatchLimitReached = true;
        expiryWarnings.push('Notification expiry is being processed in small batches; remaining old records will be retired on later natural heartbeats.');
      }
      pendingNotificationRecords = pendingNotificationRecords.filter((item) =>
        !expiredPendingNotificationIds.has(item?.id) && !item?.expiredAt
      );
      const pendingNotificationsById = new Map(
        pendingNotificationRecords.map(item => [item.id, item])
      );

      const pendingNotificationScanRecords = await pendingNotificationsNeedingRecovery(
        pendingNotificationRecords, repository, checkedAt, firstPassOnly
      );
      let persistedRetryStates = [];
      let retryPostIds = [];

      // Never turn private-message notifications into public comment work.
      // Only the post/comment notification route is supported by this synchronizer.
      const publicInboxNotifications = notifications.filter((item) => !isPrivateMessageNotification(item));
      const publicNotifications = publicInboxNotifications.filter(item =>
        !noReplyNotificationCategory(item) && !isUnclassifiedTypedNotification(item)
      );
      const privateNotificationsIgnored = notifications.length - publicInboxNotifications.length;
      let notificationRetirementBlocked = unclassifiedTypedNotifications.length > 0;
      const retiredNotificationIds = [];
      const retiredNotificationDetails = [];
      const notificationsRetiredByCategory = {};
      let notificationRetirementFailures = 0;
      for (const { item, category } of noReplyNotifications) {
        const eventId = stableNotificationEventId(item);
        if (!eventId || typeof repository.getNotification !== 'function' ||
            typeof repository.retireNotification !== 'function') {
          notificationRetirementBlocked = true;
          notificationRetirementFailures += 1;
          continue;
        }
        const recordId = deterministicId('moltbook-inbox-notification', eventId);
        try {
          const receivedAt = iso(item?.created_at ?? item?.createdAt ?? item?.received_at ?? item?.receivedAt) ?? checkedAt;
          const postId = item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? null;
          const commentId = item?.comment_id ?? item?.comment?.id ?? item?.target_comment_id ?? item?.target?.comment_id ?? null;
          const actorName = authorName(item) ?? item?.actor?.name ?? item?.agent?.name ?? null;
          const actorId = item?.actor?.id ?? item?.agent?.id ?? item?.author?.id ?? item?.author_id ?? null;
          const content = typeof item?.content === 'string' ? item.content : null;
          let saved = await repository.getNotification(recordId);
          if (!saved) {
            saved = await repository.saveNotification({
              id: recordId,
              receivedAt,
              source: 'moltbook-inbox-event',
              eventId,
              eventType: normalizedNotificationType(item),
              category,
              postId,
              commentId,
              authorName: actorName,
              authorId: actorId,
              content
            });
          }
          const observedType = normalizedNotificationType(item);
          const categoryCompatible = saved?.category === null || saved?.category === undefined ||
            saved.category === 'unclassified' || saved.category === category;
          if (!saved || saved.source !== 'moltbook-inbox-event' ||
              saved.eventType !== observedType || !categoryCompatible) {
            notificationRetirementBlocked = true;
            notificationRetirementFailures += 1;
            continue;
          }
          if (saved.retiredAt) {
            if (saved.state !== 'retired') {
              notificationRetirementBlocked = true;
              notificationRetirementFailures += 1;
            }
            continue;
          }
          if (saved.acknowledgedAt || saved.replyJobId || saved.expiredAt) {
            notificationRetirementBlocked = true;
            notificationRetirementFailures += 1;
            continue;
          }
          const retired = await repository.retireNotification(
            recordId, checkedAt, 'no-reply-needed-' + category, category
          );
          if (!retired?.retiredAt || retired.state !== 'retired' ||
              retired.category !== category) {
            throw new Error('notification-retirement-readback-not-confirmed');
          }
          retiredNotificationIds.push(recordId);
          retiredNotificationDetails.push({
            id: recordId,
            category,
            eventType: normalizedNotificationType(item),
            authorName: saved.authorName ?? actorName,
            authorId: saved.authorId ?? actorId,
            receivedAt: saved.receivedAt ?? receivedAt,
            postId: saved.postId ?? postId,
            commentId: saved.commentId ?? commentId,
            content: saved.content ?? content,
            reason: category === 'reaction'
              ? 'A reaction was read and recorded; no reply was needed.'
              : 'A new follower was read and recorded; no reply was needed.'
          });
          notificationsRetiredByCategory[category] = (notificationsRetiredByCategory[category] ?? 0) + 1;
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          notificationRetirementBlocked = true;
          notificationRetirementFailures += 1;
        }
      }
      if (unclassifiedTypedNotifications.length > 0) {
        notificationRetirementBlocked = true;
      }
      const scanPublicNotifications = publicNotifications.filter(item =>
        !isNotificationReplyExpired(
          iso(item?.created_at ?? item?.createdAt ?? item?.received_at ?? item?.receivedAt),
          checkedAt
        )
      );
      const currentPagePostIds = [...new Set(scanPublicNotifications.map(item =>
        item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? null
      ).filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()))];
      const currentPagePostIdSet = new Set(currentPagePostIds);
      const homeActivityPostIds = homeActivityRows.map((row) => row.postId);
      let postIds = [...new Set([
        ...scanPublicNotifications.map((item) => item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? null),
        ...pendingNotificationScanRecords.map((item) => item?.postId ?? null),
        ...homeActivityPostIds,
        ...persistedRetryStates.map((item) => item?.postId ?? null)
      ].filter((id) => typeof id === 'string' && id.trim()).map((id) => id.trim()))];
      const homePriority = new Set(homeActivityPostIds);
      let orderedPostIds = postIds.slice().sort((a, b) =>
        Number(homePriority.has(b)) - Number(homePriority.has(a))
      );
      const notifiedCommentIdsByPost = new Map();
      const notificationTypesByCommentId = new Map();
      for (const item of scanPublicNotifications) {
        const post = item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? null;
        const comment = item?.comment_id ?? item?.comment?.id ?? item?.target_comment_id ?? item?.target?.comment_id ?? null;
        if (typeof post !== 'string' || !post.trim() || typeof comment !== 'string' || !comment.trim()) continue;
        const postIdValue = post.trim();
        const commentIdValue = comment.trim();
        if (!notifiedCommentIdsByPost.has(postIdValue)) notifiedCommentIdsByPost.set(postIdValue, new Set());
        notifiedCommentIdsByPost.get(postIdValue).add(commentIdValue);
        const eventType = normalizedNotificationType(item);
        if (eventType) notificationTypesByCommentId.set(commentIdValue, eventType);
      }

      const pendingNotificationsByPost = new Map();
      for (const item of pendingNotificationScanRecords) {
        const post = typeof item?.postId === 'string' ? item.postId.trim() : '';
        const comment = typeof item?.commentId === 'string' ? item.commentId.trim() : '';
        if (!post || !comment || item.acknowledgedAt) continue;
        if (!notifiedCommentIdsByPost.has(post)) notifiedCommentIdsByPost.set(post, new Set());
        notifiedCommentIdsByPost.get(post).add(comment);
        if (!pendingNotificationsByPost.has(post)) pendingNotificationsByPost.set(post, []);
        pendingNotificationsByPost.get(post).push(item);
      }

      const summary = {
        // /home is Moltbook's documented check-in surface. A successful
        // /home read keeps public activity available; saved notification
        // replies are runnable only when the previously saved D1 backlog was
        // read successfully, and the detailed-page cursor remains unchanged.
        available: !notificationInboxReadFailed || homeReadStatus === 'available',
        checkedAt,
        unreadNotificationCount: publicInboxNotifications.length,
        noReplyNotificationsSeen: noReplyNotifications.length,
        noReplyNotificationsRetired: retiredNotificationIds.length,
        retiredNotificationIds,
        retiredNotificationDetails,
        notificationsRetiredByCategory,
        notificationRetirementFailures,
        unclassifiedNotificationsHeld: unclassifiedTypedNotifications.length,
        unclassifiedNotificationTypes: [...new Set(unclassifiedTypedNotifications
          .map(item => normalizedNotificationType(item)).filter(value => typeof value === 'string' && value))].slice(0, 10),
        unclassifiedNotificationTypesOmitted: Math.max(0, new Set(unclassifiedTypedNotifications
          .map(item => normalizedNotificationType(item)).filter(value => typeof value === 'string' && value)).size - 10),
        homeActivityPostsExpired,
        staleCommentPageStatesCleared: 0,
        notificationPagesRead,
        notificationPagesRemaining,
        notificationPageCursorAtStartPresent: typeof pageCursorAtStart === 'string' && pageCursorAtStart.length > 0,
        notificationPageCursorPersisted: null,
        notificationPageCursorAdvanced: false,
        notificationPageCursorHasMore: notificationPagesRemaining,
        notificationInboxReadFailed,
        notificationInboxReadDeferredForBudget,
        durableBacklogAvailable: pendingNotificationRecords.length > 0 && pendingNotificationReadFailed !== true,
        homeActivityReadStatus: homeReadStatus,
        homeActivityReadErrorCode: homeReadError?.code ?? null,
        homeActivityReadErrorStatus: homeReadError?.status ?? null,
        homeActivityReadFailureCategory: homeReadError?.failureCategory ?? null,
        homeActivityReadErrorEndpoint: homeReadError?.endpoint ?? null,
        homeActivityReadPlatformError: homeReadError?.platformError ?? null,
        homeActivityReadPlatformHint: homeReadError?.platformHint ?? null,
        homeActivityPlatformError: homeReadError?.platformError ?? null,
        homeActivityPlatformHint: homeReadError?.platformHint ?? null,
        homeActivityResponseBodyKind: homeReadError?.responseBodyKind ?? null,
        homeActivityPostsAvailable: homeActivityRows.length,
        notificationInboxRecoveryRetries,
        notificationInboxReadErrorCode: notificationInboxReadError?.code ?? null,
        notificationInboxRetryAttempts: notificationInboxReadError?.retryAttempts ?? null,
        notificationInboxFallbackHostTried: notificationInboxReadError?.fallbackHostTried === true,
        notificationInboxTransportErrorName: notificationInboxReadError?.transportErrorName ?? null,
        notificationInboxTransportErrorCode: notificationInboxReadError?.transportErrorCode ?? null,
        notificationInboxTransportErrorFingerprint: notificationInboxReadError?.transportErrorFingerprint ?? null,
        reason: notificationInboxReadFailed
          ? (notificationInboxReadError?.message === 'Moltbook notifications response had no valid list.'
            ? 'moltbook-notifications-response-had-no-valid-list'
            : notificationInboxReadError?.code ?? 'notification-inbox-unavailable')
          : null,
        retryAttempts: notificationInboxReadError?.retryAttempts ?? null,
        fallbackHostTried: notificationInboxReadError?.fallbackHostTried === true,
        errorCode: notificationInboxReadError?.code ?? null,
        errorStatus: notificationInboxReadError?.status ?? null,
        failureCategory: notificationInboxReadError?.failureCategory ?? null,
        errorEndpoint: notificationInboxReadError?.endpoint ?? null,
        transportErrorName: notificationInboxReadError?.transportErrorName ?? null,
        transportErrorCode: notificationInboxReadError?.transportErrorCode ?? null,
        transportErrorFingerprint: notificationInboxReadError?.transportErrorFingerprint ?? null,
        platformError: notificationInboxReadError?.platformError ?? null,
        platformHint: notificationInboxReadError?.platformHint ?? null,
        responseBodyKind: notificationInboxReadError?.responseBodyKind ?? null,
        homeActivityCommentsReported: homeActivityRows.reduce((total, row) => total + row.newNotificationCount, 0),
        commentsRecoveredFromHomeActivity: 0,
        draftAttempts: 0,
        draftFailures: 0,
        draftAccepted: 0,
        draftFailureReasons: {},
        draftFailureDetails: [],
        notificationRequestBudget: null,
        expiredNotifications,
        expiredReplyJobs,
        deletedCommentNotificationsSkipped: 0,
        draftLimitReached: false,
        postsRemainingInPage: false,
        postScanBlocked: false,
        postScanIncomplete: false,
        postScanDeferredForBudget: false,
        paginationCursorUnavailable,
        pendingNotificationRecordsLoaded: pendingNotificationRecords.length,
        pendingNotificationReadFailed,
        privateNotificationsIgnored,
        homeReadStatus,
        homeActivityPostsSeen: homeActivityRows.length,
        homeActivityPostIds,
        homeActivityUnmatchedPostIds: homeActivityPostIds.filter((id) => !postIds.includes(id)),
        postsChecked: 0,
        commentsChecked: 0,
        commentPagesRead: 0,
        commentPagesRemaining: false,
        publicCommentFallbacks: 0,
        notificationsSeen: 0,
        notificationDetails: [],
        notificationCategoryCounts: {},
        replyJobsCreated: 0,
        replyJobsResumed: 0,
        alreadyHandled: 0,
        notificationIds: [],
        replyJobIds: [],
        pendingWork: notificationInboxReadFailed
          ? [pendingNotificationRecords.length > 0 && pendingNotificationReadFailed !== true
            ? 'The inbox page could not be refreshed; only the previously saved, verified notification replies remain runnable, and the inbox cursor is retained.'
            : 'The inbox page could not be refreshed; saved notification replies remain queued until a safe inbox read or verified backlog is available, and the inbox cursor is retained.'] : [],
        ...(unclassifiedTypedNotifications.length ? {
          unclassifiedNotificationsHeld: unclassifiedTypedNotifications.length
        } : {}),

        warnings: notificationInboxReadFailed
          ? [...expiryWarnings, 'The live notification inbox read failed (' + [
              notificationInboxReadError?.code ?? null,
              notificationInboxReadError?.endpoint ? 'endpoint=' + notificationInboxReadError.endpoint : null,
              Number.isInteger(notificationInboxReadError?.status) ? 'http=' + notificationInboxReadError.status : null,
              notificationInboxReadError?.failureCategory ? 'category=' + notificationInboxReadError.failureCategory : null,
              notificationInboxReadError?.transportErrorName ? 'transport=' + notificationInboxReadError.transportErrorName : null,
              notificationInboxReadError?.transportErrorCode ? 'transportCode=' + notificationInboxReadError.transportErrorCode : null,
              notificationInboxReadError?.transportErrorFingerprint ? 'transportFingerprint=' + notificationInboxReadError.transportErrorFingerprint : null,
              Number.isInteger(notificationInboxReadError?.retryAttempts) ? 'retries=' + notificationInboxReadError.retryAttempts : null,
              'fallbackHostTried=' + (notificationInboxReadError?.fallbackHostTried === true)
            ].filter(Boolean).join('; ') + '); the saved backlog will be processed without advancing the page cursor.']
          : expiryWarnings,
        pendingNotificationReplyJobs: 0,
        maxPendingNotificationReplyJobs: maxPendingReplyJobs,
        outstandingNotificationReplyJobs: 0,
        heldNotificationReplyJobs: 0,
        maxOutstandingNotificationReplyJobs: maxOutstandingReplyJobs,
        notificationReplyDraftBudget: 0,
        notificationReplyQueueChecked: false,
        draftingPausedByBacklog: false,
        draftingPausedByCooldown: false,
        notificationDraftPacingAvailable: false,
        notificationDraftPacingSaved: false,
        notificationDraftCooldownActive: false,
        notificationDraftCooldownUntil: null
      };

      let notificationWritingContext = null;
      const getNotificationWritingContext = async () => {
        if (notificationWritingContext) return notificationWritingContext;
        notificationWritingContext = { recentHistory: [], recentStyleGuard: { window: 10, avoidTerms: [], avoidFrames: [], avoidOpenings: [] } };
        if (typeof repository.listResearchRecords !== 'function') return notificationWritingContext;
        try {
          const history = await repository.listResearchRecords({ kind: 'creative-use', limit: 40 });
          const context = buildInspirationContext({
            now: checkedAt,
            history: Array.isArray(history) ? history : [],
            research: [],
            ideaCards: [],
            maxInspiration: 0,
            maxResearch: 0,
            maxVocabulary: 0,
            maxIdeaPromptPool: 0
          });
          notificationWritingContext = {
            recentHistory: [...context.recentHistory].reverse().slice(0, 10),
            recentStyleGuard: context.recentStyleGuard
          };
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.warnings.push('Recent writing-style history was unavailable for notification replies; the saved notification backlog remains processable.');
        }
        return notificationWritingContext;
      };

      // Load durable retry markers only after the summary exists, so a D1
      // read failure can be reported safely without advancing either cursor.
      if (typeof repository.listPendingNotificationCommentPageStates === 'function') {
        try {
          persistedRetryStates = await repository.listPendingNotificationCommentPageStates(100);
          if (!Array.isArray(persistedRetryStates)) throw new Error('invalid-comment-page-retry-list');
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.warnings.push('The durable comment-read retry queue could not be read; the notification page cursor was retained.');
          summary.pendingWork.push('Comment-read retry queue is unavailable; retry this inbox scan on the next wake.');
          summary.postScanBlocked = true;
          summary.postScanIncomplete = true;
          return summary;
        }
        // Keep only retry/continuation markers backed by a current notification
        // or home-activity row. Old markers with no activity inside the 72-hour
        // reply window are safely retired so they cannot pin the current page.
        const currentNotificationPostIds = new Set([
          ...scanPublicNotifications.map(item => item?.post_id ?? item?.post?.id ?? item?.target_post_id ?? item?.target?.post_id ?? null),
          ...pendingNotificationScanRecords.map(item => item?.postId ?? null)
        ].filter(id => typeof id === 'string' && id.trim()).map(id => id.trim()));
        const retainedRetryStates = [];
        for (const state of persistedRetryStates) {
          const id = typeof state?.postId === 'string' ? state.postId.trim() : '';
          // Only retire a retry when the live home endpoint explicitly proves
          // its latest activity is outside the reply window. A missing home row
          // alone is not enough: a durable continuation may still be needed.
          if (!id || !expiredHomeActivityPostIds.has(id) ||
              currentNotificationPostIds.has(id) ||
              typeof repository.setNotificationCommentPageState !== 'function') {
            retainedRetryStates.push(state);
            continue;
          }
          try {
            const cleared = await repository.setNotificationCommentPageState(id, null);
            if (cleared === false) throw new Error('stale-comment-page-state-clear-not-confirmed');
            summary.staleCommentPageStatesCleared += 1;
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            retainedRetryStates.push(state);
            summary.warnings.push('An expired comment-page retry marker could not be cleared; the saved page cursor remains held safely.');
          }
        }
        persistedRetryStates = retainedRetryStates;
        retryPostIds = [...new Set([
          // /home activity remains first priority, but is independent of the
          // notifications page cursor even when the same post is in both feeds.
          ...homeActivityPostIds,
          ...persistedRetryStates
            .map(item => typeof item?.postId === 'string' ? item.postId.trim() : '')
            .filter(Boolean),
          // Saved notification replies are durable work; revisit their posts
          // even after the forward page cursor has moved beyond them.
          ...pendingNotificationScanRecords
            .map(item => typeof item?.postId === 'string' ? item.postId.trim() : '')
            .filter(Boolean)
        ])];
        postIds = [...new Set([...postIds, ...retryPostIds])];
        orderedPostIds = postIds.slice().sort((a, b) =>
          Number(homePriority.has(b)) - Number(homePriority.has(a))
        );
        summary.homeActivityUnmatchedPostIds = homeActivityPostIds.filter(id => !postIds.includes(id));
      }
      if (summary.expiredNotifications > 0) {
        summary.pendingWork.push(`${summary.expiredNotifications} mentions older than 72 hours were expired without a reply.`);
      }

      if (firstPassOnly) {
        // Use the pending-notification join already loaded for this wake. Do not
        // perform a second historical open-job scan just to size the reply queue.
        const replyQueue = inspectNotificationReplyQueue(pendingNotificationRecords, {
          readFailed: pendingNotificationReadFailed,
          joined: pendingNotificationJobsJoined,
          limit: 500
        });
        summary.notificationReplyQueueChecked = replyQueue.available;
        summary.pendingNotificationReplyJobs = replyQueue.pending;
        summary.outstandingNotificationReplyJobs = replyQueue.outstanding;
        summary.heldNotificationReplyJobs = replyQueue.held;
        summary.notificationReplyDraftBudget = 0;

        const pendingLimit = Number.isSafeInteger(maxPendingReplyJobs)
          ? Math.max(0, maxPendingReplyJobs) : 0;
        const outstandingLimit = Number.isSafeInteger(maxOutstandingReplyJobs)
          ? Math.max(0, maxOutstandingReplyJobs) : 0;
        const pendingRoom = replyQueue.available
          ? Math.max(0, pendingLimit - replyQueue.pending) : 0;
        const outstandingRoom = replyQueue.available
          ? Math.max(0, outstandingLimit - replyQueue.outstanding) : 0;

        if (!replyQueue.available) {
          summary.draftingPausedByBacklog = true;
          summary.warnings.push('The notification reply queue could not be checked; new reply drafts were skipped for this wake.');
        } else if (pendingRoom <= 0 || outstandingRoom <= 0) {
          summary.draftingPausedByBacklog = true;
          summary.warnings.push('An existing notification reply is already queued or in progress; no additional reply draft was created this wake.');
        } else {
          summary.draftingPausedByBacklog = false;
          try {
            const sharedBudget = await getSharedCommentReplyBudget(repository, checkedAt);
            const notificationBudget = await repository.getBudgetSnapshot('notificationReplies', checkedAt);
            const notificationRemaining = Number(notificationBudget?.remaining);
            if (sharedBudget.ok && Number.isSafeInteger(notificationRemaining) &&
                notificationRemaining >= 0 && notificationBudget.status !== 'unknown' &&
                notificationBudget.status !== 'temporarily-held') {
              summary.notificationReplyDraftBudget = Math.max(0, Math.min(
                1, maxDraftsPerSync, sharedBudget.remaining, notificationRemaining,
                pendingRoom, outstandingRoom
              ));
            } else {
              summary.warnings.push('A current public-action reservation could not be confirmed; notification replies were skipped for this wake.');
            }
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push('The current public-action reservation could not be checked; notification replies were skipped for this wake.');
          }
        }
      } else {
        // Compatibility mode for non-production harnesses. The live Worker
        // always sets firstPassOnly=true and never performs this queue scan.
        try {
          if (typeof repository.listOutstandingJobs !== 'function') throw new Error('outstanding-job-list-unavailable');
          const outstandingJobs = await repository.listOutstandingJobs(500);
          const allNotificationJobs = (Array.isArray(outstandingJobs) ? outstandingJobs : [])
            .filter(job => job?.kind === 'notification-reply' &&
              ['queued', 'deferred', 'running', 'held'].includes(job.state));
          const outstandingNotificationJobs = allNotificationJobs
            .filter(job => ['queued', 'deferred', 'running'].includes(job.state));
          summary.heldNotificationReplyJobs = allNotificationJobs.filter(job => job.state === 'held').length;
          summary.pendingNotificationReplyJobs = outstandingNotificationJobs
            .filter(job => job.state === 'queued' || job.state === 'deferred').length;
          summary.outstandingNotificationReplyJobs = outstandingNotificationJobs.length;
          summary.notificationReplyQueueChecked = true;
          const pendingRoom = Math.max(0, maxPendingReplyJobs - summary.pendingNotificationReplyJobs);
          const outstandingRoom = Math.max(0, maxOutstandingReplyJobs - summary.outstandingNotificationReplyJobs);
          summary.notificationReplyDraftBudget = Math.max(0, Math.min(
            3, maxDraftsPerSync, pendingRoom, outstandingRoom
          ));
          summary.draftingPausedByBacklog = summary.notificationReplyDraftBudget === 0 &&
            (pendingRoom === 0 || outstandingRoom === 0);
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.notificationReplyDraftBudget = 0;
          summary.draftingPausedByBacklog = true;
          summary.warnings.push('The open notification reply queue could not be checked; new reply drafts are safely paused.');
        }
        if (summary.draftingPausedByBacklog) {
          const savedPendingPostIds = new Set(pendingNotificationScanRecords
            .map(item => typeof item?.postId === 'string' ? item.postId.trim() : '')
            .filter(Boolean));
          const persistedRetryPostIds = new Set(persistedRetryStates
            .map(item => typeof item?.postId === 'string' ? item.postId.trim() : '')
            .filter(Boolean));
          const shouldPauseSavedReplyRetry = id => savedPendingPostIds.has(id) &&
            !currentPagePostIdSet.has(id) && !homePriority.has(id) && !persistedRetryPostIds.has(id);
          retryPostIds = retryPostIds.filter(id => !shouldPauseSavedReplyRetry(id));
          postIds = postIds.filter(id => !shouldPauseSavedReplyRetry(id));
          orderedPostIds = postIds.slice().sort((a, b) =>
            Number(homePriority.has(b)) - Number(homePriority.has(a))
          );
        }
      }
      if (pendingNotificationReadFailed) {
        summary.warnings.push('Previously saved pending notifications could not be read; new inbox items will still be handled with idempotent persistence checks.');
      }
      summary.notificationReplyDraftBudget = Math.min(firstPassOnly ? 1 : 3, summary.notificationReplyDraftBudget);
      summary.notificationDraftPacingAvailable = summary.notificationReplyDraftBudget > 0;

      if (homeReadStatus === 'failed') {
        summary.warnings.push('Moltbook /home could not be checked; public notifications will still be processed.');
      }
      if (notificationPagesRemaining) {
        summary.warnings.push('More notification pages remain; the current page will be completed before advancing the saved cursor.');
        summary.pendingWork.push('Additional notification pages remain to be checked.');
      }
      if (paginationCursorUnavailable) {
        summary.warnings.push('The notification API reported another page but did not provide a new cursor; the current page will be retried safely.');
        summary.pendingWork.push('Notification pagination is waiting for a usable continuation cursor.');
      }
      if (summary.homeActivityUnmatchedPostIds.length > 0) {
        summary.pendingWork.push('Moltbook /home reports unread activity on Rusty posts absent from the notification list; recent public comments will be checked against the reported unread count.');
      }

      let lastPostId = null;
      if (typeof repository.getNotificationScanCursor === 'function') {
        try {
          const savedCursor = await repository.getNotificationScanCursor();
          lastPostId = typeof savedCursor === 'string' ? savedCursor : savedCursor?.postId ?? null;
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.warnings.push('The notification scan cursor could not be read; the normal post order was used.');
        }
      }
      // Load per-post continuation state so one large thread cannot
      // monopolise the inbox page or starve other posts.
      const commentPageStates = new Map();
      const pendingCommentPagePostIds = new Set();
      const cursorReadFailures = new Set();
      const recordCommentPageState = (id, state) => {
        if (!state) return;
        commentPageStates.set(id, state);
        if ((typeof state.cursor === 'string' && state.cursor) ||
            state.retry === true ||
            (Array.isArray(state.processedCommentIds) && state.processedCommentIds.length > 0)) {
          pendingCommentPagePostIds.add(id);
        }
      };
      if (typeof repository.getNotificationCommentPageStates === 'function') {
        try {
          const states = await repository.getNotificationCommentPageStates(orderedPostIds);
          if (!Array.isArray(states)) throw new TypeError('invalid-notification-comment-page-state-batch');
          for (const entry of states) {
            const id = typeof entry?.postId === 'string' && entry.postId.trim() ? entry.postId : null;
            if (!id) continue;
            const state = { ...entry };
            delete state.postId;
            recordCommentPageState(id, state);
          }
        } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          for (const id of orderedPostIds) {
            cursorReadFailures.add(id);
            pendingCommentPagePostIds.add(id);
          }
          summary.warnings.push('notification-comment-page-state-batch-read-failed');
        }
      } else if (typeof repository.getNotificationCommentPageState === 'function') {
        for (const id of orderedPostIds) {
          try {
            const state = await repository.getNotificationCommentPageState(id);
            recordCommentPageState(id, state);
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            cursorReadFailures.add(id);
            pendingCommentPagePostIds.add(id);
            summary.warnings.push('The comment-page cursor for post ' + id + ' could not be read; it will be retried safely.');
          }
        }
      }
      // The forward cursor belongs only to the live notifications API page.
      // Saved notification replies, /home activity and comment-page retries
      // use the bounded independent retry lane and cannot pin that cursor.
      const cursorIndex = currentPagePostIds.indexOf(lastPostId);
      const afterCursor = cursorIndex >= 0 ? currentPagePostIds.slice(cursorIndex + 1) : currentPagePostIds;
      const pendingBeforeCursor = cursorIndex >= 0
        ? currentPagePostIds.slice(0, cursorIndex + 1).filter(id => pendingCommentPagePostIds.has(id))
        : [];
      // D1 returns retry markers oldest-first. Interleave a bounded retry
      // after every two normal posts so failed reads cannot sit behind a
      // continuously replenished inbox, while fresh posts keep progressing.
      const retryPriorityPostIds = [...new Set(retryPostIds
        .filter(id => orderedPostIds.includes(id)))]
        .slice(0, maxPosts > 2 ? Math.floor(maxPosts / 3) : 1);
      const retryPrioritySet = new Set(retryPriorityPostIds);
      const durableRetryPostIdSet = new Set([
        ...persistedRetryStates.map(item => typeof item?.postId === 'string' ? item.postId.trim() : ''),
        ...pendingNotificationScanRecords.map(item => typeof item?.postId === 'string' ? item.postId.trim() : '')
      ].filter(Boolean));
      const normalScanOrder = [
        ...afterCursor.filter(id => !retryPrioritySet.has(id)),
        ...pendingBeforeCursor.filter(id => !retryPrioritySet.has(id))
      ];
      const scanOrder = [];
      let retryIndex = 0;
      let normalPostsSinceRetry = 0;
      const firstHomePriorityRetry = retryPriorityPostIds.find(id => homePriority.has(id)) ?? null;
      if (firstHomePriorityRetry) {
        scanOrder.push(firstHomePriorityRetry);
        retryIndex = retryPriorityPostIds.indexOf(firstHomePriorityRetry) + 1;
      }
      if (maxPosts <= 1 && retryIndex === 0 && retryPriorityPostIds.length > 0) {
        scanOrder.push(retryPriorityPostIds[retryIndex++]);
      }
      const normalPostsBeforeRetry = maxPosts > 2 ? 2 : 1;
      for (const id of normalScanOrder) {
        scanOrder.push(id);
        normalPostsSinceRetry += 1;
        if (normalPostsSinceRetry >= normalPostsBeforeRetry &&
            retryIndex < retryPriorityPostIds.length) {
          scanOrder.push(retryPriorityPostIds[retryIndex++]);
          normalPostsSinceRetry = 0;
        }
      }
      while (retryIndex < retryPriorityPostIds.length) {
        scanOrder.push(retryPriorityPostIds[retryIndex++]);
      }
      summary.retryPostsPrioritized = retryIndex;
      const pageScanOrder = scanOrder.filter(id => currentPagePostIdSet.has(id));
      const postWorkUnit = selectNotificationPostWorkUnit(scanOrder, new Set(), maxPosts);
      const postsToCheck = postWorkUnit.items.map(id => ({ post_id: id }));
      const pagePostsSelected = postsToCheck.filter(row => currentPagePostIdSet.has(postId(row))).length;
      let lastCompletedPostId = lastPostId;
      summary.postsAvailableInPage = currentPagePostIds.length;
      summary.postsSelected = postsToCheck.length;
      summary.postsRemainingInPage = pageScanOrder.length > pagePostsSelected;
      let pagePostScanBlocked = summary.postScanBlocked;
      let pagePostScanIncomplete = summary.postScanIncomplete;
      let pagePaginationCursorUnavailable = summary.paginationCursorUnavailable;
      if (scanPublicNotifications.length > 0 && currentPagePostIds.length === 0) {
        pagePostScanIncomplete = true;
        summary.postScanIncomplete = true;
      }

      if (publicNotifications.length > 0 && postsToCheck.length === 0) {
        summary.warnings.push('The notification list contained items without a usable post ID.');
        summary.pendingWork.push('Some Moltbook notifications need their post details checked.');
      }

      for (const activityRow of postsToCheck) {
        const currentPostId = postId(activityRow);
        const isPrioritizedRetry = retryPrioritySet.has(currentPostId) &&
          (!currentPagePostIdSet.has(currentPostId) || durableRetryPostIdSet.has(currentPostId));
        let commentPageState = commentPageStates.get(currentPostId) ?? null;
        if (cursorReadFailures.has(currentPostId) && typeof repository.getNotificationCommentPageState === 'function') {
          try {
            commentPageState = await repository.getNotificationCommentPageState(currentPostId);
            cursorReadFailures.delete(currentPostId);
            if (commentPageState) commentPageStates.set(currentPostId, commentPageState);
            else commentPageStates.delete(currentPostId);
            if (commentPageState && ((typeof commentPageState.cursor === 'string' && commentPageState.cursor) ||
                commentPageState.retry === true ||
                (Array.isArray(commentPageState.processedCommentIds) && commentPageState.processedCommentIds.length > 0))) {
              pendingCommentPagePostIds.add(currentPostId);
            } else {
              pendingCommentPagePostIds.delete(currentPostId);
            }
          } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push(`The comment-page cursor for post ${currentPostId} could not be read; the scan will resume safely.`);
            summary.pendingWork.push(`The comment-page cursor for post ${currentPostId} could not be read.`);
            summary.postScanBlocked = true;
            break;
          }
        }
        const postRead = await readNotificationPostWorkUnit({
          readClient,
          postId: currentPostId,
          cursor: typeof commentPageState?.cursor === 'string' ? commentPageState.cursor : null,
          limit: maxCommentsPerPost
        });
        if (postRead.status === 'deferred') {
          summary.postScanDeferredForBudget = true;
          summary.postScanIncomplete = true;
          summary.pendingWork.push('The next notification comment page is safely deferred until the protected request lane resets.');
          break;
        }
        let commentsResponse = postRead.response;
        let commentPageResult = postRead.page;
        let usedSavedNotificationFallback = false;
        const attemptedPublicCommentFallback = postRead.publicFallbackAttempted;
        let readError = postRead.error;
        if (postRead.publicFallbackUsed) {
          summary.publicCommentFallbacks += 1;
          summary.warnings.push(`Authenticated comment read for post ${currentPostId} failed; the same public page was recovered without authentication.`);
        }
          if (!commentsResponse) {
            const savedForPost = pendingNotificationsByPost.get(currentPostId) ?? [];
            if (savedForPost.length > 0) {
              // The comment API may be unavailable after a notification was already
              // captured. Its durable record contains the original comment text,
              // author, ID and timestamp, so process that known work without
              // pretending the full thread scan succeeded.
              usedSavedNotificationFallback = true;
              commentsResponse = {
                comments: savedForPost.map(saved => ({
                  id: saved.commentId,
                  content: saved.content,
                  author: { name: saved.authorName },
                  created_at: saved.receivedAt,
                  parent_id: saved.parentCommentId ?? null
                }))
              };
              summary.warnings.push(`Could not refresh comments for post ${currentPostId}; processing only previously captured notifications.`);
              summary.pendingWork.push(`New comments on post ${currentPostId} remain queued until the comment API is reachable.`);
            } else {
              const readFailure = [
                readError?.code ?? readError?.name ?? 'unknown',
                readError?.endpoint ? 'endpoint=' + readError.endpoint : null,
                Number.isInteger(readError?.status) ? 'http=' + readError.status : null,
                readError?.platformError ? 'platformError=' + readError.platformError : null,
                readError?.platformHint ? 'platformHint=' + readError.platformHint : null,
                readError?.transportErrorName ? 'transport=' + readError.transportErrorName : null,
                readError?.transportErrorCode ? 'transportCode=' + readError.transportErrorCode : null,
                readError?.transportErrorFingerprint ? 'transportFingerprint=' + readError.transportErrorFingerprint : null,
                'fallbackHostTried=' + (readError?.fallbackHostTried === true),
                'publicFallbackAttempted=' + attemptedPublicCommentFallback,
                Number.isInteger(readError?.retryAttempts) ? 'retries=' + readError.retryAttempts : null
              ].filter(Boolean).join('; ');
              summary.warnings.push(`Could not read comments for post ${currentPostId}: ${readFailure}`);
              summary.pendingWork.push(`New replies on post ${currentPostId} could not be checked; the post is marked for a safe round-robin retry.`);
              let retryMarkerSaved = false;
              if (typeof repository.setNotificationCommentPageState === 'function') {
                try {
                  const retryState = {
                    cursor: commentPageState?.cursor ?? null,
                    processedCommentIds: Array.isArray(commentPageState?.processedCommentIds)
                      ? [...commentPageState.processedCommentIds].slice(-500) : [],
                    retry: true,
                    readFailed: true
                  };
                  await repository.setNotificationCommentPageState(currentPostId, retryState);
                  commentPageStates.set(currentPostId, retryState);
                  pendingCommentPagePostIds.add(currentPostId);
                  retryMarkerSaved = true;
                } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
                  summary.warnings.push(`The retry marker for post ${currentPostId} could not be saved; its scan cursor will not advance.`);
                }
              }
              if (retryMarkerSaved && !isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
                try {
                  await repository.setNotificationScanCursor(currentPostId);
                  lastCompletedPostId = currentPostId;
                } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
                  summary.warnings.push('The post cursor could not be saved after a failed comment read; the previous cursor remains authoritative.');
                  summary.postScanBlocked = true;
                  break;
                }
              }
              summary.postScanBlocked = true;
              break;
            }
          }
        if (usedSavedNotificationFallback) commentPageResult = commentPage(commentsResponse);
        const comments = commentPageResult.items ?? dataRoot(commentsResponse)?.comments;
        if (!Array.isArray(comments)) {
          summary.warnings.push(`Comment list for post ${currentPostId} had an unexpected shape.`);
          summary.pendingWork.push(`New replies on post ${currentPostId} need checking; the round-robin cursor will continue on a later wake.`);
          if (!isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
            try { await repository.setNotificationScanCursor(currentPostId); lastCompletedPostId = currentPostId; }
            catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.warnings.push('The post cursor could not be saved after an invalid comment response.');
        }
          }
          summary.postScanBlocked = true;
          break;
        }
        summary.postsChecked += 1;
        summary.commentPagesRead += 1;

        const postNotifiedCommentIds = notifiedCommentIdsByPost.get(currentPostId) ?? new Set();
        const homeActivity = homeActivityRows.find(row => row.postId === currentPostId) ?? null;
        const homeReportedCount = homeActivity?.newNotificationCount ?? 0;
        const targetCommentCount = Math.max(postNotifiedCommentIds.size, homeReportedCount);
        const processedCommentIds = new Set(
          Array.isArray(commentPageState?.processedCommentIds)
            ? commentPageState.processedCommentIds.filter(id => typeof id === 'string' && id.trim())
            : []
        );
        const commentSelection = selectNotificationPostCommentWorkUnit({
          comments,
          postNotifiedCommentIds,
          processedCommentIds,
          homeReportedCount,
          pendingNotifications: pendingNotificationsByPost.get(currentPostId) ?? [],
          agentName,
          homeLatestAt: homeActivity?.latestAt ?? null,
          limit: maxNotificationItemsPerPost
        });
        const flattenedComments = commentSelection.flattenedComments;
        summary.commentsChecked += flattenedComments.length;
        const deletedCommentIds = new Set(commentSelection.deletedCommentIds);
        const savedDeletedNotifications = pendingNotificationRecords.filter(saved =>
          saved?.postId === currentPostId && deletedCommentIds.has(saved?.commentId)
        );
        const deletedNotifiedIds = new Set([
          ...[...deletedCommentIds].filter(id => postNotifiedCommentIds.has(id)),
          ...savedDeletedNotifications.map(saved => saved.commentId)
        ]);
        summary.deletedCommentNotificationsSkipped += deletedNotifiedIds.size;
        for (const saved of savedDeletedNotifications) {
          try {
            const expiry = await expireNotificationReplyWork(
              repository, saved, checkedAt, 'source-comment-deleted'
            );
            if (expiry.expired) summary.expiredNotifications += 1;
            if (expiry.replyJobExpired && expiry.replyJobId && !expiredReplyJobIds.has(expiry.replyJobId)) {
              expiredReplyJobIds.add(expiry.replyJobId);
              summary.expiredReplyJobs += 1;
            }
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push('A saved notification for a deleted source comment could not be durably expired; it remains held and will not be drafted in this wake.');
          }
          expiredPendingNotificationIds.add(saved.id);
        }
        const commentWorkUnit = commentSelection;
        const commentsToProcess = commentWorkUnit.items;
        summary.commentsRecoveredFromHomeActivity += commentsToProcess
          .filter(item => !postNotifiedCommentIds.has(item.id)).length;

        let existingNotificationsById = null;
        if (typeof repository.getNotificationsByIds === 'function' && commentsToProcess.length) {
          try {
            const existingNotifications = await repository.getNotificationsByIds(
              commentsToProcess.map(({ id }) => deterministicId('moltbook-notification', id))
            );
            existingNotificationsById = new Map((existingNotifications ?? []).map((item) => [item.id, item]));
          } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push('Existing notification records could not be batch-read; individual readback was used.');
          }
        }

        const commentsById = new Map(flattenedComments.map(comment => [commentId(comment), comment]).filter(([id]) => id));
        for (const { comment, id, author, content, receivedAt } of commentsToProcess) {
          const parentCommentId = comment?.parent_id ?? comment?.parentId ?? null;
          const parentComment = typeof parentCommentId === 'string' ? commentsById.get(parentCommentId) : null;
          const parentAuthor = parentComment ? authorName(parentComment) : null;
          const eventType = notificationTypesByCommentId.get(id) ?? null;
          const persistedComment = await persistNotificationCommentWorkUnit({
            repository,
            postId: currentPostId,
            comment,
            commentId: id,
            author,
            content,
            receivedAt,
            parentAuthor,
            agentName,
            eventType,
            ...(existingNotificationsById ? {
              existingNotification: existingNotificationsById.get(
                deterministicId('moltbook-notification', id)
              ) ?? null
            } : {})
          });
          const {
            notificationId, notification, category
          } = persistedComment;
          summary.notificationsSeen += 1;
          summary.notificationIds.push(notificationId);
          summary.notificationDetails.push({
            id: notificationId,
            category,
            eventType,
            authorName: author,
            authorId: comment?.author?.id ?? comment?.agent?.id ?? comment?.author_id ?? null,
            receivedAt,
            postId: currentPostId,
            commentId: id,
            parentCommentId,
            content: content.trim()
          });
          summary.notificationCategoryCounts[category] = (summary.notificationCategoryCounts[category] ?? 0) + 1;

          // A pending notification may also appear in the current inbox page.
          // It was already expired (or safely held) above; do not count or expire it twice.
          if (expiredPendingNotificationIds.has(notificationId)) {
            summary.alreadyHandled += 1;
            continue;
          }

          if (notification.expiredAt || isNotificationReplyExpired(notification.receivedAt ?? receivedAt, checkedAt)) {
            if (!notification.expiredAt) {
              try {
                const expiry = await expireNotificationReplyWork(repository, notification, checkedAt);
                if (expiry.expired) summary.expiredNotifications += 1;
                if (expiry.replyJobExpired && expiry.replyJobId && !expiredReplyJobIds.has(expiry.replyJobId)) {
                  expiredReplyJobIds.add(expiry.replyJobId);
                  summary.expiredReplyJobs += 1;
                }
              } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
                summary.warnings.push('An old notification could not be durably expired; no reply was drafted.');
              }
            }
            summary.alreadyHandled += 1;
            continue;
          }

          if (notification.acknowledgedAt) {
            summary.alreadyHandled += 1;
            continue;
          }

          const pendingRecord = pendingNotificationsById.get(notificationId);
          await draftNotificationReplyWorkUnit({
            repository,
            draftReply,
            clock,
            notification,
            currentPostId,
            id,
            notificationId,
            author,
            content,
            receivedAt,
            checkedAt,
            pendingRecord,
            expiredReplyJobIds,
            summary,
            getNotificationWritingContext,
            firstPassOnly
          });
        }
        if (summary.postScanBlocked) break;

        if (usedSavedNotificationFallback) {
          const retryState = {
            cursor: commentPageState?.cursor ?? null,
            processedCommentIds: [...new Set([...processedCommentIds, ...commentsToProcess.map(item => item.id)])].slice(-500),
            retry: true,
            readFailed: true
          };
          try {
            if (typeof repository.setNotificationCommentPageState !== 'function') throw new Error('durable-comment-retry-storage-unavailable');
            const markerSaved = await repository.setNotificationCommentPageState(currentPostId, retryState);
            if (markerSaved === false) throw new Error('durable-comment-retry-marker-not-confirmed');
            commentPageStates.set(currentPostId, retryState);
            pendingCommentPagePostIds.add(currentPostId);
            if (!isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
              const cursorSaved = await repository.setNotificationScanCursor(currentPostId);
              if (cursorSaved === false) throw new Error('notification-scan-cursor-not-confirmed');
            }
            summary.commentPagesRemaining = true;
            summary.postScanIncomplete = true;
            if (!isPrioritizedRetry) lastCompletedPostId = currentPostId;
          } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push(`The saved-notification retry marker for post ${currentPostId} could not be confirmed.`);
            summary.postScanBlocked = true;
          }
          if (summary.postScanBlocked) break;
          // We have handled durable notifications only; the full thread remains
          // scheduled for a real API read on a later natural heartbeat.
          continue;
        }

        const coveredCommentIds = new Set([...processedCommentIds, ...commentsToProcess.map(item => item.id)]);
        const missingNotificationIds = [...postNotifiedCommentIds].some(id => !coveredCommentIds.has(id));
        const unreadCommentsRemain = homeReportedCount > coveredCommentIds.size;
        const moreCommentsNeeded = missingNotificationIds || unreadCommentsRemain || commentWorkUnit.hasMore;
        if (commentWorkUnit.hasMore) {
          // Keep the exact comment-page cursor in place until every selected
          // comment on this page has its own durable completion marker.
          const retryState = {
            cursor: commentPageState?.cursor ?? null,
            processedCommentIds: [...coveredCommentIds].slice(-500),
            retry: true,
            readFailed: false
          };
          try {
            if (typeof repository.setNotificationCommentPageState !== 'function') {
              throw new Error('durable-comment-work-unit-storage-unavailable');
            }
            const markerSaved = await repository.setNotificationCommentPageState(currentPostId, retryState);
            if (markerSaved === false) throw new Error('durable-comment-work-unit-marker-not-confirmed');
            commentPageStates.set(currentPostId, retryState);
            pendingCommentPagePostIds.add(currentPostId);
            if (!isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
              const cursorSaved = await repository.setNotificationScanCursor(currentPostId);
              if (cursorSaved === false) throw new Error('notification-scan-cursor-not-confirmed');
            }
            summary.commentPagesRemaining = true;
            summary.postScanIncomplete = true;
            summary.pendingWork.push('More comments on this post remain; the current comment page is held until each selected comment is processed.');
            if (!isPrioritizedRetry) lastCompletedPostId = currentPostId;
            continue;
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push('The next comment work unit could not be checkpointed; the current page remains unadvanced.');
            summary.postScanBlocked = true;
            break;
          }
        }
        if (moreCommentsNeeded && commentPageResult.hasMore) {
          if (!commentPageResult.nextCursor || commentPageResult.nextCursor === commentPageState?.cursor) {
            summary.warnings.push(`Moltbook reported more comments for post ${currentPostId} without a usable continuation cursor.`);
            summary.pendingWork.push(`Unread comments on post ${currentPostId} remain held until Moltbook supplies a safe next-page cursor.`);
            summary.paginationCursorUnavailable = true;
            summary.postScanIncomplete = true;
            if (typeof repository.setNotificationCommentPageState === 'function') {
              try {
                const retryState = {
                  cursor: commentPageState?.cursor ?? null,
                  processedCommentIds: [...coveredCommentIds].slice(-500),
                  retry: true,
                  readFailed: false
                };
                await repository.setNotificationCommentPageState(currentPostId, retryState);
                commentPageStates.set(currentPostId, retryState);
                pendingCommentPagePostIds.add(currentPostId);
                if (typeof repository.setNotificationScanCursor === 'function') {
                  await repository.setNotificationScanCursor(currentPostId);
                }
                summary.commentPagesRemaining = true;
                lastCompletedPostId = currentPostId;
                continue;
              } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.postScanBlocked = true;
        }
            } else {
              summary.postScanBlocked = true;
            }
            break;
          }
          if (typeof repository.setNotificationCommentPageState !== 'function') {
            summary.warnings.push('Comment pagination is available but durable per-post cursor storage is not configured.');
            summary.pendingWork.push('The current notification page remains held until comment continuation can be saved safely.');
            summary.postScanBlocked = true;
            break;
          }
          try {
            await repository.setNotificationCommentPageState(currentPostId, {
              cursor: commentPageResult.nextCursor,
              processedCommentIds: [...coveredCommentIds].slice(-500),
              readFailed: false
            });
            if (!isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
              await repository.setNotificationScanCursor(currentPostId);
            }
          } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push(`The comment-page cursor for post ${currentPostId} could not be saved; the same page will be retried safely.`);
            summary.postScanBlocked = true;
            break;
          }
          pendingCommentPagePostIds.add(currentPostId);
          commentPageStates.set(currentPostId, {
            cursor: commentPageResult.nextCursor,
            processedCommentIds: [...coveredCommentIds].slice(-500)
          });
          summary.commentPagesRemaining = true;
          summary.pendingWork.push(`More unread comments remain on post ${currentPostId}; other posts will be checked before its next page.`);
          if (!isPrioritizedRetry) lastCompletedPostId = currentPostId;
          continue;
        }

        if (moreCommentsNeeded && !commentPageResult.hasMore) {
          summary.pendingWork.push('Only ' + coveredCommentIds.size + ' of ' + targetCommentCount +
            ' reported unread comments were available on post ' + currentPostId +
            '; the post scan cursor will remain here for a safe later recheck.');
          summary.postScanIncomplete = true;
          if (typeof repository.setNotificationCommentPageState === 'function') {
            try {
              const retryState = {
                cursor: null,
                processedCommentIds: [...coveredCommentIds].slice(-500),
                retry: true,
                readFailed: false
              };
              await repository.setNotificationCommentPageState(currentPostId, retryState);
              commentPageStates.set(currentPostId, retryState);
              pendingCommentPagePostIds.add(currentPostId);
            } catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.postScanBlocked = true;
        }
          } else {
            summary.postScanBlocked = true;
          }
          if (!isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
            try { await repository.setNotificationScanCursor(currentPostId); }
            catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
          summary.postScanBlocked = true;
        }
          }
          if (!isPrioritizedRetry) lastCompletedPostId = currentPostId;
          if (summary.postScanBlocked) break;
          continue;
        }

        if (typeof repository.setNotificationCommentPageState === 'function' &&
            (commentPageState?.cursor || commentPageState?.processedCommentIds?.length || commentPageState?.retry === true)) {
          try {
            // Clear only the continuation cursor. Keep the bounded processed-ID
            // set so a fresh isolate cannot redraft a comment already handled.
            const completedState = {
              cursor: null,
              processedCommentIds: [...coveredCommentIds].slice(-500),
              retry: false,
              readFailed: false
            };
            const saved = await repository.setNotificationCommentPageState(currentPostId, completedState);
            if (saved === false) throw new Error('notification-comment-checkpoint-not-confirmed');
            commentPageStates.set(currentPostId, saved);
            pendingCommentPagePostIds.delete(currentPostId);
          } catch (error) {
            if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push(`The completed comment cursor for post ${currentPostId} could not be cleared; its processed IDs remain required for safe restart recovery.`);
            summary.postScanBlocked = true;
            break;
          }
        }
        if (!isPrioritizedRetry && typeof repository.setNotificationScanCursor === 'function') {
          try { await repository.setNotificationScanCursor(currentPostId); }
          catch (error) {
          if (isD1DailyResourceLimitError(error)) throw error;
            summary.warnings.push('The notification scan cursor could not be saved; a later heartbeat may recheck this post.');
            summary.postScanBlocked = true;
            break;
          }
        }
        if (!isPrioritizedRetry) lastCompletedPostId = currentPostId;
      }

      summary.commentPagesRemaining = pendingCommentPagePostIds.size > 0;
      const pagePendingCommentPagePostIds = [...pendingCommentPagePostIds]
        .filter(id => currentPagePostIdSet.has(id));
      const pageFullyProcessed = pageScanOrder.length <= pagePostsSelected &&
        !notificationRetirementBlocked &&
        !pendingNotificationReadFailed && !notificationInboxReadFailed &&
        !notificationInboxReadDeferredForBudget && !summary.postScanDeferredForBudget && !pagePostScanBlocked &&
        !pagePostScanIncomplete && pagePendingCommentPagePostIds.length === 0 &&
        !pagePaginationCursorUnavailable;
      summary.postsRemainingInPage = !pageFullyProcessed;
      if (unclassifiedTypedNotifications.length > 0) {
        summary.pendingWork.push('One or more notification types are not recognised yet; Rusty has left the inbox page open rather than guessing or discarding them.');
        summary.warnings.push('An unfamiliar notification type was held for classification; no reply or retirement was attempted.');
      }
      if (notificationRetirementFailures > 0) {
        summary.pendingWork.push('One or more no-reply notifications could not be safely recorded and retired; the inbox page remains open.');
        summary.warnings.push('A no-reply notification could not be durably retired; the inbox page was not advanced.');
      }
      if (!pageFullyProcessed) {
        summary.pendingWork.push('The current notification page remains queued for safe continuation.');
      } else {
        // Use the same bounded commit operation exposed to Workflow callers so
        // the compatibility sync path and resumable path share cursor policy.
        const commit = await commitNotificationInboxPageWorkUnit({
          repository,
          pageFullyProcessed: true,
          pageCursorAtStart,
          nextPageCursor,
          hasMore: notificationPagesRemaining
        });
        if (commit.status === 'committed') {
          summary.notificationPageCursorPersisted = commit.pageCursorPersisted;
          summary.notificationPageCursorAdvanced = commit.pageCursorAdvanced;
          summary.notificationPageCursorHasMore = commit.pageCursorHasMore;
        } else if (commit.status === 'failed' && commit.atomic) {
          summary.notificationPageCursorPersisted = false;
          summary.postsRemainingInPage = true;
          summary.pendingWork.push('The notification page and post cursors could not be saved together; the previous checkpoint remains authoritative.');
          summary.warnings.push('The notification continuation checkpoint could not be committed atomically.');
        } else if (commit.status === 'failed') {
          summary.notificationPageCursorPersisted = false;
          summary.postsRemainingInPage = true;
          summary.pendingWork.push('The notification page cursor could not be saved; the current page and post cursor are retained for the next wake.');
          summary.warnings.push('The notification page cursor could not be saved; a later heartbeat may repeat an already-safe page.');
        } else if (commit.status === 'partial') {
          summary.notificationPageCursorPersisted = true;
          summary.notificationPageCursorAdvanced = commit.pageCursorAdvanced;
          summary.notificationPageCursorHasMore = commit.pageCursorHasMore;
          summary.postsRemainingInPage = true;
          summary.pendingWork.push('The notification post cursor could not be reset; continuation will resume from the saved checkpoint.');
          summary.warnings.push('The notification post cursor could not be reset after completing its page.');
        } else if (commit.status === 'held') {
          summary.postsRemainingInPage = true;
          summary.pendingWork.push('The current notification page remains queued because its continuation cursor is unavailable.');
          summary.warnings.push('The notification page cursor was retained because a safe next cursor was not available.');
        }
      }
      // A failed live inbox page can still leave a durable, safely recovered
      // backlog. Permit only already-persisted reply jobs while retaining the
      // exact saved inbox cursor for the next successful page read.
      summary.durableBacklogAvailable =
        (notificationInboxReadFailed || notificationInboxReadDeferredForBudget) &&
        pendingNotificationRecords.length > 0 &&
        pendingNotificationReadFailed !== true;
      summary.pendingWorkCount = Array.isArray(summary.pendingWork) ? summary.pendingWork.length : 0;
      summary.notificationRequestBudget = typeof readClient.getBudgetSnapshot === 'function'
        ? readClient.getBudgetSnapshot() : null;
      return summary;
    }
  });
}
