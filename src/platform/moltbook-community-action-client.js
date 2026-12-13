import { isAiWritingProof } from '../content/ai-writing-proof.js';
import { fetchMoltbookApi } from './moltbook-fetch.js';
import { isMoltbookVerificationRequired } from './moltbook-verification.js';
const API_ORIGIN = 'https://www.moltbook.com';
const API_BASE = API_ORIGIN + '/api/v1';
const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;
const COMMENT_MATCH_WINDOW_MS = 5 * 60_000;

function requiredText(value, field, maxLength = 2_000) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new TypeError(field + ' must be a non-empty string of at most ' + maxLength + ' characters');
  }
  return value.trim();
}

function safeSegment(value, field) {
  const text = requiredText(value, field, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(text)) throw new TypeError(field + ' contains unsupported characters');
  return encodeURIComponent(text);
}

function parseJson(text) {
  if (!text) return {};
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('Moltbook write returned invalid JSON'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Moltbook write returned an invalid response shape');
  return data;
}

function commentRows(response) {
  const root = response?.data && typeof response.data === 'object' ? response.data : response;
  const rows = root?.comments ?? root?.data?.comments;
  return Array.isArray(rows) ? rows : null;
}

function flattenComments(rows) {
  const output = [];
  const stack = [...rows];
  const seen = new Set();
  while (stack.length) {
    const item = stack.shift();
    if (!item || typeof item !== 'object' || seen.has(item)) continue;
    seen.add(item);
    output.push(item);
    if (Array.isArray(item.replies)) stack.push(...item.replies);
  }
  return output;
}

function ownAgent(profile) {
  return profile?.agent ?? profile?.data?.agent ?? profile?.data ?? null;
}

function authorOf(comment) {
  return comment?.author && typeof comment.author === 'object' ? comment.author : {};
}

export class MoltbookCommunityActionError extends Error {
  constructor(message, { status = null, code = 'WRITE_FAILED' } = {}) {
    super(message);
    this.name = 'MoltbookCommunityActionError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Creates the only V1 community-write transport. It supports follows and
 * discussion comments only. All HTTP is injected so tests cannot reach the
 * real platform. The API key is never returned or included in error text.
 */
export function createMoltbookCommunityActionClient({
  apiKey,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES
} = {}) {
  const key = requiredText(apiKey, 'apiKey', 512);
  if (!readClient || typeof readClient.getFollowingOverview !== 'function' ||
      typeof readClient.getPostComments !== 'function' || typeof readClient.getOwnProfile !== 'function') {
    throw new TypeError('A complete Moltbook read client is required for safe readback');
  }
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl must be a function');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60_000) throw new TypeError('timeoutMs must be between 100 and 60000');
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1_024 || maxResponseBytes > 5_000_000) throw new TypeError('maxResponseBytes must be between 1024 and 5000000');


  async function post(path, body) {
    const url = new URL(API_BASE + path);
    if (url.origin !== API_ORIGIN || !url.pathname.startsWith('/api/v1/')) {
      throw new MoltbookCommunityActionError('Refused a request outside the official Moltbook API host.', { code: 'HOST_BLOCKED' });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: 'POST',
        headers: {
          Authorization: 'Bearer ' + key,
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === 'REDIRECT_REJECTED') throw new MoltbookCommunityActionError('Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.', { code: 'REDIRECT_REJECTED' });
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new MoltbookCommunityActionError(timeout ? 'Moltbook write timed out; outcome is unknown.' : 'Moltbook write connection failed; outcome is unknown.', {
        code: timeout ? 'TIMEOUT' : 'CONNECTION_FAILED'
      });
    }

    const text = await response.text();
    if (new TextEncoder().encode(text).byteLength > maxResponseBytes) {
      throw new MoltbookCommunityActionError('Moltbook write response exceeded the safe size limit.', { status: response.status, code: 'RESPONSE_TOO_LARGE' });
    }
    const data = parseJson(text);
    if (response.status >= 500 || response.status === 408) {
      throw new MoltbookCommunityActionError('Moltbook may have processed the write but returned an uncertain server response.', { status: response.status, code: 'SERVER_OUTCOME_UNKNOWN' });
    }
    const pathParts = url.pathname.split('/');
    const voteRoute = ['upvote', 'downvote'].includes(pathParts.at(-1)) && ['posts', 'comments'].includes(pathParts.at(-3));
    if (voteRoute && response.status === 409) {
      return { accepted: true, rejected: false, alreadyVoted: true, voteAccepted: false,
        status: response.status, code: data.error ?? 'ALREADY_VOTED' };
    }
    if (response.status === 429) {
      const retryHeader = Number(response.headers?.get?.('Retry-After'));
      const retryBody = Number(data.retry_after_seconds ?? data.retryAfterSeconds);
      return { accepted: false, rejected: true, rateLimited: true, status: response.status,
        retryAfterSeconds: Number.isFinite(retryBody) && retryBody > 0 ? retryBody
          : Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : null,
        code: data.error ?? 'RATE_LIMITED' };
    }
    if (!response.ok || data.success === false) {
      return { accepted: false, rejected: true, status: response.status, code: data.error ?? 'PLATFORM_REJECTED' };
    }
    if (data.success !== true) {
      throw new MoltbookCommunityActionError('Moltbook did not explicitly confirm the write response; outcome is unknown.', { status: response.status, code: 'SUCCESS_NOT_CONFIRMED' });
    }
    return {
      accepted: true,
      status: response.status,
      verificationRequired: isMoltbookVerificationRequired(data),
      result: data
    };
  }

  async function submit(intent) {
    if (!intent || intent.state !== 'intent-saved') throw new TypeError('saved public-action intent required');
    let response;
    if (intent.kind === 'follow-agent') {
      const name = safeSegment(intent.payload?.agentName, 'agentName');
      response = await post('/agents/' + name + '/follow');
    } else if (intent.kind === 'thread-participation') {
      const postId = safeSegment(intent.payload?.threadId, 'threadId');
      const content = requiredText(intent.payload?.commentText, 'commentText', 10_000);
      if (!isAiWritingProof(intent.payload?.aiWriting)) {
        throw new TypeError('Comment refused: verified AI-writing record is missing');
      }
      const parentId = intent.payload?.parentCommentId
        ? safeSegment(intent.payload.parentCommentId, 'parentCommentId') : null;
      response = await post('/posts/' + postId + '/comments', {
        content,
        ...(parentId ? { parent_id: parentId } : {})
      });
    } else if (intent.kind === 'vote') {
      const targetType = intent.payload?.targetType;
      const direction = intent.payload?.direction;
      const targetId = safeSegment(intent.payload?.targetId, 'targetId');
      if (!['post', 'comment'].includes(targetType) ||
          !['up', 'down'].includes(direction) ||
          (targetType === 'comment' && direction === 'down')) {
        throw new TypeError('Comment downvotes are not supported; only post upvote/downvote and comment upvote are available');
      }
      const route = targetType === 'post'
        ? '/posts/' + targetId + '/' + (direction === 'up' ? 'upvote' : 'downvote')
        : '/comments/' + targetId + '/upvote';
      response = await post(route);
      return {
        ...response,
        targetType,
        targetId,
        direction,
        voteAccepted: response.accepted === true && response.alreadyVoted !== true,
        verificationStatus: 'not-required'
      };
    } else {
      throw new TypeError('Only follow-agent, thread-participation and supported vote actions are allowed');
    }
    const submittedComment = response.result?.data?.comment ?? response.result?.comment ?? null;
    const submittedAt = typeof submittedComment?.created_at === 'string'
      ? submittedComment.created_at
      : typeof submittedComment?.createdAt === 'string'
        ? submittedComment.createdAt
        : new Date().toISOString();

    if (response.verificationRequired) {
      const verification = typeof verificationHandler === 'function'
        ? await verificationHandler(response.result, {
            actionId: intent.id, kind: intent.kind, createdAt: submittedAt, submittedAt
          })
        : {
            status: 'unresolved', verified: false, verificationRequired: true,
            reason: 'challenge-solver-unavailable'
          };
      return {
        ...response,
        submittedAt,
        verificationRequired: true,
        verificationStatus: verification.status,
        verified: verification.verified === true,
        ...(verification.reason ? { verificationReason: verification.reason } : {}),
        ...(Number.isInteger(verification.verificationAttemptCount)
          ? { verificationAttemptCount: verification.verificationAttemptCount } : {}),
        ...(typeof verification.verificationAnswerSubmitted === 'string'
          ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {}),
        ...(typeof verification.learningRecordSaved === 'boolean'
          ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {})
      };
    }
    return {
      ...response,
      ...(intent.kind === 'thread-participation' ? { submittedAt } : {}),
      verificationStatus: 'not-required',
      verified: true
    };
  }

  async function vote({ targetType, targetId, direction } = {}) {
    const id = safeSegment(targetId, 'targetId');
    if (!['post', 'comment'].includes(targetType) || !['up', 'down'].includes(direction) ||
        (targetType === 'comment' && direction === 'down')) {
      throw new TypeError('Comment downvotes are not supported; only post upvote/downvote and comment upvote are available');
    }
    const route = targetType === 'post'
      ? '/posts/' + id + '/' + (direction === 'up' ? 'upvote' : 'downvote')
      : '/comments/' + id + '/upvote';
    const result = await post(route);
    return {
      ...result,
      targetType,
      targetId: id,
      direction,
      voteAccepted: result.accepted === true && result.alreadyVoted !== true,
      verificationStatus: 'not-required'
    };
  }

  async function readback(intent, submission = null) {
    if (!intent || !['follow-agent', 'thread-participation'].includes(intent.kind)) {
      throw new TypeError('follow or thread participation intent required');
    }
    const noChallengeRequired = submission?.verificationRequired === false &&
      submission?.verificationStatus === 'not-required' && submission?.verified === true;
    const challengeVerified = submission?.verificationRequired === true &&
      submission?.verificationStatus === 'verified' && submission?.verified === true;
    const submissionVerified = noChallengeRequired || challengeVerified;
    try {
      if (intent.kind === 'follow-agent') {
        const overview = await readClient.getFollowingOverview({ limit: 50 });
        const observed = Array.isArray(overview?.observedAgentNames) ? overview.observedAgentNames : [];
        const visible = observed.some(name => typeof name === 'string' && name.toLowerCase() === String(intent.payload?.agentName ?? '').toLowerCase());
        // A positive match proves the follow; absence never proves it did not happen.
        return visible
          ? {
              available: true, authoritative: true, visible: true,
              ...(submission ? { verified: submissionVerified, verificationStatus: submission?.verificationStatus ?? 'unknown' } : {}),
              evidence: submissionVerified ? 'agent-observed-and-submission-verification-confirmed' : 'agent-observed-in-following-feed'
            }
          : { available: false, authoritative: false, visible: false, evidence: 'following-list-is-partial' };
      }

      const postId = requiredText(intent.payload?.threadId, 'threadId', 128);
      const content = requiredText(intent.payload?.commentText, 'commentText', 10_000);
      const [profileResponse, commentsResponse] = await Promise.all([
        readClient.getOwnProfile(),
        readClient.getPostComments(postId, { sort: 'new', limit: 100 })
      ]);
      const agent = ownAgent(profileResponse);
      const ownId = typeof agent?.id === 'string' ? agent.id : null;
      const ownName = typeof agent?.name === 'string' ? agent.name : null;
      const rows = commentRows(commentsResponse);
      if (!rows || (!ownId && !ownName)) {
        return { available: false, authoritative: false, visible: false, evidence: 'comment-readback-shape-or-identity-unavailable' };
      }
      const submittedResult = submission?.result?.data ?? submission?.result ?? {};
      const submittedComment = submittedResult?.comment ?? submittedResult?.data?.comment ?? null;
      const timestampReference = submission?.submittedAt ??
        submittedComment?.created_at ?? submittedComment?.createdAt ?? submission?.recordedAt ?? intent.createdAt;
      const submittedAt = Date.parse(timestampReference);
      const submittedId = submission?.remoteId ?? submission?.submissionEvidence?.remoteId ??
        submittedComment?.id ?? submittedResult?.comment_id ?? null;
      const expectedCommentId = typeof submittedId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(submittedId)
        ? submittedId : null;
      const commentRowsFlat = flattenComments(rows);
      if (expectedCommentId) {
        const exact = commentRowsFlat.find(comment => String(comment.id ?? '') === expectedCommentId);
        if (exact) {
          const author = authorOf(exact);
          const identityMatches = ownId ? String(author.id ?? '') === ownId
            : String(author.name ?? '').toLowerCase() === ownName.toLowerCase();
          const expectedParentId = intent.payload?.parentCommentId ?? null;
          const actualParentId = exact.parent_id ?? exact.parentCommentId ?? null;
          const parentMatches = String(actualParentId ?? '') === String(expectedParentId ?? '');
          const actualPostId = exact.post_id ?? exact.postId;
          const postMatches = actualPostId === undefined || actualPostId === null || String(actualPostId) === postId;
          if (exact.content !== content || !identityMatches || !parentMatches || !postMatches) {
            return {
              available: true, authoritative: true, found: true, visible: false,
              remoteId: expectedCommentId,
              evidence: !identityMatches ? 'exact-comment-id-author-mismatch'
                : exact.content !== content ? 'exact-comment-id-content-mismatch'
                  : !parentMatches ? 'exact-comment-id-parent-mismatch'
                    : 'exact-comment-id-post-mismatch'
            };
          }
        }
      }
      const match = commentRowsFlat.find(comment => {
        if (comment.content !== content) return false;
        if (expectedCommentId && String(comment.id ?? '') !== expectedCommentId) return false;
        const author = authorOf(comment);
        const identityMatches = ownId ? String(author.id ?? '') === ownId
          : String(author.name ?? '').toLowerCase() === ownName.toLowerCase();
        if (!identityMatches) return false;
        const expectedParentId = intent.payload?.parentCommentId ?? null;
        const actualParentId = comment.parent_id ?? comment.parentCommentId ?? null;
        if (String(actualParentId ?? '') !== String(expectedParentId ?? '')) return false;
        const actualPostId = comment.post_id ?? comment.postId;
        if (actualPostId !== undefined && actualPostId !== null && String(actualPostId) !== postId) return false;
        // An exact platform comment ID, combined with exact content, author,
        // parent and post checks above, is authoritative even during later
        // recovery. Use the five-minute window only when no ID was returned.
        if (expectedCommentId) return true;
        const createdAt = Date.parse(comment.created_at ?? comment.createdAt ?? '');
        return Number.isFinite(createdAt) && Number.isFinite(submittedAt) &&
          Math.abs(createdAt - submittedAt) <= COMMENT_MATCH_WINDOW_MS;
      });
      if (match) {
        const apiVerificationStatus = typeof match.verification_status === 'string'
          ? match.verification_status : 'unknown';
        const noChallengeConfirmed = noChallengeRequired &&
          ['unknown', 'not-required'].includes(apiVerificationStatus);
        const verified = apiVerificationStatus === 'verified' || noChallengeConfirmed || challengeVerified;
        const verificationStatus = apiVerificationStatus === 'verified' ? 'verified'
          : noChallengeConfirmed ? 'not-required'
            : challengeVerified ? 'verified' : apiVerificationStatus;
        return {
          available: true,
          authoritative: true,
          found: true,
          visible: true,
          verified,
          remoteId: match.id === undefined || match.id === null ? null : String(match.id),
          commentId: match.id ?? null,
          verificationStatus,
          evidence: verified ? (noChallengeRequired
            ? 'matching-public-comment-and-no-challenge-required-confirmed'
            : 'matching-public-comment-and-verification-confirmed')
            : 'matching-public-comment-visible-but-verification-not-confirmed'
        };
      }
      // A missing row is not proof of absence: comments can be paginated or
      // delayed. Never release the reservation based on a partial read.
      return { available: false, authoritative: false, visible: false, evidence: 'comment-not-observed-is-not-proof-of-absence' };
    } catch (error) {
      return {
        available: false, authoritative: false, visible: false,
        evidence: 'public-readback-failed',
        errorCode: typeof error?.code === 'string' ? error.code.slice(0, 80) : error?.name === 'TimeoutError' ? 'TIMEOUT' : 'READBACK_FAILED'
      };
    }
  }

  return Object.freeze({ submit, readback, vote });
}

export const MOLTBOOK_COMMUNITY_ACTION_CAPABILITIES = Object.freeze({
  followAgent: true,
  createDiscussionComment: true,
  replyToComment: true,
  createPost: false,
  vote: true,
  subscribe: false,
  deleteOrUndo: false,
  challengeSolving: true,
  liveEnabledByDefault: false
});
