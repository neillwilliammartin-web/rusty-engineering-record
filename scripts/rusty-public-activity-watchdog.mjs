import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

export const AGENT_NAME = 'rustybollocks';
export const PROFILE_ENDPOINT = 'https://www.moltbook.com/api/v1/agents/profile?name=rustybollocks';
export const COMMENTS_ENDPOINT = 'https://www.moltbook.com/api/v1/agents/rustybollocks/comments?limit=50';
export const THREAD_COMMENTS_ENDPOINT = postId => 'https://www.moltbook.com/api/v1/posts/' + encodeURIComponent(String(postId)) + '/comments?sort=new&limit=100';
export const POST_DETAIL_ENDPOINT = postId => 'https://www.moltbook.com/api/v1/posts/' + encodeURIComponent(String(postId));
export const MAX_THREAD_READBACKS_PER_RUN = 10;
export const MAX_POST_READBACKS_PER_RUN = 5;
export const POST_DETAIL_FRESHNESS_MS = 90 * 60_000;
export const WATCHDOG_ERRORS = Object.freeze({
  ENDPOINT_UNAVAILABLE: { code: 'RST-PUB-001', description: "Moltbook's public profile could not be read. We cannot refresh Rusty's public activity." },
  RATE_LIMITED: { code: 'RST-PUB-002', description: "Moltbook asked the watchdog to slow down. No more requests were made." },
  UNEXPECTED_SCHEMA: { code: 'RST-PUB-003', description: "Moltbook sent information in a shape the watchdog does not recognise." },
  MISSING_CONTENT_ID: { code: 'RST-PUB-004', description: "A public item had no stable ID, so it cannot be safely matched to a heartbeat." },
  CHECKPOINT_UNAVAILABLE: { code: 'RST-PUB-005', description: "The watchdog could not find its last saved notes, so first-seen history may be incomplete." },
  THREAD_READBACK_UNAVAILABLE: { code: 'RST-PUB-006', description: "The exact public discussion thread could not be checked. Its visibility or verification badge remains unknown." },
  THREAD_READBACK_LIMIT: { code: 'RST-PUB-007', description: "The watchdog reached its safe thread-check limit. Remaining comments keep an unknown verification status." },
  POST_READBACK_UNAVAILABLE: { code: 'RST-PUB-008', description: "The exact public post could not be checked. Its verification badge remains unknown." },
  POST_READBACK_LIMIT: { code: 'RST-PUB-009', description: "The watchdog reached its safe post-check limit. Remaining posts keep an unknown verification status." }
});
const REQUEST_TIMEOUT_MS = 8000;
const MAX_ITEMS_PER_TYPE = 100;
const MAX_HISTORY_ITEMS = 500;
const MAX_PARTICIPANT_INTERACTIONS = 1000;
const PARTICIPANT_RETENTION_DAYS = 30;
const first = (...values) => values.find(value => value !== undefined && value !== null && value !== '');
const iso = value => {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
};
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

function normalizeItem(item, type, observedAt) {
  const id = first(item?.id, item?._id, item?.comment_id, item?.post_id);
  const author = item?.author ?? {};
  const content = first(item?.content, item?.body, item?.text, item?.title);
  return {
    id: id == null ? null : String(id), type,
    url: first(item?.url, item?.permalink, item?.public_url) ?? null,
    author: first(author?.name, author?.handle, author?.username, item?.author_name, item?.author) ?? null,
    authorId: first(author?.id, author?._id, author?.agent_id, author?.user_id, item?.author_id, item?.agent_id, item?.user_id) == null ? null : String(first(author?.id, author?._id, author?.agent_id, author?.user_id, item?.author_id, item?.agent_id, item?.user_id)).slice(0, 128),
    createdAt: iso(first(item?.created_at, item?.createdAt, item?.published_at)),
    observedAt, content: content == null ? null : String(content), title: item?.title ?? null,
    verificationStatus: first(item?.verification_status, item?.verificationStatus,
      item?.is_verified === true ? 'verified' : undefined, item?.is_verified === false ? 'not_verified' : undefined,
      item?.verified === true ? 'verified' : undefined, item?.verified === false ? 'not_verified' : undefined) ?? 'unknown',
    metadata: {
      upvotes: first(item?.upvotes, item?.upvote_count) ?? null,
      downvotes: first(item?.downvotes, item?.downvote_count) ?? null,
      score: first(item?.score) ?? null,
      commentCount: first(item?.comment_count, item?.comments_count, item?.reply_count) ?? null,
      parentId: first(item?.parent_id, item?.parentId) ?? null,
      // Moltbook's public agent-comments endpoint nests the owning post
      // object; its top-level post_id can be absent even when post.id exists.
      postId: first(item?.post_id, item?.postId, item?.post?.id) ?? null,
      community: first(item?.submolt?.display_name, item?.submolt?.name,
        item?.post?.submolt?.display_name, item?.post?.submolt?.name,
        item?.community?.name, item?.submolt_name) ?? null
    },
    sourceFields: { created_at: item?.created_at ?? null, author: author?.name ?? author?.handle ?? item?.author_name ?? null,
      parent_id: item?.parent_id ?? null, post_id: item?.post_id ?? item?.post?.id ?? null,
      post: item?.post ?? null, submolt: item?.submolt ?? item?.post?.submolt ?? null },
    contentHash: hash({ content: content ?? null, title: item?.title ?? null })
  };
}

