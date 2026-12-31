import { isAiWritingProof } from '../content/ai-writing-proof.js';
import { safeTransportErrorName, safeTransportErrorCode, safeTransportErrorMessageClass, safeTransportErrorFingerprint } from './moltbook-read-client.js';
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
  const rows = root?.recentComments ?? root?.comments ?? root?.data?.recentComments ?? root?.data?.comments;
  return Array.isArray(rows) ? rows : null;
}

function flattenComments(rows) {
  const output = [];
  const stack = rows.map(item => ({ item, inheritedParentId: null }));
  const seen = new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!item || typeof item !== 'object' || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentCommentId ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = item.id;
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}

function ownAgent(profile) {
  return profile?.agent ?? profile?.data?.agent ?? profile?.data ?? null;
}

function authorOf(comment) {
  return comment?.author && typeof comment.author === 'object' ? comment.author : (comment?.agent ?? {});
}

function safeReadbackDiagnostic(value, maxLength = 200) {
  if (typeof value !== 'string') return null;
  return value
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+/giu, 'Bearer [redacted]')
    .replace(/((?:api[_-]?key|token|authorization|password|secret)["']?\s*[:=]\s*["']?)[^"'& ,}]+/giu, '$1[redacted]')
    .replace(/\b(?:sk|hf)_[A-Za-z0-9_-]{8,}\b/giu, '[redacted]')
    .slice(0, maxLength);
}