export function extractPublicActivity(payload, observedAt, { commentsOverride = undefined } = {}) {
  const agent = payload?.agent ?? payload?.data?.agent ?? payload?.data ?? null;
  if (!agent || typeof agent !== 'object') return { ok: false, error: { ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The response did not contain an agent profile.' } };
  const posts = payload?.recentPosts ?? payload?.recent_posts ?? payload?.data?.recentPosts ?? agent?.recentPosts ?? agent?.recent_posts;
  const comments = commentsOverride ?? payload?.recentComments ?? payload?.recent_comments ?? payload?.data?.recentComments ?? agent?.recentComments ?? agent?.recent_comments;
  if (posts !== undefined && !Array.isArray(posts)) return { ok: false, error: { ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The recent-posts field was not a list.' } };
  if (comments !== undefined && !Array.isArray(comments)) return { ok: false, error: { ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The recent-comments field was not a list.' } };
  const normalizedPosts = (posts ?? []).slice(0, MAX_ITEMS_PER_TYPE).map(item => normalizeItem(item, 'post', observedAt));
  const normalizedComments = (comments ?? []).slice(0, MAX_ITEMS_PER_TYPE).map(item => normalizeItem(item, 'comment', observedAt));
  return {
    ok: true,
    profile: {
      name: agent.name ?? AGENT_NAME,
      claimed: typeof agent.is_claimed === 'boolean' ? agent.is_claimed : (typeof agent.claimed === 'boolean' ? agent.claimed : null),
      active: typeof agent.is_active === 'boolean' ? agent.is_active : (typeof agent.active === 'boolean' ? agent.active : null),
      karma: first(agent.karma, agent.reputation) ?? null,
      postsCount: first(agent.posts_count, agent.post_count) ?? null,
      commentsCount: first(agent.comments_count, agent.comment_count) ?? null,
      followers: first(agent.follower_count, agent.followers_count) ?? null,
      following: first(agent.following_count, agent.following) ?? null,
      lastActive: iso(first(agent.last_active, agent.lastActive)), createdAt: iso(agent.created_at)
    },
    posts: normalizedPosts, comments: normalizedComments,
    coverage: {
      postsFieldExposed: Array.isArray(posts), commentsFieldExposed: Array.isArray(comments),
      postsReturned: normalizedPosts.length, commentsReturned: normalizedComments.length,
      truncated: (posts?.length ?? 0) > MAX_ITEMS_PER_TYPE || (comments?.length ?? 0) > MAX_ITEMS_PER_TYPE
    }
  };
}



const POST_SLOT_HOURS_LONDON = [9, 12, 14, 18, 21];
const LONDON_PARTS = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'shortOffset'
});
function londonOffsetMinutes(timestamp) {
  const zone = LONDON_PARTS.formatToParts(new Date(timestamp)).find(part => part.type === 'timeZoneName')?.value ?? 'GMT';
  const match = zone.match(/^GMT(?:(\+|−|-)(\d{1,2})(?::?(\d{2}))?)?$/u);
  if (!match) throw new Error('Could not read Europe/London UTC offset: ' + zone);
  const sign = match[1] === '+' ? 1 : match[1] ? -1 : 0;
  return sign * ((Number(match[2] ?? 0) * 60) + Number(match[3] ?? 0));
}
function londonLocalSlotUtc(year, month, day, hour) {
  const target = Date.UTC(year, month - 1, day, hour, 0, 0);
  let guess = target;
  for (let attempt = 0; attempt < 3; attempt += 1) guess = target - londonOffsetMinutes(guess) * 60_000;
  return guess;
}
export function buildScheduledPostSlots(nowValue, posts = [], graceMinutes = 30) {
  const now = new Date(nowValue).getTime();
  if (!Number.isFinite(now)) throw new TypeError('now must be a valid date');
  const parts = LONDON_PARTS.formatToParts(new Date(now));
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  const today = { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
  const dates = [new Date(Date.UTC(today.year, today.month - 1, today.day) - 86_400_000), new Date(Date.UTC(today.year, today.month - 1, today.day))];
  const slots = [];
  for (const date of dates) {
    const year = date.getUTCFullYear(), month = date.getUTCMonth() + 1, day = date.getUTCDate();
    for (const hour of POST_SLOT_HOURS_LONDON) {
      const timestamp = londonLocalSlotUtc(year, month, day, hour);
      if (timestamp > now) continue;
      const matched = posts.find(post => {
        const created = Date.parse(post.createdAt ?? '');
        return Number.isFinite(created) && created >= timestamp && created < timestamp + graceMinutes * 60_000;
      });
      slots.push({
        localDate: year + '-' + String(month).padStart(2, '0') + '-' + String(day).padStart(2, '0'),
        localTime: String(hour).padStart(2, '0') + ':00',
        slotUtc: new Date(timestamp).toISOString(),
        status: matched ? 'public_post_visible' : now < timestamp + graceMinutes * 60_000 ? 'pending_indexing' : 'no_public_match_in_recent_window',
        matchedPostId: matched?.id ?? null,
        matchedPostUrl: matched?.url ?? null,
        interpretation: matched ? 'A Rusty-authored public post appeared in the scheduled time window; this is time correlation, not proof of the internal job receipt.' :
          'No public post was matched in the returned recent profile window. This is not proof the slot failed or that a post was never published.'
      });
    }
  }
  return slots;
}

export function candidateHeartbeatSlot(createdAt) {
  if (!createdAt) return null;
  const date = new Date(createdAt);
  if (!Number.isFinite(date.getTime())) return null;
  const minute = date.getUTCMinutes();
  const slot = new Date(date);
  if (minute >= 45) slot.setUTCMinutes(45, 0, 0);
  else if (minute >= 15 && minute < 30) slot.setUTCMinutes(15, 0, 0);
  else if (minute < 15) { slot.setUTCHours(slot.getUTCHours() - 1); slot.setUTCMinutes(45, 0, 0); }
  else return null;
  if (date.getTime() - slot.getTime() > 15 * 60_000) return null;
  return slot.toISOString();
}

export function mergeHistory(currentItems, previousState = {}, observedAt) {
  const previous = new Map((previousState.items ?? []).filter(item => item?.id).map(item => [item.type + ':' + item.id, item]));
  const items = [], changes = [];
  for (const current of currentItems) {
    if (!current.id) { changes.push({ type: 'unmatchable', itemType: current.type, observedAt, reason: 'No stable public content ID was supplied.' }); continue; }
    const key = current.type + ':' + current.id, old = previous.get(key);
    const contentChanged = Boolean(old && old.contentHash !== current.contentHash);
    const contentHistory = [...(old?.contentHistory ?? [])];
    if (contentChanged) contentHistory.push({ content: old.content ?? null, title: old.title ?? null,
      contentHash: old.contentHash, observedAt: old.lastSeenAt ?? old.firstSeenAt ?? null });
    items.push({ ...current, currentlyVisible: true, firstSeenAt: old?.firstSeenAt ?? observedAt, lastSeenAt: observedAt,
      contentChanged, previousContentHash: old?.contentHash ?? null, contentHistory: contentHistory.slice(-3) });
    if (!old) changes.push({ type: 'first_seen', itemType: current.type, id: current.id, observedAt });
    else if (old.contentHash !== current.contentHash) changes.push({ type: 'content_changed', itemType: current.type, id: current.id, observedAt });
    previous.delete(key);
  }
  for (const old of previous.values()) { items.push({ ...old, currentlyVisible: false }); if (old.currentlyVisible !== false) changes.push({ type: 'not_in_latest_profile_window', itemType: old.type, id: old.id, observedAt }); }
  return { items, changes };
}

function endpointEvidence(response, startedMs, url = PROFILE_ENDPOINT) {
  return { url, method: 'GET', authenticated: false, httpStatus: response?.status ?? null,
    responseMs: Date.now() - startedMs, pagesRequested: 1, rateLimit: {
      limit: first(response?.headers?.get?.('x-ratelimit-limit'), response?.headers?.get?.('ratelimit-limit')) ?? null,
      remaining: first(response?.headers?.get?.('x-ratelimit-remaining'), response?.headers?.get?.('ratelimit-remaining')) ?? null,
      reset: first(response?.headers?.get?.('x-ratelimit-reset'), response?.headers?.get?.('ratelimit-reset')) ?? null,
      retryAfter: response?.headers?.get?.('retry-after') ?? null
    } };
}
export function extractAgentComments(payload, observedAt) {
  const comments = payload?.comments ?? payload?.data?.comments ?? payload?.data?.data?.comments;
  if (!Array.isArray(comments)) return {
    ok: false,
    error: { ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The public agent-comments endpoint did not contain a comments list.' }
  };
  return {
    ok: true,
    comments: comments.slice(0, MAX_ITEMS_PER_TYPE).map(item => normalizeItem(item, 'comment', observedAt)),
    coverage: { commentsFieldExposed: true, commentsReturned: Math.min(comments.length, MAX_ITEMS_PER_TYPE),
      truncated: comments.length > MAX_ITEMS_PER_TYPE }
  };
}

function rowsFromThread(payload) {
  const rows = payload?.comments ?? payload?.data?.comments ?? payload?.data?.data?.comments;
  return Array.isArray(rows) ? rows : null;
}

function extractThreadParticipant(row, postId, observedAt, selfActorIds = new Set()) {
  const author = row?.author ?? row?.user ?? row?.agent ?? {};
  const rawActorId = first(author?.id, author?._id, author?.agent_id, author?.user_id,
    row?.author_id, row?.agent_id, row?.user_id);
  const rawCommentId = first(row?.id, row?._id, row?.comment_id);
  if (rawCommentId == null) return null;
  const actorName = first(author?.name, author?.handle, author?.username, row?.author_name);
  const actorId = rawActorId == null ? null : String(rawActorId).trim().slice(0, 128);
  const cleanName = actorName == null ? null : String(actorName).replace(/[\u0000-\u001f\u007f]/gu, '').trim().slice(0, 80) || null;
  if (cleanName?.toLowerCase() === AGENT_NAME || (actorId && selfActorIds.has(actorId))) return null;
  return {
    commentId: String(rawCommentId).slice(0, 128),
    postId: String(postId).slice(0, 128),
    actorId: actorId || null,
    actorName: cleanName,
    identityStatus: actorId ? 'stable_id' : cleanName ? 'name_only_not_linked' : 'identity_not_exposed',
    createdAt: iso(first(row?.created_at, row?.createdAt, row?.published_at)),
    observedAt,
    parentId: first(row?.parent_id, row?.parentId, row?.reply_to_id) == null ? null :
      String(first(row?.parent_id, row?.parentId, row?.reply_to_id)).slice(0, 128),
    relationshipEvidence: 'same_public_thread_participation_only'
  };
}

export function mergeParticipantHistory(current, previousState = {}, observedAt) {
  const byComment = new Map();
  const cutoff = Date.parse(observedAt) - PARTICIPANT_RETENTION_DAYS * 86_400_000;
  for (const item of [...(previousState.participantInteractions ?? []), ...(current ?? [])]) {
    if (!item?.commentId || !item?.postId) continue;
    const eventTime = Date.parse(item.createdAt ?? item.observedAt ?? '');
    if (Number.isFinite(eventTime) && eventTime < cutoff) continue;
    const old = byComment.get(String(item.commentId));
    byComment.set(String(item.commentId), {
      ...old, ...item,
      firstObservedAt: old?.firstObservedAt ?? item.observedAt ?? observedAt,
      lastObservedAt: item.observedAt ?? observedAt
    });
  }
  return [...byComment.values()]
    .sort((a, b) => String(b.createdAt ?? b.lastObservedAt).localeCompare(String(a.createdAt ?? a.lastObservedAt)))
    .slice(0, MAX_PARTICIPANT_INTERACTIONS);
}

export function summarizeParticipantHistory(interactions = []) {
  const actors = new Map();
  for (const item of interactions) {
    if (item?.identityStatus !== 'stable_id' || !item.actorId) continue;
    const current = actors.get(item.actorId) ?? {
      actorId: item.actorId, names: new Set(), commentCount: 0, postIds: new Set(),
      firstInteractionAt: item.createdAt ?? item.observedAt, lastInteractionAt: item.createdAt ?? item.observedAt
    };
    if (item.actorName) current.names.add(item.actorName);
    current.commentCount += 1;
    current.postIds.add(item.postId);
    const at = item.createdAt ?? item.observedAt;
    if (at && (!current.firstInteractionAt || at < current.firstInteractionAt)) current.firstInteractionAt = at;
    if (at && (!current.lastInteractionAt || at > current.lastInteractionAt)) current.lastInteractionAt = at;
    actors.set(item.actorId, current);
  }
  const rows = [...actors.values()].map(actor => ({
    actorId: actor.actorId,
    displayName: [...actor.names].sort().at(-1) ?? null,
    observedNames: [...actor.names].sort(),
    commentCount: actor.commentCount,
    threadCount: actor.postIds.size,
    firstInteractionAt: actor.firstInteractionAt,
    lastInteractionAt: actor.lastInteractionAt
  })).sort((a, b) => b.commentCount - a.commentCount || a.actorId.localeCompare(b.actorId));
  return {
    stableActorCount: rows.length,
    repeatContributors: rows.filter(actor => actor.commentCount > 1).length,
    interactionsWithStableIds: interactions.filter(item => item?.identityStatus === 'stable_id').length,
    nameOnlyInteractions: interactions.filter(item => item?.identityStatus === 'name_only_not_linked').length,
    identityNotExposed: interactions.filter(item => item?.identityStatus === 'identity_not_exposed').length,
    actors: rows.slice(0, 20),
    actorsOmitted: Math.max(0, rows.length - 20)
  };
}

async function enrichCommentsFromPublicThreads(comments, { fetchImpl, timeoutMs, observedAt, previousState = {}, selfActorIds = new Set() }) {
  // Persist the last attempted readback per thread so the bounded per-run cap
  // rotates through the whole public comment window instead of checking the
  // same ten newest threads on every scheduled run.
  const lastReadbackByPost = new Map();
  for (const item of previousState.items ?? []) {
    const postId = item?.type === 'comment' ? item?.metadata?.postId : null;
    const attemptedAt = item?.threadReadbackAttemptedAt ?? item?.threadReadbackAt ?? null;
    if (!postId || !attemptedAt) continue;
    const previous = lastReadbackByPost.get(postId);
    if (!previous || String(attemptedAt) > String(previous)) lastReadbackByPost.set(postId, attemptedAt);
  }
  const enriched = comments.map(comment => ({
    ...comment,
    threadReadbackAttemptedAt: lastReadbackByPost.get(comment.metadata?.postId) ?? null,
    threadReadbackStatus: comment.metadata?.postId ? 'not_checked' : 'unavailable_no_post_id',
    verificationStatusSource: comment.verificationStatus === 'unknown' ? 'not_exposed' : 'public_agent_comments'
  }));
  const newestByPost = new Map();
  for (const item of enriched) {
    const postId = item.metadata?.postId;
    if (!postId) continue;
    const current = newestByPost.get(postId);
    if (!current || String(item.createdAt ?? '') > current) newestByPost.set(postId, String(item.createdAt ?? ''));
  }
  const postIds = [...newestByPost.keys()].sort((a, b) => {
    const lastA = String(lastReadbackByPost.get(a) ?? '');
    const lastB = String(lastReadbackByPost.get(b) ?? '');
    return lastA.localeCompare(lastB) || String(newestByPost.get(b)).localeCompare(String(newestByPost.get(a)));
  });
  const selected = postIds.slice(0, MAX_THREAD_READBACKS_PER_RUN);
  const threadReadbacks = [], errors = [], participantInteractions = [];
  // The caller supplies stable identity from the public profile and the
  // agent-comments response. Display-name exclusion remains a final fallback.
  let rateLimited = false;
  for (const postId of selected) {
    for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) {
      item.threadReadbackAttemptedAt = observedAt;
    }
    const url = THREAD_COMMENTS_ENDPOINT(postId), started = Date.now();
    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: { accept: 'application/json', 'user-agent': 'RustyPublicActivityWatchdog/1.0 (+https://github.com/neillwilliammartin-web/rusty-engineering-record)' },
        signal: AbortSignal.timeout(timeoutMs), redirect: 'follow'
      });
      if (response.status === 429) {
        rateLimited = true;
        for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) item.threadReadbackStatus = 'rate_limited';
        errors.push({ ...WATCHDOG_ERRORS.RATE_LIMITED, detail: 'Moltbook returned HTTP 429 while checking a public thread. The watchdog stopped without retrying.' });
        threadReadbacks.push({ postId, url, status: 'rate_limited', httpStatus: 429, responseMs: Date.now() - started, checkedAt: observedAt });
        break;
      }
      if (!response.ok) {
        errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE, detail: 'Moltbook returned HTTP ' + response.status + ' for public thread ' + postId + '.' });
        for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) item.threadReadbackStatus = 'unavailable';
        threadReadbacks.push({ postId, url, status: 'unavailable', httpStatus: response.status, responseMs: Date.now() - started, checkedAt: observedAt });
        continue;
      }
      let payload;
      try { payload = await response.json(); }
      catch {
        errors.push({ ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The public thread response was not valid JSON for post ' + postId + '.' });
        for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) item.threadReadbackStatus = 'unavailable';
        threadReadbacks.push({ postId, url, status: 'invalid_json', httpStatus: response.status, responseMs: Date.now() - started, checkedAt: observedAt });
        continue;
      }
      const rows = rowsFromThread(payload);
      if (!rows) {
        errors.push({ ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The public thread response did not contain a comments list for post ' + postId + '.' });
        for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) item.threadReadbackStatus = 'unavailable';
        threadReadbacks.push({ postId, url, status: 'unexpected_schema', httpStatus: response.status, responseMs: Date.now() - started, checkedAt: observedAt });
        continue;
      }
      const matchedIds = [];
      for (const row of rows) {
        const participant = extractThreadParticipant(row, postId, observedAt, selfActorIds);
        if (participant) participantInteractions.push(participant);
      }
      for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) {
        const found = rows.find(row => String(first(row?.id, row?._id, row?.comment_id) ?? '') === item.id);
        item.threadReadbackAt = observedAt;
        if (!found) {
          item.threadReadbackStatus = 'not_found_in_thread_window';
          continue;
        }
        matchedIds.push(item.id);
        item.threadReadbackStatus = 'visible';
        const status = first(found?.verification_status, found?.verificationStatus,
          found?.is_verified === true ? 'verified' : undefined,
          found?.is_verified === false ? 'not_verified' : undefined,
          found?.verified === true ? 'verified' : undefined,
          found?.verified === false ? 'not_verified' : undefined);
        if (status) {
          item.verificationStatus = String(status).toLowerCase();
          item.verificationStatusSource = 'public_thread';
        } else if (item.verificationStatus === 'unknown') {
          item.verificationStatusSource = 'public_thread_status_not_exposed';
        }
      }
      const missing = enriched.filter(comment => comment.metadata?.postId === postId && comment.threadReadbackStatus === 'not_found_in_thread_window');
      if (missing.length) errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE,
        detail: missing.length + ' comment(s) were in the public agent-comments list but not in the current public thread window for post ' + postId + '. Their status remains unknown.' });
      threadReadbacks.push({ postId, url, status: 'checked', httpStatus: response.status, responseMs: Date.now() - started,
        checkedAt: observedAt, rowsReturned: rows.length, matchedCommentIds: matchedIds });
    } catch (error) {
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE,
        detail: (timeout ? 'The public thread request timed out for post ' : 'The public thread request failed for post ') + postId + ': ' + String(error?.message ?? error).slice(0, 160) });
      for (const item of enriched.filter(comment => comment.metadata?.postId === postId)) item.threadReadbackStatus = 'unavailable';
      threadReadbacks.push({ postId, url, status: 'unavailable', httpStatus: null, responseMs: Date.now() - started, checkedAt: observedAt });
    }
    if (rateLimited) break;
  }
  const skippedPostIds = Math.max(0, postIds.length - selected.length);
  if (skippedPostIds) errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_LIMIT,
    detail: skippedPostIds + ' additional thread(s) were not checked because the per-run limit is ' + MAX_THREAD_READBACKS_PER_RUN + '.' });
  for (const item of enriched) {
    if (!item.metadata?.postId) {
      errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE,
        detail: 'Comment ' + item.id + ' has no post ID, so its exact public thread cannot be checked; badge source remains ' + item.verificationStatusSource + '.' });
    }
    if (item.metadata?.postId && item.threadReadbackStatus === 'not_checked' && !selected.includes(item.metadata.postId)) {
      item.threadReadbackStatus = 'skipped_limit';
    }
    if (rateLimited && item.metadata?.postId && selected.includes(item.metadata.postId) && item.threadReadbackStatus === 'not_checked') {
      item.threadReadbackStatus = 'not_checked_rate_limited';
    }
    if (item.verificationStatus === 'unknown' &&
        !['not_found_in_thread_window', 'unavailable', 'rate_limited', 'not_checked_rate_limited', 'skipped_limit', 'unavailable_no_post_id'].includes(item.threadReadbackStatus)) {
      errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE,
        detail: 'The public API did not expose an explicit verification badge for comment ' + item.id + '; its status remains unknown.' });
    }
  }
  return { comments: enriched, threadReadbacks, participantInteractions, errors, postIdsRequested: selected.length, postIdsSkipped: skippedPostIds, rateLimited };
}

export async function enrichPostsFromPublicDetails(posts, { fetchImpl, timeoutMs, observedAt, previousState = {} }) {
  const previousById = new Map((previousState.items ?? [])
    .filter(item => item?.type === 'post' && item?.id)
    .map(item => [String(item.id), item]));
  const observedMs = Date.parse(observedAt);
  const enriched = posts.map(post => {
    const old = previousById.get(String(post.id));
    const oldAt = old?.postDetailReadbackAt ?? null;
    const oldMs = Date.parse(oldAt ?? '');
    const oldFresh = old?.verificationStatusSource === 'public_post_detail' &&
      Number.isFinite(oldMs) && Number.isFinite(observedMs) &&
      oldMs <= observedMs && observedMs - oldMs <= POST_DETAIL_FRESHNESS_MS;
    const profileStatus = String(post.verificationStatus ?? 'unknown').toLowerCase();
    const usePrevious = profileStatus === 'unknown' && oldFresh;
    return {
      ...post,
      verificationStatus: usePrevious ? old.verificationStatus : profileStatus,
      verificationStatusSource: profileStatus !== 'unknown' ? 'public_profile' :
        usePrevious ? 'public_post_detail' : 'not_exposed',
      postDetailReadbackAt: usePrevious ? oldAt : null,
      postDetailReadbackAttemptedAt: old?.postDetailReadbackAttemptedAt ?? oldAt ?? null,
      postDetailReadbackStatus: usePrevious ? 'previous_public_readback' :
        profileStatus === 'unknown' ? 'not_checked' : 'profile_status_only'
    };
  });
  const candidates = enriched.filter(item => item.id && item.verificationStatusSource === 'not_exposed')
    .sort((a, b) => String(a.postDetailReadbackAttemptedAt ?? '').localeCompare(String(b.postDetailReadbackAttemptedAt ?? '')) ||
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')));
  const selected = candidates.slice(0, MAX_POST_READBACKS_PER_RUN);
  const postReadbacks = [], errors = [];
  let rateLimited = false;
  for (const item of selected) {
    item.postDetailReadbackAttemptedAt = observedAt;
    const url = POST_DETAIL_ENDPOINT(item.id), started = Date.now();
    try {
      const response = await fetchImpl(url, {
        method: 'GET',
        headers: { accept: 'application/json', 'user-agent': 'RustyPublicActivityWatchdog/1.0 (+https://github.com/neillwilliammartin-web/rusty-engineering-record)' },
        signal: AbortSignal.timeout(timeoutMs), redirect: 'follow'
      });
      if (response.status === 429) {
        rateLimited = true;
        item.postDetailReadbackStatus = 'rate_limited';
        errors.push({ ...WATCHDOG_ERRORS.RATE_LIMITED, detail: 'Moltbook returned HTTP 429 while checking a public post. The watchdog stopped without retrying.' });
        postReadbacks.push({ postId: item.id, url, status: 'rate_limited', httpStatus: 429, responseMs: Date.now() - started, checkedAt: observedAt });
        break;
      }
      if (!response.ok) {
        item.postDetailReadbackStatus = 'unavailable';
        errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_UNAVAILABLE, detail: 'Moltbook returned HTTP ' + response.status + ' for public post ' + item.id + '.' });
        postReadbacks.push({ postId: item.id, url, status: 'unavailable', httpStatus: response.status, responseMs: Date.now() - started, checkedAt: observedAt });
        continue;
      }
      let payload;
      try { payload = await response.json(); }
      catch {
        item.postDetailReadbackStatus = 'invalid_json';
        errors.push({ ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The exact public post response was not valid JSON for post ' + item.id + '.' });
        postReadbacks.push({ postId: item.id, url, status: 'invalid_json', httpStatus: response.status, responseMs: Date.now() - started, checkedAt: observedAt });
        continue;
      }
      const detail = payload?.post ?? payload?.data?.post ?? payload?.data ?? null;
      const detailId = first(detail?.id, detail?._id, detail?.post_id);
      const authorName = first(detail?.author?.name, detail?.author?.handle, detail?.author_name);
      if (!detail || String(detailId ?? '') !== item.id || String(authorName ?? '').toLowerCase() !== AGENT_NAME) {
        item.postDetailReadbackStatus = 'identity_mismatch';
        errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_UNAVAILABLE, detail: 'The exact public post response did not match Rusty-authored post ' + item.id + '; its badge remains unknown.' });
        postReadbacks.push({ postId: item.id, url, status: 'identity_mismatch', httpStatus: response.status, responseMs: Date.now() - started, checkedAt: observedAt });
        continue;
      }
      const status = first(detail?.verification_status, detail?.verificationStatus,
        detail?.is_verified === true ? 'verified' : undefined,
        detail?.is_verified === false ? 'not_verified' : undefined,
        detail?.verified === true ? 'verified' : undefined,
        detail?.verified === false ? 'not_verified' : undefined);
      item.postDetailAuthor = authorName;
      item.postDetailTitle = first(detail?.title, item.title) ?? null;
      item.postDetailReadbackAt = observedAt;
      item.postDetailReadbackStatus = status ? 'checked' : 'status_not_exposed';
      if (status) {
        item.verificationStatus = String(status).toLowerCase();
        item.verificationStatusSource = 'public_post_detail';
      } else {
        item.verificationStatus = 'unknown';
        item.verificationStatusSource = 'public_post_detail_status_not_exposed';
        errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_UNAVAILABLE, detail: 'The exact public post endpoint did not expose an explicit verification badge for post ' + item.id + '.' });
      }
      postReadbacks.push({ postId: item.id, url, status: item.postDetailReadbackStatus, httpStatus: response.status,
        responseMs: Date.now() - started, checkedAt: observedAt, verificationStatus: item.verificationStatus });
    } catch (error) {
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      item.postDetailReadbackStatus = 'unavailable';
      errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_UNAVAILABLE,
        detail: (timeout ? 'The exact public post request timed out for post ' : 'The exact public post request failed for post ') + item.id + ': ' + String(error?.message ?? error).slice(0, 160) });
      postReadbacks.push({ postId: item.id, url, status: 'unavailable', httpStatus: null, responseMs: Date.now() - started, checkedAt: observedAt });
    }
    if (rateLimited) break;
  }
  const skipped = Math.max(0, candidates.length - selected.length);
  if (skipped) errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_LIMIT,
    detail: skipped + ' additional public post(s) were not checked because the per-run limit is ' + MAX_POST_READBACKS_PER_RUN + '.' });
  for (const item of enriched) {
    if (!item.id) errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_UNAVAILABLE, detail: 'A public post had no stable ID; its verification badge remains unknown.' });
    if (item.verificationStatus === 'verified' && item.verificationStatusSource === 'public_profile') {
      errors.push({ ...WATCHDOG_ERRORS.POST_READBACK_UNAVAILABLE, detail: 'Post ' + item.id + ' is marked verified by the profile only; exact public post detail has not confirmed its green badge.' });
    }
  }
  const complete = enriched.every(item => {
    const status = String(item.verificationStatus ?? 'unknown').toLowerCase();
    if (status === 'verified') return item.verificationStatusSource === 'public_post_detail' &&
      ['checked', 'previous_public_readback'].includes(item.postDetailReadbackStatus);
    if (status === 'pending' || ['not_verified', 'unverified', 'failed', 'rejected'].includes(status)) {
      return item.verificationStatusSource === 'public_post_detail' ||
        item.verificationStatusSource === 'public_profile';
    }
    return false;
  });
  return { posts: enriched, postReadbacks, errors, postReadbacksRequested: selected.length,
    postReadbacksSkipped: skipped, postReadbacksComplete: complete, rateLimited };
}