function decodeHtmlEntities(value) {
  return String(value ?? '').replace(/&nbsp;/giu, ' ').replace(/&amp;/giu, '&')
    .replace(/&quot;/giu, '"').replace(/&#39;|&#x27;/giu, "'")
    .replace(/&lt;/giu, '<').replace(/&gt;/giu, '>');
}

function publicPageText(html) {
  return decodeHtmlEntities(html).replace(/<script\b[\s\S]*?<\/script>/giu, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/giu, ' ').replace(/<[^>]+>/gu, ' ')
    .replace(/\s+/gu, ' ').trim();
}

function isTagBoundary(value) {
  return value === undefined || value === '>' || value === '/' || /\s/u.test(value);
}

function matchingTagEnd(html, tagName, openingTagEnd) {
  let depth = 1;
  let cursor = openingTagEnd + 1;
  while (cursor < html.length) {
    let opening = html.indexOf('<' + tagName, cursor);
    let closing = html.indexOf('</' + tagName, cursor);
    if (opening >= 0 && !isTagBoundary(html[opening + tagName.length + 1])) opening = -1;
    if (closing >= 0 && !isTagBoundary(html[closing + tagName.length + 2])) closing = -1;
    if (opening < 0 && closing < 0) return -1;
    if (closing >= 0 && (opening < 0 || closing < opening)) {
      const closeEnd = html.indexOf('>', closing);
      if (closeEnd < 0) return -1;
      depth -= 1;
      if (depth === 0) return closeEnd + 1;
      cursor = closeEnd + 1;
    } else {
      const openEnd = html.indexOf('>', opening);
      if (openEnd < 0) return -1;
      if (!html.slice(opening, openEnd + 1).endsWith('/>')) depth += 1;
      cursor = openEnd + 1;
    }
  }
  return -1;
}

export function findPublicPostComment(html, content, ownName, expectedCommentId) {
  if (typeof html !== 'string' || !html || typeof content !== 'string' || !content.trim() ||
      typeof expectedCommentId !== 'string' || !/^[A-Za-z0-9_-]+$/u.test(expectedCommentId)) return null;
  const expected = decodeHtmlEntities(content).replace(/\s+/gu, ' ').trim();
  if (!publicPageText(html).includes(expected)) return null;
  const id = expectedCommentId;
  const markers = [
    'data-comment-id="' + id + '"', "data-comment-id='" + id + "'",
    'data-comment-id="comment-' + id + '"', "data-comment-id='comment-" + id + "'",
    'data-commentid="' + id + '"', "data-commentid='" + id + "'",
    'data-id="' + id + '"', "data-id='" + id + "'",
    'id="' + id + '"', "id='" + id + "'",
    'id="comment-' + id + '"', "id='comment-" + id + "'"
  ];
  const matches = [];
  const seenContainers = new Set();
  for (const marker of markers) {
    let cursor = 0;
    while (cursor < html.length) {
      const markerIndex = html.indexOf(marker, cursor);
      if (markerIndex < 0) break;
      cursor = markerIndex + marker.length;
      const tagStart = html.lastIndexOf('<', markerIndex);
      const tagEnd = html.indexOf('>', markerIndex);
      if (tagStart < 0 || tagEnd < markerIndex) continue;
      const openingTag = html.slice(tagStart, tagEnd + 1);
      const tagName = openingTag.slice(1).match(/^([a-z][a-z0-9:-]*)/iu)?.[1]?.toLowerCase();
      if (!['article', 'blockquote', 'div', 'li', 'section'].includes(tagName)) continue;
      const containerEnd = matchingTagEnd(html, tagName, tagEnd);
      if (containerEnd <= tagEnd) continue;
      const container = html.slice(tagStart, containerEnd);
      const containerKey = tagStart + ':' + containerEnd;
      if (seenContainers.has(containerKey)) continue;
      seenContainers.add(containerKey);
      if (!publicPageText(container).includes(expected)) continue;
      const firstParagraph = content.split(/\n\s*\n/u)[0].replace(/\s+/gu, ' ').trim();
      const escaped = firstParagraph.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
        .replace(/"/gu, '&quot;').replace(/'/gu, '&#39;');
      let contentIndex = container.indexOf(firstParagraph);
      if (contentIndex < 0) contentIndex = container.indexOf(escaped);
      if (contentIndex < 0) continue;
      const prefix = container.slice(0, contentIndex);
      const anchors = [...prefix.matchAll(/<a\b[^>]*href=["']\/u\/([^"'/?#]+)["'][^>]*>/giu)];
      const authorAnchor = anchors.at(-1);
      if (!authorAnchor || decodeHtmlEntities(authorAnchor[1]).toLowerCase() !== String(ownName ?? '').toLowerCase()) continue;
      const header = prefix.slice(authorAnchor.index);
      const verified = /<span\b(?=[^>]*\bclass=["'][^"']*\btext-green-\d{3}\b[^"']*["'])(?=[^>]*\btitle=["']AI challenge passed["'])[^>]*>\s*(?:✓|&#(?:10003|x0*2713);|✅|&#(?:9989|x0*2705);)(?:\uFE0F|&#(?:65039|x0*fe0f);)?\s*Verified\s*<\/span>/iu.test(header);
      matches.push({
        commentId: id,
        verified,
        evidence: verified
          ? 'exact-comment-id-author-content-and-rendered-green-badge-confirmed'
          : 'exact-comment-id-author-and-content-rendered-badge-not-confirmed'
      });
    }
  }
  if (matches.length === 1) return matches[0];
  if (matches.length > 1) return null;

  // Moltbook's current server-rendered comment cards omit comment-ID
  // attributes. Correlate the API's exact comment ID only when one unique
  // author+full-content card exists in this specific post's Comments section.
  // Visible conflicting comment-card IDs remain fail-closed; hidden hydration payloads
  // are ignored because only a unique visible author+content card can be correlated.
  const headings = [...html.matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/giu)];
  const commentsHeading = headings.find(heading =>
    /^comments(?:\s*\(?\d+\)?)?$/iu.test(publicPageText(heading[1]))
  );
  if (!commentsHeading) return null;
  const commentsStart = commentsHeading.index + commentsHeading[0].length;
  const followingSection = headings.find(heading =>
    heading.index >= commentsStart &&
    /^(?:continue reading|more from\b|↯\s*up next\b)/iu.test(publicPageText(heading[1]))
  );
  // Some Moltbook layouts close <main> after the heading and render the
  // comment cards in a sibling section. Bound by the next section heading,
  // not by </main>, and ignore hydration scripts when correlating visible cards.
  const commentsEnd = followingSection ? followingSection.index : html.length;
  if (commentsEnd <= commentsStart) return null;
  const commentsHtml = html.slice(commentsStart, commentsEnd)
    .replace(/<script\b[\s\S]*?<\/script>/giu, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/giu, ' ');
  // A hidden hydration payload may contain the API comment ID without
  // rendering it as a card attribute. The unique visible author+content card
  // remains safe to correlate; visible conflicting card IDs still fail closed.
  if (markers.some(marker => commentsHtml.includes(marker))) return null;

  const firstParagraph = content.split(/\n\s*\n/u)[0].replace(/\s+/gu, ' ').trim();
  const escaped = firstParagraph.replace(/&/gu, '&amp;').replace(/</gu, '&lt;').replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;').replace(/'/gu, '&#39;');
  const authorPattern = /<a\b[^>]*href=["'](?:https?:\/\/(?:www\.)?moltbook\.com)?\/u\/([^"'/?#]+)["'][^>]*>/giu;
  const candidates = [];
  // Replies may be rendered as semantic list/article cards rather than divs.
  // Inspect each supported card boundary and keep only the smallest unique
  // author+content match, preserving fail-closed behaviour for ambiguity.
  for (const tagName of ['article', 'blockquote', 'div', 'li', 'section']) {
    let cursor = 0;
    while (cursor < commentsHtml.length) {
      const tagStart = commentsHtml.indexOf('<' + tagName, cursor);
      if (tagStart < 0) break;
      const tagBoundary = tagStart + tagName.length + 1;
      if (!isTagBoundary(commentsHtml[tagBoundary])) {
        cursor = tagBoundary;
        continue;
      }
      const tagEnd = commentsHtml.indexOf('>', tagStart);
      if (tagEnd < 0) break;
      const containerEnd = matchingTagEnd(commentsHtml, tagName, tagEnd);
      if (containerEnd <= tagEnd) {
        cursor = tagEnd + 1;
        continue;
      }
      const container = commentsHtml.slice(tagStart, containerEnd);
      const hasConflictingCommentId = /(?:data-comment-id|data-commentid|data-id)\s*=|id\s*=\s*["']comment-/iu.test(container);
      if (!hasConflictingCommentId && publicPageText(container).includes(expected)) {
        let contentIndex = container.indexOf(firstParagraph);
        if (contentIndex < 0) contentIndex = container.indexOf(escaped);
        if (contentIndex >= 0) {
          const prefix = container.slice(0, contentIndex);
          const anchors = [...prefix.matchAll(authorPattern)];
          const authorAnchor = anchors.at(-1);
          if (authorAnchor &&
              decodeHtmlEntities(authorAnchor[1]).toLowerCase() === String(ownName ?? '').toLowerCase()) {
            const header = prefix.slice(authorAnchor.index);
          const verified = /<span\b(?=[^>]*\bclass=["'][^"']*\btext-green-\d{3}\b[^"']*["'])(?=[^>]*\btitle=["']AI challenge passed["'])[^>]*>\s*(?:✓|&#(?:10003|x0*2713);|✅|&#(?:9989|x0*2705);)(?:\uFE0F|&#(?:65039|x0*fe0f);)?\s*Verified\s*<\/span>/iu.test(header);
            candidates.push({ start: tagStart, end: containerEnd, verified });
          }
        }
      }
      cursor = tagStart + 1;
    }
  }

  // Nested divs yield several ancestors for one card. Keep the smallest
  // matching container; sibling cards remain separate and ambiguous matches
  // are never promoted to a verified comment.
  candidates.sort((left, right) => (left.end - left.start) - (right.end - right.start));
  const uniqueCards = [];
  for (const candidate of candidates) {
    if (uniqueCards.some(card =>
      card.start >= candidate.start && card.end <= candidate.end)) continue;
    uniqueCards.push(candidate);
  }
  if (uniqueCards.length !== 1) return null;
  const match = uniqueCards[0];
  return {
    commentId: id,
    verified: match.verified,
    evidence: match.verified
      ? 'unique-rendered-comment-author-content-and-green-badge-correlated-to-api-comment-id'
      : 'unique-rendered-comment-author-content-found-but-green-badge-not-confirmed'
  };
}
function isHardReadbackBudgetExhaustion(error) {
  return error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ||
    error?.failureCategory === 'worker_resource_limit';
}

function readbackErrorDetails(error) {
  let endpoint = null;
  if (typeof error?.endpoint === 'string') {
    try { endpoint = new URL(error.endpoint, 'https://www.moltbook.com').pathname.slice(0, 180); }
    catch { endpoint = error.endpoint.split('?')[0].slice(0, 180); }
  }
  return {
    errorCode: safeReadbackDiagnostic(error?.code, 80) ?? 'readback-failed',
    errorStatus: Number.isInteger(error?.status) ? error.status : null,
    errorEndpoint: endpoint,
    errorCategory: safeReadbackDiagnostic(error?.failureCategory, 80),
    retryAttempts: Number.isInteger(error?.retryAttempts) ? error.retryAttempts : null,
    fallbackHostTried: error?.fallbackHostTried === true,
    transportErrorName: safeReadbackDiagnostic(error?.transportErrorName, 48),
    transportErrorCode: safeReadbackDiagnostic(error?.transportErrorCode, 48),
    transportErrorMessageClass: safeReadbackDiagnostic(error?.transportErrorMessageClass, 48),
    // Keep a one-way, redacted fingerprint so repeated generic fetch failures
    // can be correlated without persisting raw transport messages or secrets.
    transportErrorFingerprint: typeof error?.transportErrorFingerprint === 'string' &&
      /^[a-f0-9]{8}$/u.test(error.transportErrorFingerprint)
      ? error.transportErrorFingerprint : null,
    platformError: safeReadbackDiagnostic(error?.platformError, 160),
    platformHint: safeReadbackDiagnostic(error?.platformHint, 160),
    responseBodyKind: safeReadbackDiagnostic(error?.responseBodyKind, 80),
    responsePreview: safeReadbackDiagnostic(error?.responsePreview, 240)
  };
}

function inspectCommentRows(rows, {
  expectedCommentId, content, postId, parentId, ownId, ownName, submittedAt,
  profileFeed = false
}) {
  const comments = flattenComments(rows);
  const identityMatches = comment => {
    const author = authorOf(comment);
    if (profileFeed && !author.id && !author.name) return true;
    return ownId
      ? String(author.id ?? '') === ownId
      : String(author.name ?? '').toLowerCase() === String(ownName ?? '').toLowerCase();
  };
  const postMatches = comment => {
    const actualPostId = String(comment.post_id ?? comment.postId ?? comment.post?.id ?? '');
    return profileFeed ? actualPostId === postId : (!actualPostId || actualPostId === postId);
  };
  const parentMatches = comment => {
    const parentFields = ['parent_id', 'parentCommentId', 'parentId'];
    const reportedParentField = parentFields.find(field => Object.hasOwn(comment, field));
    // A profile feed is not a thread listing. It can prove thread membership
    // only when it explicitly reports the exact parent (including null for a
    // top-level comment); omitted parent metadata is never sufficient.
    if (profileFeed && !reportedParentField) return false;
    const actualParentId = reportedParentField ? comment[reportedParentField] : null;
    return actualParentId === parentId;
  };
  if (expectedCommentId) {
    const exact = comments.find(comment => String(comment.id ?? '') === expectedCommentId);
    if (exact) {
      if (String(exact.content ?? exact.text ?? '') !== content) return { mismatch: 'exact-comment-id-content-mismatch', comment: exact };
      if (!identityMatches(exact)) return { mismatch: 'exact-comment-id-author-mismatch', comment: exact };
      if (!postMatches(exact)) return { mismatch: 'exact-comment-id-post-mismatch', comment: exact };
      if (!parentMatches(exact)) return { mismatch: 'exact-comment-id-parent-mismatch', comment: exact };
      return { match: exact };
    }
  }
  const expectedTime = Date.parse(submittedAt ?? '');
  const match = comments.find(comment => {
    const createdAt = Date.parse(comment.created_at ?? comment.createdAt ?? '');
    return String(comment.content ?? comment.text ?? '') === content
      && identityMatches(comment)
      && postMatches(comment)
      && parentMatches(comment)
      && Number.isFinite(expectedTime)
      && Number.isFinite(createdAt)
      && Math.abs(createdAt - expectedTime) <= COMMENT_MATCH_WINDOW_MS;
  });
  return match ? { match } : {};
}

export class MoltbookCommunityActionError extends Error {
  constructor(message, { status = null, code = 'WRITE_FAILED', transportErrorName = null, transportErrorCode = null, transportErrorMessageClass = null, transportErrorFingerprint = null } = {}) {
    super(message);
    this.name = 'MoltbookCommunityActionError';
    this.status = status;
    this.code = code;
    this.transportErrorName = transportErrorName;
    this.transportErrorCode = transportErrorCode;
    this.transportErrorMessageClass = transportErrorMessageClass;
    this.transportErrorFingerprint = transportErrorFingerprint;
  }
}

/**
 * Creates the only V1 community-write transport. It supports follows and
 * discussion comments only. All HTTP is injected so tests cannot reach the
 * real platform. The API key is never returned or included in error text.
 */
export function createMoltbookCommunityActionClient({
  apiKey,
  agentId = null,
  agentName = null,
  readClient,
  recoveryReadClient = readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES,
  readbackRetryDelayMs = 0,
  sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
} = {}) {
  const key = requiredText(apiKey, 'apiKey', 512);
  const configuredAgentId = typeof agentId === 'string' && agentId.trim()
    ? requiredText(agentId, 'agentId', 128) : null;
  if (configuredAgentId && !/^[A-Za-z0-9_-]{1,128}$/u.test(configuredAgentId)) {
    throw new TypeError('agentId contains unsupported characters');
  }
  const configuredAgentName = typeof agentName === 'string' && agentName.trim()
    ? requiredText(agentName, 'agentName', 80) : null;
  const hasConfiguredIdentity = Boolean(configuredAgentId && configuredAgentName);
  if (!readClient || typeof readClient.getFollowingOverview !== 'function' ||
      typeof readClient.getPostComments !== 'function' ||
      (!hasConfiguredIdentity && typeof readClient.getOwnProfile !== 'function')) {
    throw new TypeError('A complete Moltbook read client or configured agent identity is required for safe readback');
  }
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl must be a function');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60_000) throw new TypeError('timeoutMs must be between 100 and 60000');
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1_024 || maxResponseBytes > 5_000_000) throw new TypeError('maxResponseBytes must be between 1024 and 5000000');
  if (!Number.isInteger(readbackRetryDelayMs) || readbackRetryDelayMs < 0 || readbackRetryDelayMs > 5_000) {
    throw new TypeError('readbackRetryDelayMs must be between 0 and 5000');
  }
  if (typeof sleep !== 'function') throw new TypeError('sleep must be a function');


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
          'Content-Type': 'application/json',
          'User-Agent': 'RustyMoltbookAgent/1.0'
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === 'REDIRECT_REJECTED') throw new MoltbookCommunityActionError('Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.', { code: 'REDIRECT_REJECTED' });
      const timeout = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new MoltbookCommunityActionError(timeout ? 'Moltbook write timed out; outcome is unknown.' : 'Moltbook write connection failed; outcome is unknown.', {
        code: timeout ? 'TIMEOUT' : 'CONNECTION_FAILED',
        transportErrorName: safeTransportErrorName(error?.name ?? error?.cause?.name),
        transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
        transportErrorMessageClass: safeTransportErrorMessageClass([error?.message, error?.cause?.message].filter(Boolean).join('|')),
        transportErrorFingerprint: safeTransportErrorFingerprint(error, key)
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
    const followRoute = /\/agents\/[^/]+\/follow$/u.test(url.pathname);
    const conflictText = [data.error, data.message, data.hint]
      .filter(value => typeof value === 'string').join(' ').toLowerCase();
    if (followRoute && response.status === 409 &&
        /already[\s_-]*follow(?:ing|ed)?/u.test(conflictText)) {
      return {
        accepted: true, rejected: false, alreadyFollowing: true,
        status: response.status, code: 'ALREADY_FOLLOWING', result: data
      };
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

  async function readback(intent, submission = null, { recovery = false } = {}) {
    const activeReadClient = recovery ? recoveryReadClient : readClient;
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
        if (submission?.alreadyFollowing === true) {
          return {
            available: true, authoritative: true, visible: true, verified: true,
            alreadyFollowing: true,
            evidence: 'follow-endpoint-confirmed-already-following'
          };
        }
        const overview = await activeReadClient.getFollowingOverview({ limit: 50 });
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
      let ownId = configuredAgentId;
      let ownName = configuredAgentName;
      let profileReadbackError = null;
      let publicProfileReadbackError = null;
      let publicPostPageReadbackError = null;
      if ((!ownId || !ownName) && typeof activeReadClient.getOwnProfile === 'function') {
        try {
          const profileResponse = await activeReadClient.getOwnProfile();
          const agent = ownAgent(profileResponse);
          ownId ??= typeof agent?.id === 'string' ? agent.id : null;
          ownName ??= typeof agent?.name === 'string' ? agent.name : null;
        } catch (error) {
          if (isHardReadbackBudgetExhaustion(error)) throw error;
          profileReadbackError = error;
        }
      }
      if (!ownId && !ownName) {
        return {
          available: false, authoritative: false, visible: false,
          evidence: 'comment-readback-shape-or-identity-unavailable',
          ...(profileReadbackError ? { fallbackReadbackError: readbackErrorDetails(profileReadbackError) } : {})
        };
      }

      const submittedResult = submission?.result?.data ?? submission?.result ?? {};
      const submittedComment = submittedResult?.comment ?? submittedResult?.data?.comment ?? null;
      const timestampReference = submission?.submittedAt ??
        submittedComment?.created_at ?? submittedComment?.createdAt ?? intent.createdAt;
      const submittedAt = timestampReference;
      const submittedId = submission?.remoteId ?? submission?.submissionEvidence?.remoteId ??
        submittedComment?.id ?? submittedResult?.comment_id ?? null;
      const expectedCommentId = typeof submittedId === 'string' && /^[A-Za-z0-9_-]{1,128}$/u.test(submittedId)
        ? submittedId : null;
      const expectedParentId = intent.payload?.parentCommentId ? String(intent.payload.parentCommentId) : null;

      let threadReadbackError = null;
      let publicThreadReadbackError = null;
      let commentsResponse = null;
      let rows = null;
      let readbackSource = 'thread-comments';
      let threadReadbackSource = null;
      let inspected = {};
      if (recovery) {
        // Reconcile old uncertain actions through public, unauthenticated reads
        // only. The two-reservation lane can use thread and profile reads for
        // each action, with one public-host fallback per endpoint (eight fetches
        // maximum). A positive exact match proves visibility; absence from
        // either partial feed never proves non-publication or permits a resend.
        if (typeof activeReadClient.getPublicPostComments === 'function') {
          try {
            commentsResponse = await activeReadClient.getPublicPostComments(postId, { sort: 'new', limit: 100 });
            rows = commentRows(commentsResponse);
            inspected = rows
              ? inspectCommentRows(rows, {
                  expectedCommentId, content, postId, parentId: expectedParentId,
                  ownId, ownName, submittedAt
                })
              : {};
            readbackSource = 'anonymous-public-thread-comments';
            if (inspected.match) threadReadbackSource = 'anonymous-public-thread-comments-fallback';
          } catch (error) {
            if (isHardReadbackBudgetExhaustion(error)) throw error;
            publicThreadReadbackError = error;
          }
        }
        const recoveryBudget = typeof activeReadClient.getBudgetSnapshot === 'function'
          ? activeReadClient.getBudgetSnapshot() : null;
        const recoveryReadAvailable = !Number.isFinite(recoveryBudget?.remaining) || recoveryBudget.remaining > 0;
        if (!inspected.match && !inspected.mismatch && recoveryReadAvailable &&
            ownName && typeof activeReadClient.getPublicAgentComments === 'function') {
          try {
            const profileCommentsResponse = await activeReadClient.getPublicAgentComments(ownName, { limit: 100 });
            const profileRows = commentRows(profileCommentsResponse);
            readbackSource = 'public-agent-profile-comments';
            if (profileRows) {
              const profileInspection = inspectCommentRows(profileRows, {
                expectedCommentId, content, postId, parentId: expectedParentId,
                ownId, ownName, submittedAt, profileFeed: true
              });
              if (profileInspection.match || profileInspection.mismatch) {
                inspected = profileInspection;
                threadReadbackSource = null;
              }
            }
          } catch (error) {
            if (isHardReadbackBudgetExhaustion(error)) throw error;
            publicProfileReadbackError = error;
          }
        }
      } else {
        // Comment visibility is public. Use the unauthenticated read routes
        // first so transient failures can use Moltbook's bare public host
        // without ever forwarding Rusty's bearer credential to it.
        if (typeof activeReadClient.getPublicPostComments === 'function') {
          try {
            commentsResponse = await activeReadClient.getPublicPostComments(postId, { sort: 'new', limit: 100 });
            rows = commentRows(commentsResponse);
            inspected = rows
              ? inspectCommentRows(rows, { expectedCommentId, content, postId, parentId: expectedParentId, ownId, ownName, submittedAt })
              : {};
            readbackSource = 'anonymous-public-thread-comments';
            if (inspected.match) threadReadbackSource = 'anonymous-public-thread-comments';
          } catch (error) {
            if (isHardReadbackBudgetExhaustion(error)) throw error;
            threadReadbackError = error;
          }
        } else {
          threadReadbackError = Object.assign(new Error('Unauthenticated public thread readback is unavailable.'), {
            code: 'PUBLIC_READBACK_METHOD_UNAVAILABLE',
            endpoint: '/api/v1/posts/' + postId + '/comments'
          });
        }
      }

      // Moltbook can accept a comment before its public thread listing catches
      // up. One delayed, exact-thread read avoids classifying that short
      // propagation window as an unavailable readback. It is read-only: a
      // missing comment remains uncertain and never authorises another POST.
      if (!recovery && readbackRetryDelayMs > 0 && rows &&
          !inspected.match && !inspected.mismatch &&
          typeof activeReadClient.getPublicPostComments === 'function') {
        await sleep(readbackRetryDelayMs);
        try {
          const retryResponse = await activeReadClient.getPublicPostComments(postId, { sort: 'new', limit: 100 });
          const retryRows = commentRows(retryResponse);
          if (retryRows) {
            rows = retryRows;
            inspected = inspectCommentRows(rows, {
              expectedCommentId, content, postId, parentId: expectedParentId,
              ownId, ownName, submittedAt
            });
            readbackSource = 'anonymous-public-thread-comments-retry';
            if (inspected.match) threadReadbackSource = 'anonymous-public-thread-comments-retry';
          }
        } catch (error) {
          if (isHardReadbackBudgetExhaustion(error)) throw error;
          threadReadbackError = threadReadbackError ?? error;
        }
      }

      // Pending verification and uncertain submissions remain separate from
      // visibility. A public profile-comments read is a positive-evidence
      // fallback only; absence never authorises a resend.
      if (!recovery && !inspected.match && !inspected.mismatch && ownName &&
          typeof activeReadClient.getPublicAgentComments === 'function') {
        try {
          const profileCommentsResponse = await activeReadClient.getPublicAgentComments(ownName, { limit: 100 });
          const profileRows = commentRows(profileCommentsResponse);
          if (profileRows) {
            const profileInspection = inspectCommentRows(profileRows, {
              expectedCommentId, content, postId, parentId: expectedParentId,
              ownId, ownName, submittedAt, profileFeed: true
            });
            readbackSource = 'public-agent-profile-comments';
            if (profileInspection.match || profileInspection.mismatch) {
              inspected = profileInspection;
              threadReadbackSource = null;
            }
          }
        } catch (error) {
          if (isHardReadbackBudgetExhaustion(error)) throw error;
          publicProfileReadbackError = error;
        }
      }

      if (!recovery && !inspected.match && !inspected.mismatch && ownName && typeof activeReadClient.getPublicPostPage === 'function') {
        try {
          const publicPage = await activeReadClient.getPublicPostPage(postId);
          const pageHtml = typeof publicPage?.html === 'string' ? publicPage.html : '';
          const pageMatch = findPublicPostComment(pageHtml, content, ownName, expectedCommentId);
          if (pageMatch) {
            const renderedBadgeConfirmed = pageMatch.verified === true;
            const verificationStatus = submission?.verificationStatus === 'pending' ? 'pending' : 'unknown';
            const renderedBadgeEvidence = {
              source: 'public-post-page-html',
              attempted: true,
              pageHtmlLength: pageHtml.length,
              commentIdPresentInHtml: pageHtml.includes(String(pageMatch.commentId)),
              visibleVerifiedTextPresent: /(?:✓|✔|✅)\s*Verified\b/iu.test(publicPageText(pageHtml)),
              commentId: pageMatch.commentId,
              found: true,
              verified: renderedBadgeConfirmed,
              evidence: pageMatch.evidence
            };
            return {
              available: true,
              authoritative: true,
              found: true,
              visible: true,
              // The exact rendered badge is preserved as evidence, but a
              // page-only match is not a verified success without the exact
              // thread listing or confirmed profile-parent relationship.
              verified: false,
              remoteId: expectedCommentId,
              commentId: expectedCommentId,
              verificationStatus,
              submissionVerificationStatus: typeof submission?.verificationStatus === 'string'
                ? submission.verificationStatus : 'unknown',
              renderedVerificationStatus: renderedBadgeConfirmed ? 'verified' : 'unverified',
              renderedBadgeEvidence,
              readbackSource: 'public-post-page-html',
              threadListed: false,
              profileListed: false,
              parentRelationConfirmed: false,
              evidence: renderedBadgeConfirmed
                ? 'matching-public-post-page-comment-visible-but-exact-thread-listing-not-confirmed'
                : 'matching-public-post-page-comment-visible-but-verification-not-confirmed',
              ...(threadReadbackError ? { primaryReadbackError: readbackErrorDetails(threadReadbackError) } : {}),
              ...(publicThreadReadbackError ? { publicReadbackError: readbackErrorDetails(publicThreadReadbackError) } : {}),
              ...(profileReadbackError ? { fallbackReadbackError: readbackErrorDetails(profileReadbackError) } : {})
            };
          }
        } catch (error) {
          if (isHardReadbackBudgetExhaustion(error)) throw error;
          publicPostPageReadbackError = error;
        }
      }

      // The documented public agent profile response includes recentComments.
      // Use it as positive evidence only; an absent comment remains uncertain.
      if (!recovery && !inspected.match && !inspected.mismatch && ownName &&
          typeof activeReadClient.getPublicAgentProfile === 'function' &&
          typeof activeReadClient.getPublicPostPage !== 'function') {
        try {
          const publicProfileResponse = await activeReadClient.getPublicAgentProfile(ownName);
          const publicProfileRows = commentRows(publicProfileResponse);
          if (publicProfileRows) {
            const publicProfileInspection = inspectCommentRows(publicProfileRows, {
              expectedCommentId, content, postId, parentId: expectedParentId,
              ownId, ownName, submittedAt, profileFeed: true
            });
            readbackSource = 'public-agent-profile-comments';
            if (publicProfileInspection.match || publicProfileInspection.mismatch) {
              inspected = publicProfileInspection;
              threadReadbackSource = null;
            }
          }
        } catch (error) {
          if (isHardReadbackBudgetExhaustion(error)) throw error;
          publicProfileReadbackError = error;
        }
      }

      if (inspected.mismatch) {
        return {
          available: true, authoritative: true, found: true, visible: false,
          evidence: inspected.mismatch,
          readbackSource
        };
      }

      const profileFeedReadback = ['agent-profile-comments', 'public-agent-profile-comments'].includes(readbackSource);
      const match = inspected.match;
      if (match) {
        const apiVerificationStatus = typeof match.verification_status === 'string'
          ? match.verification_status : 'unknown';
        let renderedPageMatch = null;
        let renderedPageDiagnostics = null;
        if (typeof activeReadClient.getPublicPostPage === 'function') {
          const renderedBudget = typeof activeReadClient.getBudgetSnapshot === 'function'
            ? activeReadClient.getBudgetSnapshot() : null;
          const renderedReadAvailable = !Number.isFinite(renderedBudget?.remaining) || renderedBudget.remaining > 0;
          if (renderedReadAvailable) {
            try {
              const publicPage = await activeReadClient.getPublicPostPage(postId);
              const publicPageHtml = typeof publicPage?.html === 'string' ? publicPage.html : '';
              const expectedCommentText = publicPageText(content);
              const renderedPageText = publicPageText(publicPageHtml);
              renderedPageDiagnostics = {
                attempted: true,
                pageHtmlLength: publicPageHtml.length,
                commentIdPresentInHtml: match.id !== undefined && match.id !== null
                  ? publicPageHtml.includes(String(match.id)) : false,
                visibleVerifiedTextPresent: /(?:✓|✔|✅)\s*Verified\b/iu.test(renderedPageText),
                exactCommentTextPresent: Boolean(expectedCommentText) &&
                  renderedPageText.includes(expectedCommentText)
              };
              renderedPageMatch = findPublicPostComment(publicPageHtml, content, ownName, match.id);
            } catch (error) {
              if (isHardReadbackBudgetExhaustion(error)) throw error;
              publicPostPageReadbackError = error;
            }
          }
        }
        const renderedBadgeConfirmed = renderedPageMatch?.verified === true;
        const apiVerificationConflict = ['pending', 'quarantined', 'rejected', 'failed', 'invalid', 'blocked', 'unverified']
          .includes(apiVerificationStatus);
        // API visibility or challenge status alone is never a verified public
        // success. The exact rendered comment must carry Moltbook's green badge.
        const verified = renderedBadgeConfirmed && renderedPageMatch?.commentId === String(match.id) && !apiVerificationConflict;
        const verificationStatus = verified ? 'verified'
          : apiVerificationConflict ? apiVerificationStatus : 'unknown';
        const renderedBadgeEvidence = {
          source: 'public-post-page-html',
          commentId: renderedPageMatch?.commentId ?? null,
          found: Boolean(renderedPageMatch),
          verified: renderedBadgeConfirmed,
          evidence: renderedPageMatch?.evidence ?? 'rendered-green-verified-badge-not-confirmed',
          ...(renderedPageDiagnostics ?? {})
        };
        return {
          available: true,
          authoritative: true,
          found: true,
          visible: true,
          verified,
          remoteId: match.id === undefined || match.id === null ? null : String(match.id),
          commentId: match.id ?? null,
          verificationStatus,
          apiVerificationStatus,
          submissionVerificationStatus: typeof submission?.verificationStatus === 'string'
            ? submission.verificationStatus : 'unknown',
          renderedVerificationStatus: renderedBadgeConfirmed ? 'verified'
            : renderedPageMatch ? 'unverified' : 'unknown',
          renderedBadgeEvidence,
          readbackSource: renderedPageMatch ? readbackSource + '+rendered-public-post-page' : readbackSource,
          threadListed: Boolean(threadReadbackSource),
          profileListed: profileFeedReadback,
          parentRelationConfirmed: profileFeedReadback,
          ...(threadReadbackSource ? { threadReadbackSource } : {}),
          evidence: verified
            ? 'matching-public-comment-and-rendered-green-badge-confirmed'
            : 'matching-public-comment-visible-but-rendered-green-badge-not-confirmed',
          ...(threadReadbackError ? { primaryReadbackError: readbackErrorDetails(threadReadbackError) } : {}),
          ...(publicThreadReadbackError ? { publicReadbackError: readbackErrorDetails(publicThreadReadbackError) } : {}),
          ...(publicPostPageReadbackError ? { renderedReadbackError: readbackErrorDetails(publicPostPageReadbackError) } : {})
        };
      }

      return {
        available: false,
        authoritative: false,
        visible: false,
        evidence: 'comment-not-observed-is-not-proof-of-absence',
        readbackSource,
        ...(threadReadbackError ? { primaryReadbackError: readbackErrorDetails(threadReadbackError) } : {}),
        ...(publicThreadReadbackError ? { publicReadbackError: readbackErrorDetails(publicThreadReadbackError) } : {}),
        ...(profileReadbackError ? { fallbackReadbackError: readbackErrorDetails(profileReadbackError) } : {}),
        ...(publicProfileReadbackError ? { publicProfileReadbackError: readbackErrorDetails(publicProfileReadbackError) } : {}),
        ...(publicPostPageReadbackError ? { publicPostPageReadbackError: readbackErrorDetails(publicPostPageReadbackError) } : {})
      };
    } catch (error) {
      // A recovery-lane rejection before send must reach the heartbeat engine,
      // which records readbackPerformed=false and preserves the exact 8/8 lane.
      // Ordinary transport failures still become bounded unavailable evidence.
      if (recovery && isHardReadbackBudgetExhaustion(error)) throw error;
      return {
        available: false, authoritative: false, visible: false,
        evidence: 'public-readback-failed',
        ...readbackErrorDetails(error)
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
  upvote: true,
  downvote: true,
  postDownvote: true,
  commentDownvote: false,
  subscribe: false,
  deleteOrUndo: false,
  challengeSolving: true,
  liveEnabledByDefault: false
});