function numericCounter(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && /^-?\\d+(?:\\.\\d+)?$/u.test(value.trim())) {
    const parsed = Number(value.trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function compareEngagement(previousItems, currentItems) {
  const previousByKey = new Map((Array.isArray(previousItems) ? previousItems : [])
    .filter(item => item?.id != null && ['post', 'comment'].includes(item?.type))
    .map(item => [item.type + ':' + String(item.id), item]));
  const metrics = ['upvotes', 'downvotes', 'score', 'commentCount'];
  const changes = [];
  for (const current of currentItems ?? []) {
    if (current?.id == null || !['post', 'comment'].includes(current?.type)) continue;
    const previous = previousByKey.get(current.type + ':' + String(current.id));
    if (!previous) continue;
    for (const metric of metrics) {
      const before = numericCounter(previous.metadata?.[metric]);
      const after = numericCounter(current.metadata?.[metric]);
      if (before === null || after === null || before === after) continue;
      changes.push({ itemType: current.type, id: String(current.id),
        title: typeof current.title === 'string' ? current.title.slice(0, 160) : null,
        metric, previous: before, current: after, delta: after - before,
        observedAt: current.observedAt ?? null });
    }
  }
  return changes;
}

function buildProfileCounterCoverage(previous, current) {
  return ['followers', 'following', 'karma', 'postsCount', 'commentsCount'].map(metric => {
    const previousValue = numericCounter(previous?.[metric]);
    const currentValue = numericCounter(current?.[metric]);
    return { metric, previous: previousValue, current: currentValue,
      comparable: previousValue !== null && currentValue !== null };
  });
}

function buildEngagementCoverage(previousItems, currentItems) {
  const previousByKey = new Map((Array.isArray(previousItems) ? previousItems : [])
    .filter(item => item?.id != null && ['post', 'comment'].includes(item?.type))
    .map(item => [item.type + ':' + String(item.id), item]));
  return ['upvotes', 'downvotes', 'score', 'commentCount'].map(metric => {
    let matchedItems = 0, comparableItems = 0, missingPreviousItems = 0, missingCurrentItems = 0;
    for (const current of currentItems ?? []) {
      if (current?.id == null || !['post', 'comment'].includes(current?.type)) continue;
      const previous = previousByKey.get(current.type + ':' + String(current.id));
      if (!previous) continue;
      matchedItems += 1;
      const before = numericCounter(previous.metadata?.[metric]);
      const after = numericCounter(current.metadata?.[metric]);
      if (before === null) missingPreviousItems += 1;
      if (after === null) missingCurrentItems += 1;
      if (before !== null && after !== null) comparableItems += 1;
    }
    return { metric, matchedItems, comparableItems, missingPreviousItems, missingCurrentItems };
  });
}

function compareProfile(previous, current) {
  if (!previous || !current) return [];
  const changes = [];
  for (const key of Object.keys(current)) {
    const before = numericCounter(previous[key]);
    const after = numericCounter(current[key]);
    if (before !== null && after !== null && before !== after) {
      changes.push({ field: key, previous: before, current: after, delta: after - before });
    }
  }
  return changes;
}
function summarizeDailyActivity(items) {
  const days = new Map();
  for (const item of items) {
    if (!item.createdAt) continue;
    const day = item.createdAt.slice(0, 10);
    const record = days.get(day) ?? { date: day, posts: 0, comments: 0, lastActivityAt: null };
    if (item.type === 'post') record.posts += 1;
    if (item.type === 'comment') record.comments += 1;
    if (!record.lastActivityAt || item.createdAt > record.lastActivityAt) record.lastActivityAt = item.createdAt;
    days.set(day, record);
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}
function failedReport(errorType, startedAt, detail, response = null, startedMs = Date.now()) {
  const checkedAt = new Date().toISOString();
  return { ok: false, status: 'failed', startedAt, checkedAt, finishedAt: checkedAt,
    durationMs: Date.now() - startedMs, endpoint: endpointEvidence(response, startedMs),
    errors: [{ ...errorType, detail, nextStep: errorType.code === 'RST-PUB-002' ? 'Wait for the next scheduled check; do not retry now.' : 'Keep the result unknown and inspect the public endpoint before changing Rusty.' }],
    profile: null, posts: [], comments: [], timeline: [], changes: [],
    coverage: { complete: false, windowStart: null, windowEnd: checkedAt, reason: 'Public readback was not available; previous data must not be presented as current.' } };
}

export async function runPublicWatchdog({ fetchImpl = globalThis.fetch, now = new Date(), previousState = {}, historyStatus = null, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const startedAt = new Date(now).toISOString(), startedMs = Date.now();
  if (typeof fetchImpl !== 'function') return failedReport(WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE, startedAt, 'This runner has no HTTP request function.', null, startedMs);
  const requestOptions = () => ({
    method: 'GET',
    headers: { accept: 'application/json', 'user-agent': 'RustyPublicActivityWatchdog/1.0 (+https://github.com/neillwilliammartin-web/rusty-engineering-record)' },
    signal: AbortSignal.timeout(timeoutMs), redirect: 'follow'
  });
  let profileResponse, profilePayload;
  const profileStartedMs = Date.now();
  let profileResponseMs = null;
  try {
    profileResponse = await fetchImpl(PROFILE_ENDPOINT, requestOptions());
    if (profileResponse.status === 429) return failedReport(WATCHDOG_ERRORS.RATE_LIMITED, startedAt, 'Moltbook returned HTTP 429. The watchdog stopped without retrying.', profileResponse, startedMs);
    if (!profileResponse.ok) return failedReport(WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE, startedAt, 'Moltbook returned HTTP ' + profileResponse.status + '.', profileResponse, startedMs);
    profilePayload = await profileResponse.json();
    profileResponseMs = Date.now() - profileStartedMs;
  } catch (error) {
    if (error instanceof SyntaxError) return failedReport(WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, startedAt, 'Moltbook returned a response that was not valid JSON.', profileResponse, startedMs);
    const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return failedReport(WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE, startedAt, (timeout ? 'The request timed out: ' : 'The request failed: ') + String(error?.message ?? error).slice(0, 240), profileResponse, startedMs);
  }
  const observedAt = new Date().toISOString();
  const profileExtracted = extractPublicActivity(profilePayload, observedAt);
  if (!profileExtracted.ok) return {
    ok: false, status: 'failed', startedAt, checkedAt: observedAt, finishedAt: observedAt,
    durationMs: Date.now() - startedMs, endpoint: endpointEvidence(profileResponse, profileStartedMs),
    errors: [profileExtracted.error], profile: null, posts: [], comments: [], timeline: [], changes: [],
    coverage: { complete: false, reason: 'The profile response could not be safely interpreted.' }
  };

  const errors = [];
  let commentsResponse = null, commentsStartedMs = Date.now(), commentsResponseMs = null, commentsEndpointStatus = 'unavailable';
  let commentItems = profileExtracted.comments;
  let commentsFieldExposed = profileExtracted.coverage.commentsFieldExposed;
  let commentsReturned = profileExtracted.coverage.commentsReturned;
  let commentsTruncated = false;
  let commentSource = 'profile_recent_comments_fallback';
  let commentsRateLimited = false;
  try {
    commentsResponse = await fetchImpl(COMMENTS_ENDPOINT, requestOptions());
    commentsResponseMs = Date.now() - commentsStartedMs;
    if (commentsResponse.status === 429) {
      commentsRateLimited = true;
      commentsEndpointStatus = 'rate_limited';
      errors.push({ ...WATCHDOG_ERRORS.RATE_LIMITED, detail: 'Moltbook returned HTTP 429 for the public agent-comments list. The watchdog stopped without further requests.' });
    } else if (!commentsResponse.ok) {
      commentsEndpointStatus = 'unavailable';
      errors.push({ ...WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE, detail: 'Moltbook returned HTTP ' + commentsResponse.status + ' for the public agent-comments list. Only the smaller profile sample is available.' });
    } else {
      const commentsPayload = await commentsResponse.json();
      const extractedComments = extractAgentComments(commentsPayload, observedAt);
      if (!extractedComments.ok) {
        commentsEndpointStatus = 'unexpected_schema';
        errors.push(extractedComments.error);
      } else {
        commentsEndpointStatus = 'available';
        commentItems = extractedComments.comments;
        commentsFieldExposed = true;
        commentsReturned = extractedComments.coverage.commentsReturned;
        commentsTruncated = extractedComments.coverage.truncated;
        commentSource = 'public_agent_comments';
      }
    }
  } catch (error) {
    const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    commentsEndpointStatus = 'unavailable';
    const errorType = error instanceof SyntaxError ? WATCHDOG_ERRORS.UNEXPECTED_SCHEMA : WATCHDOG_ERRORS.ENDPOINT_UNAVAILABLE;
    errors.push({ ...errorType,
      detail: (error instanceof SyntaxError ? 'The public agent-comments response was not valid JSON.' :
        (timeout ? 'The public agent-comments request timed out: ' : 'The public agent-comments request failed: ') + String(error?.message ?? error).slice(0, 200)) });
  }

  let postResult = { posts: profileExtracted.posts, postReadbacks: [], errors: [], postReadbacksRequested: 0,
    postReadbacksSkipped: 0, postReadbacksComplete: profileExtracted.posts.every(item =>
      item.verificationStatus === 'pending' || ['not_verified', 'unverified', 'failed', 'rejected'].includes(item.verificationStatus)), rateLimited: false };
  if (!commentsRateLimited) {
    postResult = await enrichPostsFromPublicDetails(profileExtracted.posts, { fetchImpl, timeoutMs, observedAt, previousState });
    errors.push(...postResult.errors);
  }
  let threadResult = { comments: commentItems, threadReadbacks: [], participantInteractions: [], errors: [], postIdsRequested: 0, postIdsSkipped: 0, rateLimited: false };
  if (!commentsRateLimited && !postResult.rateLimited && commentsEndpointStatus === 'available') {
    const profileAgent = profilePayload?.agent ?? profilePayload?.data?.agent ?? profilePayload?.data ?? {};
    const profileActorId = first(profileAgent?.id, profileAgent?._id, profileAgent?.agent_id, profileAgent?.user_id);
    const selfActorIds = new Set([
      ...(profileActorId == null ? [] : [String(profileActorId).trim()]),
      ...commentItems.filter(item => String(item?.author ?? '').toLowerCase() === AGENT_NAME && item?.authorId)
        .map(item => String(item.authorId).trim())
    ].filter(Boolean));
    threadResult = await enrichCommentsFromPublicThreads(commentItems, { fetchImpl, timeoutMs, observedAt, previousState, selfActorIds });
    errors.push(...threadResult.errors);
  }
  const threadReadbacksComplete = threadResult.comments.every(item => item.threadReadbackStatus === 'visible');

  const extracted = {
    ...profileExtracted,
    posts: postResult.posts,
    comments: threadResult.comments,
    coverage: {
      ...profileExtracted.coverage,
      commentsFieldExposed,
      commentsReturned,
      truncated: profileExtracted.coverage.truncated || commentsTruncated,
      commentSource,
      postReadbacksRequested: postResult.postReadbacksRequested,
      postReadbacksSkipped: postResult.postReadbacksSkipped,
      postReadbacksComplete: postResult.postReadbacksComplete,
      postReadbacksCompleted: postResult.postReadbacks.filter(item => ['checked', 'previous_public_readback'].includes(item.status)).length,
      threadReadbacksRequested: threadResult.postIdsRequested,
      threadReadbacksSkipped: threadResult.postIdsSkipped,
      threadReadbacksCompleted: threadResult.threadReadbacks.filter(item => item.status === 'checked').length,
      threadReadbacksComplete
    }
  };
  const merged = mergeHistory([...extracted.posts, ...extracted.comments], previousState, observedAt);
  const participantInteractions = mergeParticipantHistory(threadResult.participantInteractions, previousState, observedAt);
  const participantSummary = summarizeParticipantHistory(participantInteractions);
  const posts = merged.items.filter(item => item.type === 'post'), comments = merged.items.filter(item => item.type === 'comment');
  const timeline = [...extracted.posts, ...extracted.comments].filter(item => item.createdAt).map(item => ({
    ...item, candidateHeartbeatSlot: candidateHeartbeatSlot(item.createdAt),
    heartbeatAttribution: 'time-window-only; not proof that this heartbeat caused the action'
  })).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const scheduledPostSlots = buildScheduledPostSlots(now, extracted.posts);
  const dailyTotals = summarizeDailyActivity(merged.items);
  const lastPublicActivity = merged.items.map(item => item.createdAt).filter(Boolean).sort().at(-1) ?? null;
  const missingIds = merged.changes.filter(change => change.type === 'unmatchable').length;
  const resolvedHistoryStatus = historyStatus ?? ((previousState.items?.length ?? 0) > 0 ? 'restored' : 'first-run');
  if (resolvedHistoryStatus === 'unavailable') errors.push({ ...WATCHDOG_ERRORS.CHECKPOINT_UNAVAILABLE, detail: 'A previous scheduled run exists, but its observation checkpoint could not be restored. Current public activity is still refreshed; first-seen history before this run is incomplete.' });
  if (missingIds) errors.push({ ...WATCHDOG_ERRORS.MISSING_CONTENT_ID, detail: missingIds + ' public item(s) had no stable ID and cannot be safely matched to history.' });
  if (!extracted.coverage.postsFieldExposed || !commentsFieldExposed) {
    errors.push({ ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'Moltbook did not expose both public posts and the dedicated public agent-comments list. The missing activity type cannot be reported as empty.' });
  }
  if (extracted.coverage.truncated) errors.push({ ...WATCHDOG_ERRORS.UNEXPECTED_SCHEMA, detail: 'The public activity response exceeded the watchdog safety cap; results are partial.' });
  const verificationSummary = comments.reduce((summary, item) => {
    const status = String(item.verificationStatus ?? 'unknown').toLowerCase();
    const exactThreadBadge = item.threadReadbackStatus === 'visible' && item.verificationStatusSource === 'public_thread';
    if (status === 'verified' && exactThreadBadge) summary.verified += 1;
    else if (status === 'verified') summary.profileOnlyVerified += 1;
    else if (status === 'pending') summary.pending += 1;
    else if (['not_verified', 'unverified', 'failed', 'rejected'].includes(status)) summary.notVerified += 1;
    else summary.unknown += 1;
    return summary;
  }, { verified: 0, profileOnlyVerified: 0, pending: 0, notVerified: 0, unknown: 0 });
  const postVerificationSummary = posts.reduce((summary, item) => {
    const status = String(item.verificationStatus ?? 'unknown').toLowerCase();
    const exactPostBadge = item.verificationStatusSource === 'public_post_detail' &&
      ['checked', 'previous_public_readback'].includes(item.postDetailReadbackStatus);
    if (status === 'verified' && exactPostBadge) summary.verified += 1;
    else if (status === 'verified') summary.profileOnlyVerified += 1;
    else if (status === 'pending') summary.pending += 1;
    else if (['not_verified', 'unverified', 'failed', 'rejected'].includes(status)) summary.notVerified += 1;
    else summary.unknown += 1;
    return summary;
  }, { verified: 0, profileOnlyVerified: 0, pending: 0, notVerified: 0, unknown: 0 });
  if (verificationSummary.profileOnlyVerified > 0) errors.push({ ...WATCHDOG_ERRORS.THREAD_READBACK_UNAVAILABLE, detail: verificationSummary.profileOnlyVerified + ' comment(s) are marked verified by the public agent-comments list but have not had that badge confirmed in their exact public thread.' });
  const checkedAt = new Date().toISOString();
  // Public profile/comment snapshots and exact post/thread verification are separate evidence.
  // Reaching either bounded readback cap must not suppress valid aggregate counter comparisons.
  // A missing historical checkpoint prevents comparisons, not a fresh baseline.
  // If the current profile and comments snapshot is complete, save it so the next
  // scheduled run can recover instead of remaining permanently checkpoint-blocked.
  const publicSnapshotComplete = extracted.coverage.postsFieldExposed && commentsFieldExposed &&
    commentsEndpointStatus === 'available' && !commentsRateLimited && !extracted.coverage.truncated;
  const verificationCoverageComplete = verificationSummary.unknown === 0 &&
    verificationSummary.profileOnlyVerified === 0 && postVerificationSummary.unknown === 0 &&
    postVerificationSummary.profileOnlyVerified === 0 && postResult.postReadbacksComplete &&
    threadResult.postIdsSkipped === 0 && threadReadbacksComplete;
  const coverageComplete = publicSnapshotComplete && verificationCoverageComplete && errors.length === 0;
  const baselineAvailable = resolvedHistoryStatus === 'restored' &&
    previousState.profile && Array.isArray(previousState.items);
  const profileComparisonStatus = !baselineAvailable ? 'baseline_unavailable'
    : !publicSnapshotComplete ? 'current_snapshot_partial' : 'compared';
  const currentPublicItems = [...extracted.posts, ...extracted.comments];
  const profileChanges = profileComparisonStatus === 'compared'
    ? compareProfile(previousState.profile ?? null, extracted.profile) : [];
  const profileCounterCoverage = profileComparisonStatus === 'compared'
    ? buildProfileCounterCoverage(previousState.profile ?? null, extracted.profile) : [];
  const engagementChanges = profileComparisonStatus === 'compared'
    ? compareEngagement(previousState.items ?? [], currentPublicItems) : [];
  const engagementCoverage = profileComparisonStatus === 'compared'
    ? buildEngagementCoverage(previousState.items ?? [], currentPublicItems) : [];
  return {
    ok: errors.length === 0, status: errors.length ? 'partial' : 'passed',
    startedAt, checkedAt, finishedAt: checkedAt, durationMs: Date.now() - startedMs,
    endpoint: { ...endpointEvidence(profileResponse, profileStartedMs), responseMs: profileResponseMs, recordsReceived: extracted.posts.length },
    commentsEndpoint: { ...endpointEvidence(commentsResponse, commentsStartedMs, COMMENTS_ENDPOINT), responseMs: commentsResponseMs, recordsReceived: extracted.comments.length },
    commentsEndpointStatus,
    threadReadbacks: threadResult.threadReadbacks,
    participantSummary,
    participantCoverage: {
      status: threadResult.threadReadbacks.some(item => item.status === 'checked') ? 'partial_public_thread_window' : 'unavailable',
      threadsChecked: threadResult.threadReadbacks.filter(item => item.status === 'checked').length,
      threadsSkipped: threadResult.postIdsSkipped,
      interactionsRetained: participantInteractions.length,
      retentionDays: PARTICIPANT_RETENTION_DAYS,
      perThreadLimit: 100,
      possibleTruncation: threadResult.threadReadbacks.filter(item => item.status === 'checked').length > 0
        ? threadResult.threadReadbacks.some(item => item.rowsReturned >= 100) : false,
      identityRule: 'Repeat contributors are grouped only by stable public actor ID; names alone are not identity.'
    },
    postReadbacks: postResult.postReadbacks,
    verificationSummary,
    postVerificationSummary,
    profile: extracted.profile, posts, comments, timeline, scheduledPostSlots,
    profileComparisonStatus, profileChanges, profileCounterCoverage, engagementChanges, engagementCoverage,
    dailyTotals, lastPublicActivity, changes: merged.changes,
    history: { status: resolvedHistoryStatus, previousItemsAvailable: (previousState.items?.length ?? 0) > 0 },
    coverage: {
      ...extracted.coverage,
      windowStart: previousState.checkedAt ?? null, windowEnd: checkedAt,
      complete: coverageComplete,
      publicSnapshotComplete,
      verificationCoverageComplete,
      coverageNote: 'Posts come from the public profile; exact post badge details are checked for up to ' + MAX_POST_READBACKS_PER_RUN +
        ' posts per run. Comments come from the dedicated public agent-comments list; up to ' + MAX_THREAD_READBACKS_PER_RUN +
        ' exact public comment threads are checked per run. This is a recent public window, not proof of the full archive.'
    },
    errors,
    nextState: {
      version: 3, checkedAt, profile: extracted.profile,
      items: merged.items.sort((a, b) => String(b.lastSeenAt ?? b.createdAt ?? '').localeCompare(String(a.lastSeenAt ?? a.createdAt ?? ''))).slice(0, MAX_HISTORY_ITEMS),
      participantInteractions
    }
  };
}

export function formatSummary(report) {
  const lines = ['# Rusty public activity watchdog', '',
    '**Result:** ' + (report.status === 'passed' ? 'PASS' : report.status === 'partial' ? 'PARTIAL' : 'FAIL'),
    '**Evidence current as of:** ' + (report.checkedAt ?? 'unknown'),
    '**Endpoint:** ' + (report.endpoint?.method ?? 'GET') + ' ' + (report.endpoint?.url ?? PROFILE_ENDPOINT),
    '**Authentication:** ' + (report.endpoint?.authenticated === false ? 'None (public read only)' : 'Unknown'),
    '**HTTP status:** ' + (report.endpoint?.httpStatus ?? 'not available'),
    '**Started:** ' + (report.startedAt ?? 'unknown') + '; **finished:** ' + (report.finishedAt ?? report.checkedAt ?? 'unknown') + '; **duration:** ' + (report.durationMs ?? 'not measured') + ' ms',
    '**Response time:** ' + (report.endpoint?.responseMs ?? 'not measured') + ' ms',
    '**Records received:** ' + (report.endpoint?.recordsReceived ?? 'not available') + '; pages requested: ' + (report.endpoint?.pagesRequested ?? 'not available'),
    '**Rate limit:** ' + (report.endpoint?.rateLimit?.remaining ?? 'remaining unknown') + ' remaining of ' + (report.endpoint?.rateLimit?.limit ?? 'limit unknown') + '; reset: ' + (report.endpoint?.rateLimit?.reset ?? 'not supplied') + '; retry-after: ' + (report.endpoint?.rateLimit?.retryAfter ?? 'not supplied'),
    '**Workflow run:** ' + (report.workflow?.url ?? 'not available')];
  if (report.commentsEndpoint) lines.push('**Comments endpoint:** GET ' + COMMENTS_ENDPOINT + '; HTTP ' + (report.commentsEndpoint.httpStatus ?? 'not available') +
    '; records: ' + (report.commentsEndpoint.recordsReceived ?? 'not available') + '; status: ' + (report.commentsEndpointStatus ?? 'unknown') + '.');
  if (report.verificationSummary) lines.push('**Public comment badges:** ' + report.verificationSummary.verified + ' verified by exact thread readback; ' +
    report.verificationSummary.profileOnlyVerified + ' profile-only verified (not counted); ' + report.verificationSummary.pending + ' pending; ' +
    report.verificationSummary.notVerified + ' not verified; ' + report.verificationSummary.unknown + ' unknown.');
  if (report.postVerificationSummary) lines.push('**Public post badges:** ' + report.postVerificationSummary.verified + ' verified by exact post readback; ' +
    report.postVerificationSummary.profileOnlyVerified + ' profile-only verified (not counted); ' + report.postVerificationSummary.pending + ' pending; ' +
    report.postVerificationSummary.notVerified + ' not verified; ' + report.postVerificationSummary.unknown + ' unknown.');
  if (report.postReadbacks) lines.push('**Exact post checks:** ' + report.postReadbacks.filter(item => ['checked', 'previous_public_readback'].includes(item.status)).length +
    ' confirmed; ' + report.postReadbacks.filter(item => item.status !== 'checked' && item.status !== 'previous_public_readback').length + ' not confirmed this run.');
  if (report.threadReadbacks) lines.push('**Exact thread checks:** ' + report.threadReadbacks.filter(item => item.status === 'checked').length +
    ' checked; ' + report.threadReadbacks.filter(item => item.status !== 'checked').length + ' unavailable or rate-limited; ' +
    (report.coverage?.threadReadbacksSkipped ?? 0) + ' skipped by the safe limit.');
  if (report.workflow?.parentRun) lines.push('**Scheduled parent run:** ' + (report.workflow.parentRun.url ?? report.workflow.parentRun.id ?? 'not available') +
    '; event: ' + (report.workflow.parentRun.event ?? 'unknown') + '; created: ' + (report.workflow.parentRun.createdAt ?? 'unknown') +
    '; result: ' + (report.workflow.parentRun.conclusion ?? 'unknown'));
  lines.push('');
  if (report.profile) lines.push('**Profile:** ' + report.profile.name + '; claimed: ' + (report.profile.claimed ?? 'not exposed') +
    '; active: ' + (report.profile.active ?? 'not exposed') + '; karma: ' + (report.profile.karma ?? 'not exposed') +
    '; totals: ' + (report.profile.postsCount ?? 'not exposed') + ' posts / ' + (report.profile.commentsCount ?? 'not exposed') + ' comments.', '');
  lines.push('**History checkpoint:** ' + (report.history?.status ?? 'not available') + '; previous records: ' + (report.history?.previousItemsAvailable ? 'restored' : 'none') + '.');
  lines.push('**Coverage window:** ' + (report.coverage?.windowStart ?? 'no previous checkpoint') + ' to ' + (report.coverage?.windowEnd ?? report.checkedAt ?? 'unknown') + '.');
  lines.push('**Last public activity timestamp:** ' + (report.lastPublicActivity ?? 'not exposed in the recent activity window') + '.');
  lines.push('**Items in latest profile window:** ' + (report.posts?.filter(item => item.currentlyVisible !== false).length ?? 0) +
    ' posts; ' + (report.comments?.filter(item => item.currentlyVisible !== false).length ?? 0) + ' comments.');
  lines.push('**Coverage:** ' + (report.coverage?.complete ? 'complete for fields returned by this endpoint' : 'partial or unavailable') +
    '; posts field: ' + (report.coverage?.postsFieldExposed ? 'present' : 'not exposed') + '; comments field: ' + (report.coverage?.commentsFieldExposed ? 'present' : 'not exposed') + '; truncated: ' + (report.coverage?.truncated ? 'yes' : 'no') + '; ' + (report.coverage?.coverageNote ?? report.coverage?.reason ?? 'See endpoint and schema evidence.'), '');
  if (report.scheduledPostSlots?.length) {
    lines.push('## Scheduled original-post slots (Europe/London)');
    for (const slot of report.scheduledPostSlots) lines.push('- ' + slot.localDate + ' ' + slot.localTime + ' London (' + slot.slotUtc + ' UTC) — **' + slot.status + '** — ' + (slot.matchedPostId ?? 'no public match') + '. ' + slot.interpretation);
    lines.push('');
  }
  if (report.timeline?.length) {
    lines.push('## Public activity timeline (UTC)');
    for (const item of report.timeline) lines.push('- ' + item.createdAt + ' — **' + item.type + '** — ' + (item.id ?? 'no ID') +
      ' — ' + (item.author ?? 'author unknown') + ' — ' + (item.url ?? 'public URL not supplied') +
      (item.type === 'comment' ? ' — badge: ' + (item.verificationStatus ?? 'unknown') + '; exact thread: ' + (item.threadReadbackStatus ?? 'not checked') : '') +
      ' — candidate heartbeat: ' + (item.candidateHeartbeatSlot ?? 'no close slot match') + ' (time window only)' + '\n\n  ' + String(item.content ?? '[content not exposed]'));
    lines.push('');
  }
  if (report.participantSummary && report.participantCoverage) {
    lines.push('## Public discussion participants');
    lines.push('**Coverage:** ' + report.participantCoverage.status + '; ' + report.participantCoverage.threadsChecked +
      ' public thread(s) checked; ' + report.participantCoverage.interactionsRetained + ' interactions retained over up to ' +
      report.participantCoverage.retentionDays + ' days. This is a bounded recent thread window, not a complete Moltbook history.');
    lines.push('**Identity:** ' + report.participantSummary.stableActorCount + ' stable public actor ID(s); ' +
      report.participantSummary.repeatContributors + ' repeat contributor(s); ' +
      report.participantSummary.nameOnlyInteractions + ' name-only interaction(s) not linked; ' +
      report.participantSummary.identityNotExposed + ' interaction(s) without identity.');
    for (const actor of report.participantSummary.actors ?? []) {
      lines.push('- ' + (actor.displayName ?? 'Name not supplied') + ' (public actor ID ' + actor.actorId + '): ' +
        actor.commentCount + ' comment(s) across ' + actor.threadCount + ' thread(s); first ' +
        (actor.firstInteractionAt ?? 'unknown') + '; latest ' + (actor.lastInteractionAt ?? 'unknown') + '.');
    }
    if (report.participantSummary.actorsOmitted) lines.push('- ' + report.participantSummary.actorsOmitted + ' additional stable actor(s) omitted from this summary.');
    lines.push('- Shared-thread participation only. A parent ID is retained as evidence but does not by itself prove a direct reply to Rusty.');
    lines.push('- Public commenter identities are not voter identities or follower identities. No private inbox data is included.');
    lines.push('');
  }
  if (report.threadReadbacks?.length) {
    lines.push('## Exact public thread readbacks');
    for (const item of report.threadReadbacks) lines.push('- Post ' + item.postId + ': **' + item.status + '**; HTTP ' + (item.httpStatus ?? 'unknown') +
      '; matched comments: ' + (item.matchedCommentIds?.join(', ') || 'none') + '.');
    lines.push('');
  }
  if (report.profileComparisonStatus !== 'compared') {
    lines.push('**Aggregate engagement comparison:** ' + (report.profileComparisonStatus === 'current_snapshot_partial'
      ? 'NOT AVAILABLE — current public observation was partial.'
      : 'NOT AVAILABLE — no previous successful public snapshot is available.'), '');
  } else {
    lines.push('## Public profile counter changes');
    for (const metric of report.profileCounterCoverage ?? []) {
      if (!metric.comparable) lines.push('- ' + metric.metric + ': NOT AVAILABLE');
      else {
        const delta = metric.current - metric.previous;
        lines.push('- ' + metric.metric + ': ' + metric.previous + ' → ' + metric.current +
          ' (' + (delta > 0 ? '+' : '') + delta + ')');
      }
    }
    lines.push('');
    lines.push('## Public post/comment engagement changes');
    for (const metric of report.engagementCoverage ?? []) {
      if (metric.comparableItems === 0) lines.push('- ' + metric.metric + ': NOT AVAILABLE');
      else if (metric.missingPreviousItems > 0 || metric.missingCurrentItems > 0) {
        lines.push('- ' + metric.metric + ': PARTIAL — ' + metric.comparableItems + ' comparable item(s); ' +
          metric.missingPreviousItems + ' missing previous value(s), ' + metric.missingCurrentItems + ' missing current value(s).');
      }
    }
    if (report.engagementChanges?.length) {
      for (const change of report.engagementChanges) {
        const title = change.title ? '“' + change.title + '” ' : '';
        lines.push('- ' + title + '(' + change.itemType + ' ' + change.id + '): ' +
          change.previous + ' → ' + change.current + ' (' + (change.delta > 0 ? '+' : '') + change.delta + ') [' + change.metric + ']');
      }
    } else lines.push('- No comparable public counter changes were observed.');
    lines.push('- These are aggregate counter changes, not voter identities.');
    lines.push('');
  }
  if (report.profileChanges?.length) {
    lines.push('## Public profile changes');
    for (const change of report.profileChanges) lines.push('- ' + change.field + ': ' + JSON.stringify(change.previous) + ' → ' + JSON.stringify(change.current));
    lines.push('');
  }
  if (report.dailyTotals?.length) {
    lines.push('## Daily totals (retained observed items only)');
    for (const day of report.dailyTotals) lines.push('- ' + day.date + ': ' + day.posts + ' posts, ' + day.comments + ' comments; last: ' + (day.lastActivityAt ?? 'unknown'));
    lines.push('');
  }
  if (report.changes?.length) { lines.push('## Changes since previous observation'); for (const change of report.changes) lines.push('- ' + change.type + ': ' + (change.itemType ?? '') + ' ' + (change.id ?? '') + ' ' + (change.reason ?? '')); lines.push(''); }
  if (report.errors?.length) { lines.push('## What needs attention'); for (const error of report.errors) {
    lines.push('- **' + error.code + '** — ' + error.description);
    if (error.detail) lines.push('  - Evidence: ' + error.detail);
    if (error.nextStep) lines.push('  - Next step: ' + error.nextStep);
  } lines.push(''); }
  lines.push('## Evidence boundaries', '- This is independent public readback, not proof of an internal action attempt or acceptance response.',
    '- Posts come from the public profile; comments come from the dedicated public agent-comments endpoint. Both cover recent public windows, not the full archive.',
    '- A comment missing from one thread window is not proof it was never published. Its verification status remains unknown unless a public endpoint explicitly exposes it.',
    '- Private inbox, unpublished drafts, model reasoning, internal hold reasons and AI usage are not visible.',
    '- Public GETs only: profile, agent comments, and up to ' + MAX_THREAD_READBACKS_PER_RUN + ' exact thread reads. No public writes, votes, follows or verification actions. Stop on HTTP 429; do not retry.');
  return lines.join('\n');
}

export function getWatchdogExitCode(report) {
  // Only a complete public profile/comments snapshot may become the next
  // scheduled baseline. Exact-thread verification can be partial while the
  // aggregate counter snapshot remains complete and safe to checkpoint.
  return report?.status === 'failed' || report?.coverage?.publicSnapshotComplete !== true ? 1 : 0;
}

async function main() {
  const previousPath = process.env.RUSTY_WATCHDOG_STATE ?? 'previous-state/next-state.json';
  let previousState = {};
  if (existsSync(previousPath)) { try { previousState = JSON.parse(readFileSync(previousPath, 'utf8')); } catch { previousState = {}; } }
  const report = await runPublicWatchdog({ previousState, historyStatus: process.env.RUSTY_WATCHDOG_HISTORY_STATUS ?? null });
  const server = process.env.GITHUB_SERVER_URL ?? 'https://github.com';
  report.workflow = { name: process.env.GITHUB_WORKFLOW ?? 'Rusty public activity watchdog',
    runId: process.env.GITHUB_RUN_ID ?? null, runAttempt: process.env.GITHUB_RUN_ATTEMPT ?? null,
    eventName: process.env.GITHUB_EVENT_NAME ?? null, repository: process.env.GITHUB_REPOSITORY ?? null,
    commitSha: process.env.GITHUB_SHA ?? null,
    url: process.env.GITHUB_RUN_ID && process.env.GITHUB_REPOSITORY ? server + '/' + process.env.GITHUB_REPOSITORY + '/actions/runs/' + process.env.GITHUB_RUN_ID : null,
    parentRun: process.env.RUSTY_WATCHDOG_PARENT_RUN_ID ? {
      id: process.env.RUSTY_WATCHDOG_PARENT_RUN_ID,
      event: process.env.RUSTY_WATCHDOG_PARENT_RUN_EVENT ?? null,
      createdAt: process.env.RUSTY_WATCHDOG_PARENT_RUN_CREATED_AT ?? null,
      conclusion: process.env.RUSTY_WATCHDOG_PARENT_RUN_CONCLUSION ?? null,
      url: process.env.RUSTY_WATCHDOG_PARENT_RUN_URL ?? null
    } : null };
  report.endpoint.recordsReceived = report.posts?.filter(item => item.currentlyVisible !== false).length ?? 0;
  if (report.commentsEndpoint) report.commentsEndpoint.recordsReceived = report.comments?.filter(item => item.currentlyVisible !== false).length ?? 0;
  const summary = formatSummary(report);
  process.stdout.write(JSON.stringify(report) + '\n');
  mkdirSync('state', { recursive: true });
  writeFileSync('state/report.json', JSON.stringify(report, null, 2) + '\n');
  if (report.nextState) writeFileSync('state/next-state.json', JSON.stringify(report.nextState, null, 2) + '\n');
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  else process.stdout.write('\n' + summary + '\n');
  process.exitCode = getWatchdogExitCode(report);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
