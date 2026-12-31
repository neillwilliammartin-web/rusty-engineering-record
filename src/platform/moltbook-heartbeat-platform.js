import { isAiWritingProof } from '../content/ai-writing-proof.js';
import { fetchMoltbookApi } from './moltbook-fetch.js';
import { safeTransportErrorName, safeTransportErrorCode, safeTransportErrorMessageClass, safeTransportErrorFingerprint } from './moltbook-read-client.js';
import { isMoltbookVerificationRequired } from './moltbook-verification.js';
import { findPublicPostComment } from './moltbook-community-action-client.js';
const API_ORIGIN = 'https://www.moltbook.com';
const API_BASE = API_ORIGIN + '/api/v1';
const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;
const MATCH_WINDOW_MS = 5 * 60_000;
const MAX_PROFILE_FEED_ITEMS = 50;
const MAX_PUBLIC_COMMENT_READBACK_PAGES = 5;
const PUBLIC_COMMENT_READBACK_PAGE_SIZE = 100;
const MAX_RENDERED_PROFILE_POSTS = 20;
const MAX_PROFILE_ITEM_TEXT_LENGTH = 4_000;

function text(value, name, maxLength = 2_000) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + ' must be a non-empty string of at most ' + maxLength + ' characters');
  }
  return value.trim();
}

function safeSegment(value, name) {
  const item = text(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + ' contains unsupported characters');
  return encodeURIComponent(item);
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function verificationFailureCodes(result) {
  const raw = Array.isArray(result?.verificationAttempts)
    ? result.verificationAttempts.flatMap(attempt =>
      Array.isArray(attempt?.localCheckFailures) ? attempt.localCheckFailures : [])
    : [];
  return [...new Set(raw.filter(code =>
    typeof code === 'string' && /^[a-z0-9][a-z0-9_-]{0,63}$/u.test(code)))].slice(0, 8);
}

function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}

function platformErrorDiagnostics(error) {
  return {
    errorCode: error?.code ?? error?.name ?? 'unknown',
    errorStatus: Number.isInteger(error?.status) ? error.status : null,
    failureCategory: typeof error?.failureCategory === 'string' ? error.failureCategory : null,
    transportErrorName: typeof error?.transportErrorName === 'string' ? error.transportErrorName : null,
    transportErrorCode: typeof error?.transportErrorCode === 'string' ? error.transportErrorCode : null,
    transportErrorMessageClass: typeof error?.transportErrorMessageClass === 'string' ? error.transportErrorMessageClass : null,
    transportErrorFingerprint: typeof error?.transportErrorFingerprint === 'string' ? error.transportErrorFingerprint : null,
    errorEndpoint: typeof error?.endpoint === 'string' ? error.endpoint : null,
    platformError: typeof error?.platformError === 'string' ? error.platformError : null,
    platformHint: typeof error?.platformHint === 'string' ? error.platformHint : null,
    responseBodyKind: typeof error?.responseBodyKind === 'string' ? error.responseBodyKind : null,
    responsePreview: typeof error?.responsePreview === 'string' ? error.responsePreview : null
  };
}

function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}

function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ??
    item?.created_by?.name ?? item?.username ?? null;
}

function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}

function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}

function matchingDivBlock(html, openingIndex) {
  const token = /<\/?div\b[^>]*>/giu;
  token.lastIndex = openingIndex;
  let depth = 0;
  let match;
  while ((match = token.exec(html))) {
    if (/^<\/div/iu.test(match[0])) depth -= 1;
    else depth += 1;
    if (depth === 0) return html.slice(openingIndex, token.lastIndex);
  }
  return null;
}

function stripHtml(value) {
  return String(value ?? '')
    .replace(/<script\b[\s\S]*?<\/script>/giu, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/giu, ' ')
    .replace(/<[^>]+>/gu, ' ')
    .replace(/&nbsp;/giu, ' ')
    .replace(/&amp;/giu, '&')
    .replace(/&quot;/giu, '"')
    .replace(/&#39;|&apos;/giu, "'")
    .replace(/\s+/gu, ' ')
    .trim();
}

function publicProfileMetaContent(html, key) {
  for (const match of html.matchAll(/<meta\b[^>]*>/giu)) {
    const tag = match[0];
    const property = tag.match(/\bproperty\s*=\s*["']([^"']+)["']/iu)?.[1];
    const name = tag.match(/\bname\s*=\s*["']([^"']+)["']/iu)?.[1];
    if (property !== key && name !== key) continue;
    const content = tag.match(/\bcontent\s*=\s*["']([^"']*)["']/iu);
    return content?.[1] ?? null;
  }
  return null;
}

export function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== 'string' || html.length > 1_000_000 ||
      typeof expectedAgent !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: 'public-profile-html-unavailable' };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? '');
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, 'og:title') ?? '');
  const canonical = publicProfileMetaContent(html, 'og:url');
  let parsed;
  try { parsed = new URL(canonical); } catch {
    return { available: false, reason: 'public-profile-canonical-url-missing-or-invalid' };
  }
  const expectedPath = '/u/' + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === 'https:' &&
    ['moltbook.com', 'www.moltbook.com'].includes(parsed.hostname.toLowerCase()) &&
    parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = 'u/' + expectedAgent + ' | moltbook';
  if (title.toLowerCase() !== expectedTitle.toLowerCase() ||
      (openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase()) ||
      !validUrl) {
    return {
      available: false,
      reason: 'public-profile-identity-metadata-mismatch',
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: 'u/' + expectedAgent,
    publicUrl: 'https://www.moltbook.com' + expectedPath,
    canonicalUrl: parsed.href
  };
}

export function parseMoltbookPublicProfilePosts(html, expectedAgent) {
  if (typeof html !== 'string' || html.length > 1_000_000) {
    return { available: false, reason: 'rendered-profile-html-unavailable', posts: [] };
  }
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/iu);
  const headingName = stripHtml(heading?.[1] ?? '');
  // Prefer the expected rendered name when present. Some live page variants
  // instead render a generic/stale h1; in that case require matching canonical
  // URL + title metadata before accepting the page as Rusty's profile.
  const metadataIdentity = parseMoltbookPublicProfileIdentity(html, expectedAgent);
  let profileName;
  if (headingName === 'u/' + expectedAgent) {
    profileName = headingName;
  } else if (metadataIdentity.available) {
    profileName = metadataIdentity.profileName;
  } else {
    return {
      available: false,
      reason: headingName ? 'rendered-profile-identity-mismatch' :
        (metadataIdentity.reason ?? 'rendered-profile-identity-missing'),
      posts: []
    };
  }

  const tabs = /<button\b[^>]*>[\s\S]*?\bPosts(?:\s*<span\b[^>]*>\s*\(\s*\d+\s*\)\s*<\/span>)?[\s\S]*?<\/button>/giu;
  const postsTab = [...html.matchAll(tabs)].find(match => /\bPosts/iu.test(stripHtml(match[0])));
  if (!postsTab) {
    return { available: false, reason: 'rendered-profile-posts-tab-missing', posts: [] };
  }

  const listPattern = /<div\b[^>]*class=["'][^"']*\bspace-y-4\b[^"']*["'][^>]*>/giu;
  listPattern.lastIndex = postsTab.index + postsTab[0].length;
  const listOpening = listPattern.exec(html);
  if (!listOpening) {
    return { available: false, reason: 'rendered-profile-posts-list-missing', posts: [] };
  }
  const listBlock = matchingDivBlock(html, listOpening.index);
  if (!listBlock) {
    return { available: false, reason: 'rendered-profile-posts-list-incomplete', posts: [] };
  }

  const cards = [];
  const cardPattern = /<div\b[^>]*class=["'][^"']*\brelative\s+block\b[^"']*["'][^>]*>/giu;
  let cardMatch;
  while ((cardMatch = cardPattern.exec(listBlock)) && cards.length < MAX_RENDERED_PROFILE_POSTS) {
    const block = matchingDivBlock(listBlock, cardMatch.index);
    if (!block) break;
    const href = block.match(/href=["'](?:https:\/\/www\.moltbook\.com)?\/post\/([A-Za-z0-9_-]+)(?:[?#][^"']*)?["']/iu);
    if (href) {
      const titleMatch = block.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/iu);
      const verifiedBadge = /<span\b(?=[^>]*\bclass=["'][^"']*\btext-green-\d{3}\b[^"']*["'])(?=[^>]*\btitle=["']AI challenge passed["'])[^>]*>\s*(?:✓|✅|&#9989;)\s*Verified\s*<\/span>/iu.test(block);
      const postDateMatch = block.match(/(?:·|•)\s*([^<]{4,80})(?:<span|<\/div)/iu);
      const dateText = postDateMatch ? stripHtml(postDateMatch[1]) : null;
      const isoDate = dateText && /^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(?:\\.\\d{1,3})?Z$/u.test(dateText)
        ? Date.parse(dateText) : NaN;
      cards.push({
        id: href[1],
        title: stripHtml(titleMatch?.[1] ?? '').slice(0, 300) || null,
        createdAt: Number.isFinite(isoDate) ? new Date(isoDate).toISOString() : null,
        dateLabel: dateText,
        verificationStatus: verifiedBadge ? 'verified' : 'unverified',
        publiclyListed: true,
        publicUrl: API_ORIGIN + '/post/' + encodeURIComponent(href[1])
      });
    }
    cardPattern.lastIndex = Math.max(cardPattern.lastIndex, cardMatch.index + block.length);
  }

  return {
    available: true,
    profileName,
    profileUrl: API_ORIGIN + '/u/' + encodeURIComponent(expectedAgent),
    posts: cards,
    postsTabFound: true,
    evidence: 'visitor-visible-profile-posts-tab'
  };
}

function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === 'string' && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return 'verified';
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return 'unverified';
  return 'unknown';
}

function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === 'string' && expectedAgentId.trim().length > 0;
  // Once a stable ID is configured, display names are never allowed to override an ID mismatch.
  const authorConfirmed = hasExpectedAgentId
    ? Boolean(authorId && String(authorId) === String(expectedAgentId))
    : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === 'string' ? rawText : '';
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId = kind === 'post' ? (id ?? row.post_id ?? null) :
    (row.post_id ?? row.postId ?? row.post?.id ?? null);
  const publicUrl = postId && /^[A-Za-z0-9_-]+$/u.test(String(postId))
    ? API_ORIGIN + '/post/' + encodeURIComponent(String(postId)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? '');
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;

  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId === null ? null : String(postId),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null
      ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === 'string' ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === 'string'
      ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === 'string' ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === 'verified',
    profileListedAndVerified: verificationStatus === 'verified' && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: 'not-performed-by-profile-snapshot'
  };
}

function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}

function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}

function canSpendOptionalRead(client) {
  if (typeof client?.getBudgetSnapshot !== 'function') return true;
  const snapshot = client.getBudgetSnapshot();
  return !snapshot || !Number.isFinite(snapshot.remaining) || snapshot.remaining > 0;
}

function renderedProfileReadbackDiagnostic({ attempted = false, status = 'not-attempted',
  reason = null, html, posts, error } = {}) {
  return {
    attempted: attempted === true,
    status,
    reason: typeof reason === 'string' ? reason : null,
    htmlChars: typeof html === 'string' ? html.length : null,
    postsParsed: Array.isArray(posts) ? posts.length : null,
    errorCode: typeof error?.code === 'string' ? error.code : null,
    errorStatus: Number.isFinite(error?.status) ? error.status : null
  };
}

function rowsOf(response, key) {
  const root = rootData(response);
  // Moltbook has returned both comments and recentComments for comment feeds,
  // including under the profile agent object. Accept only known list fields.
  const keys = key === 'comments' ? ['comments', 'recentComments'] : [key];
  const candidates = [
    ...keys.map(name => root?.[name]),
    ...keys.map(name => root?.agent?.[name]),
    ...keys.map(name => root?.data?.[name]),
    ...keys.map(name => root?.data?.agent?.[name]),
    ...keys.map(name => response?.[name])
  ];
  return candidates.find(Array.isArray) ?? null;
}

function paginationOf(response) {
  const responseRoot = object(response);
  const data = responseRoot?.data;
  const root = object(data) ?? responseRoot;
  const pagination = object(root?.pagination) ?? object(responseRoot?.pagination) ?? {};
  const nextCursor = root?.next_cursor ?? root?.nextCursor ??
    pagination.next_cursor ?? pagination.nextCursor ??
    root?.meta?.next_cursor ?? root?.meta?.nextCursor ?? null;
  const hasMore = root?.has_more === true || root?.hasMore === true ||
    pagination.has_more === true || pagination.hasMore === true || Boolean(nextCursor);
  return {
    nextCursor: typeof nextCursor === 'string' && nextCursor.trim() ? nextCursor : null,
    hasMore
  };
}

function flattenComments(rows) {
  const output = [];
  const stack = rows.map(item => ({ item, inheritedParentId: null }));
  const seen = new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId
      ? { ...item, parent_id: effectiveParentId }
      : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}

function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? '');
  const intentMs = Date.parse(createdAt ?? '');
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) &&
    itemMs >= intentMs - 30_000 && itemMs <= intentMs + MATCH_WINDOW_MS;
}

function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}

function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}

export class MoltbookHeartbeatPlatformError extends Error {
  constructor(message, { status = null, code = 'PLATFORM_ERROR', endpoint = null, transportErrorName = null, transportErrorCode = null, transportErrorMessageClass = null, transportErrorFingerprint = null, notSent = false } = {}) {
    super(message);
    this.name = 'MoltbookHeartbeatPlatformError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
    this.transportErrorName = transportErrorName;
    this.transportErrorCode = transportErrorCode;
    this.transportErrorMessageClass = transportErrorMessageClass;
    this.transportErrorFingerprint = transportErrorFingerprint;
    this.notSent = notSent === true;
  }
}

export function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  readbackClient = readClient,
  readbackRecoveryClient = readbackClient,
  verificationHandler = null,
  loadPendingChallenge = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES
} = {}) {
  const key = text(apiKey, 'apiKey', 512);
  const expectedAgent = text(agentName, 'agentName', 80);
  const expectedAgentId = agentId === null ? null : text(agentId, 'agentId', 128);
  const authorMatches = (item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    const reportedName = authorName(item);
    const hasReportedName = typeof reportedName === 'string' && reportedName.trim().length > 0;
    if (expectedAgentId) {
      const stableIdMatches = authorId !== null && authorId !== undefined &&
        String(authorId) === expectedAgentId;
      // Some individual-post API responses expose the stable author ID but omit
      // the display name. Trust the exact configured ID only when no conflicting
      // name is supplied; never let a matching name override a wrong/missing ID.
      return stableIdMatches && (!hasReportedName || reportedName.trim() === expectedAgent);
    }
    return hasReportedName && reportedName.trim() === expectedAgent;
  };
  const submolt = text(defaultSubmolt, 'defaultSubmolt', 80);
  if (!readClient || typeof readClient.getOwnProfile !== 'function' ||
      typeof readClient.getPosts !== 'function' ||
      typeof readClient.getPost !== 'function' ||
      typeof readClient.getPostComments !== 'function') {
    throw new TypeError('A complete Moltbook read client is required');
  }
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl must be a function');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60_000) {
    throw new TypeError('timeoutMs must be between 100 and 60000');
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1_024 || maxResponseBytes > 5_000_000) {
    throw new TypeError('maxResponseBytes must be between 1024 and 5000000');
  }

  async function post(path, body) {
    const url = new URL(API_BASE + path);
    if (url.origin !== API_ORIGIN || !url.pathname.startsWith('/api/v1/')) {
      throw new MoltbookHeartbeatPlatformError('Request outside the official Moltbook API was refused.', {
        code: 'HOST_BLOCKED'
      });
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
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === 'REDIRECT_REJECTED') throw new MoltbookHeartbeatPlatformError('Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.', { code: 'REDIRECT_REJECTED' });
      const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? 'Moltbook write timed out; its result is unknown.' : 'Moltbook write connection failed; its result is unknown.',
        {
          code: timedOut ? 'TIMEOUT' : 'CONNECTION_FAILED',
          endpoint: url.pathname,
          transportErrorName: safeTransportErrorName(error?.name ?? error?.cause?.name),
          transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
          transportErrorMessageClass: safeTransportErrorMessageClass([error?.message, error?.cause?.message].filter(Boolean).join('|')),
          transportErrorFingerprint: safeTransportErrorFingerprint(error, key)
        }
      );
    }

    const length = Number(response.headers?.get?.('content-length'));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError('Moltbook write response was too large to check safely.', {
        code: 'RESPONSE_TOO_LARGE'
      });
    }
    let bodyText;
    try { bodyText = await response.text(); }
    catch {
      throw new MoltbookHeartbeatPlatformError('Moltbook write response could not be read; its result is unknown.', {
        code: 'RESPONSE_UNREADABLE'
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError('Moltbook write response was too large to check safely.', {
        code: 'RESPONSE_TOO_LARGE'
      });
    }
    let data;
    try { data = bodyText ? JSON.parse(bodyText) : {}; }
    catch {
      throw new MoltbookHeartbeatPlatformError('Moltbook write returned invalid JSON; its result is unknown.', {
        status: response.status,
        code: 'INVALID_JSON'
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError('Moltbook write returned an unexpected response shape.', {
        status: response.status,
        code: 'INVALID_RESPONSE'
      });
    }
    return { response, data };
  }

  async function readSourcePost(postId) {
    const id = text(postId, 'source post id', 128);
    const endpoint = '/api/v1/posts/' + safeSegment(id, 'source post id');
    if (typeof readClient?.getPost !== 'function') {
      throw new MoltbookHeartbeatPlatformError(
        'The source post could not be checked; the comment was not sent.',
        { code: 'SOURCE_POST_READ_UNAVAILABLE', endpoint, notSent: true }
      );
    }
    let response;
    try {
      response = await readClient.getPost(id);
    } catch (error) {
      const budgetExhausted = error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' &&
        error?.notSent === true;
      throw new MoltbookHeartbeatPlatformError(
        'The source post could not be checked; the comment was not sent.',
        {
          status: Number.isInteger(error?.status) ? error.status : null,
          code: budgetExhausted ? 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' : 'SOURCE_POST_READ_FAILED',
          endpoint: typeof error?.endpoint === 'string' ? error.endpoint : endpoint,
          transportErrorName: typeof error?.name === 'string' ? error.name : null,
          transportErrorCode: typeof error?.code === 'string' ? error.code : null,
          notSent: true
        }
      );
    }
    const root = rootData(response);
    const post = object(root?.post) ?? object(root?.data?.post) ?? root;
    const returnedId = idOf(post) ?? post?.post_id ?? post?.postId ?? null;
    const content = typeof post?.content === 'string' ? post.content.trim()
      : typeof post?.text === 'string' ? post.text.trim() : '';
    const success = response?.success ?? root?.success;
    if (success !== true || !post || String(returnedId ?? '') !== id || !content) {
      throw new MoltbookHeartbeatPlatformError(
        'The exact source post was not confirmed; the comment was not sent.',
        { code: 'SOURCE_POST_NOT_CONFIRMED', endpoint, notSent: true }
      );
    }
    return Object.freeze({ available: true, postId: id, contentLength: content.length });
  }

  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text(id, 'action id', 128);
    text(idempotencyKey, 'idempotencyKey', 256);
    if (!object(payload)) throw new TypeError('action payload must be an object');

    // The creation response is the only reliable source of the one-time
    // challenge code. If a worker restarted after capturing it, resume that
    // exact challenge rather than creating a duplicate public action.
    if (typeof loadPendingChallenge === 'function') {
      const pending = await loadPendingChallenge(actionId);
      if (pending && typeof pending.verificationCode === 'string' &&
          typeof pending.challengeText === 'string') {
        const responseData = {
          success: true,
          data: {
            verification: {
              verification_code: pending.verificationCode,
              challenge_text: pending.challengeText,
              expires_at: pending.expiresAt
            },
            ...(pending.contentId ? { post: { id: pending.contentId }, comment: { id: pending.contentId } } : {})
          }
        };
        const verification = typeof verificationHandler === 'function'
          ? await verificationHandler(responseData, {
              actionId, kind, createdAt: pending.createdAt ?? pending.capturedAt
            })
          : { status: 'unresolved', verified: false, verificationRequired: true,
              reason: 'challenge-solver-unavailable' };
        const failureCodes = verificationFailureCodes(verification);
        return {
          accepted: true,
          actionId,
          submittedAt: pending.createdAt ?? pending.capturedAt ?? new Date().toISOString(),
          remoteId: pending.contentId === null || pending.contentId === undefined
            ? null : String(pending.contentId),
          remoteKind: kind === 'post' ? 'post' : 'comment',
          verificationRequired: true,
          verificationStatus: verification.status,
          verified: verification.verified === true,
          published: verification.verified === true,
          resumedChallenge: true,
          ...(verification.reason ? { verificationReason: verification.reason } : {}),
          ...(Number.isInteger(verification.verificationAttemptCount)
            ? { verificationAttemptCount: verification.verificationAttemptCount } : {}),
          ...(failureCodes.length ? { verificationFailureCodes: failureCodes } : {}),
          answerSubmissionAttempted: verification.answerSubmissionAttempted === true,
          ...(typeof verification.verificationAnswerSubmitted === 'string'
            ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {})
        };
      }
    }

    let path;
    let body;
    if (kind === 'post') {
      const content = text(payload.text ?? payload.content, 'post content', 10_000);
      const postSubmolt = text(payload.submolt ?? submolt, 'post submolt', 80);
      const firstLine = content.split(/\r?\n/u).map(part => part.trim()).find(Boolean) ?? content;
      const boldHeading = firstLine.match(/^\*\*(.{3,180}?)\*\*(?:\s|$)/u)?.[1] ?? null;
      const fallbackTitle = (boldHeading ?? firstLine.split(/[.!?]/u).map(part => part.trim()).find(Boolean) ?? firstLine)
        .replace(/^#{1,6}\s*/u, '')
        .replace(/[*_\x60~]/gu, '')
        .replace(/\s+/gu, ' ')
        .trim()
        .slice(0, 300);
      const postTitle = text(payload.title ?? fallbackTitle, 'post title', 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...(typeof payload.url === 'string' && payload.url.trim() ? { url: text(payload.url, 'post URL', 2_000) } : {})
      };
      path = '/posts';
    } else if (kind === 'ordinary-comment' || kind === 'notification-reply') {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError('Comment refused: verified AI-writing record is missing');
      }
      const postId = safeSegment(payload.postId ?? sourceId, 'postId');
      const content = text(payload.text ?? payload.content, 'comment content', 10_000);
      if (kind === 'ordinary-comment') {
        // A new ordinary comment must confirm its exact source post before
        // the POST. Pending challenge resumes returned above, so they do not
        // repeat this source read; notification replies use their own lane.
        const sourceRead = await readSourcePost(postId);
        if (sourceRead?.available !== true || String(sourceRead.postId ?? '') !== postId ||
            !Number.isInteger(sourceRead.contentLength) || sourceRead.contentLength < 1) {
          throw new MoltbookHeartbeatPlatformError(
            'The exact source post could not be confirmed; the comment was not sent.',
            { code: 'SOURCE_POST_NOT_CONFIRMED', notSent: true }
          );
        }
      }
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...(parentCommentId ? { parent_id: safeSegment(parentCommentId, 'parentCommentId') } : {})
      };
      path = '/posts/' + postId + '/comments';
    } else {
      throw new TypeError('Unsupported Moltbook heartbeat action kind');
    }

    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0
        ? retrySeconds
        : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError('Moltbook returned a server error; the write result is unknown.', {
        status: result.response.status,
        code: 'SERVER_ERROR'
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === 'string' ? result.data.error : 'Moltbook rejected the action.'
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError('Moltbook did not clearly confirm that it accepted the action.', {
        status: result.response.status,
        code: 'ACCEPTANCE_UNCONFIRMED'
      });
    }
    const responseRoot = rootData(result.data);
    const responseItem = object(responseRoot?.comment) ?? object(responseRoot?.post) ??
      object(responseRoot?.data?.comment) ?? object(responseRoot?.data?.post) ?? responseRoot;
    const returnedCreatedAt = responseItem?.created_at ?? responseItem?.createdAt ??
      responseRoot?.created_at ?? responseRoot?.createdAt;
    const parsedCreatedAt = Date.parse(returnedCreatedAt ?? '');
    const submittedAt = Number.isFinite(parsedCreatedAt)
      ? new Date(parsedCreatedAt).toISOString()
      : new Date().toISOString();
    const verification = typeof verificationHandler === 'function'
      ? await verificationHandler(result.data, { actionId, kind, createdAt: submittedAt })
      : {
          status: challengeRequired ? 'unresolved' : 'not-required',
          verified: !challengeRequired,
          verificationRequired: challengeRequired,
          reason: challengeRequired ? 'challenge-solver-unavailable' : null
        };
    const failureCodes = verificationFailureCodes(verification);
    const remoteId = kind === 'post'
      ? responsePostId(result.data)
      : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      submittedAt,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === 'post' ? 'post' : 'comment',
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === 'not-required' || verification.verified === true,
      ...(verification.reason ? { verificationReason: verification.reason } : {}),
      ...(Number.isInteger(verification.verificationAttemptCount)
        ? { verificationAttemptCount: verification.verificationAttemptCount } : {}),
      ...(failureCodes.length ? { verificationFailureCodes: failureCodes } : {}),
      answerSubmissionAttempted: verification.answerSubmissionAttempted === true,
      ...(typeof verification.verificationAnswerSubmitted === 'string'
        ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {}),
      ...(verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {}),
      ...(typeof verification.learningRecordSaved === 'boolean'
        ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {})
    };
  }

  async function checkPublicProfile() {
    let agentStatus = null;
    let agentStatusError = null;
    let agentStatusReadbackStatus = 'deferred-until-profile-readback';
    let renderedProfileReadback = null;
    let publicReadBatchStarted = false;
    async function readAgentStatusIfAvailable() {
      if (typeof readClient.getAgentStatus !== 'function') {
        agentStatusReadbackStatus = 'capability-unavailable';
        return;
      }
      const latestCoreBudget = typeof readClient.getBudgetSnapshot === 'function'
        ? readClient.getBudgetSnapshot() : null;
      // The complete five-read profile-health allowance is isolated on the
      // core-read client; do not consume the immediate public-action reserve.
      const latestProfileReadsUsed = latestCoreBudget?.used ?? null;
      if (renderedProfileReadback?.attempted) {
        agentStatusReadbackStatus = 'skipped-rendered-profile-priority';
        return;
      }
      if (latestProfileReadsUsed !== null && latestProfileReadsUsed >= 5) {
        agentStatusReadbackStatus = 'skipped-profile-read-budget-exhausted';
        return;
      }
      try {
        const statusResponse = await readClient.getAgentStatus();
        const statusRoot = rootData(statusResponse);
        const rawStatus = statusRoot?.status ?? statusRoot?.agent?.status ?? null;
        agentStatus = {
          status: typeof rawStatus === 'string' ? rawStatus.slice(0, 48).toLowerCase() : null,
          claimed: rawStatus === 'claimed' ? true : rawStatus === 'pending_claim' ? false : null
        };
        agentStatusReadbackStatus = 'read';
      } catch (error) {
        agentStatusError = platformErrorDiagnostics(error);
        agentStatusReadbackStatus = 'failed';
      }
    }
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === 'string' ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: 'own-profile-response-had-no-agent-name' };
      if (ownName !== expectedAgent) {
        return { available: false, reason: 'profile-name-does-not-match-configured-rusty-account',
          expectedName: expectedAgent, actualName: ownName };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return { available: false,
          reason: ownId ? 'profile-id-does-not-match-configured-rusty-account' : 'own-profile-response-had-no-agent-id',
          expectedId: expectedAgentId, actualId: ownId === null ? null : String(ownId) };
      }
      if (typeof readClient.getPublicAgentProfile !== 'function' ||
          typeof readClient.getPublicPosts !== 'function' ||
          typeof readClient.getPublicAgentComments !== 'function') {
        return { available: false, reason: 'anonymous-public-profile-read-capabilities-incomplete' };
      }

      // Moltbook's public profile is a client-rendered page. A server-side
      // Worker fetch can legitimately receive only the app shell ("Loading...")
      // even while the public profile APIs return the live Posts and Comments
      // tabs. Use those author-filtered public endpoints as the source of truth;
      // rendered cards remain an optional extra cross-check when available.
      publicReadBatchStarted = true;
      const [publicResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getPublicAgentProfile(expectedAgent),
        readClient.getPublicPosts({ author: expectedAgent, sort: 'new', limit: 20 }),
        readClient.getPublicAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === 'string' ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return { available: false, reason: 'public-profile-name-does-not-match-configured-rusty-account',
          expectedName: expectedAgent, actualName: publicName };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return { available: false, reason: 'public-profile-id-does-not-match-configured-rusty-account',
          expectedId: expectedAgentId, actualId: publicId === null ? null : String(publicId) };
      }

      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: 'public-profile-post-or-comment-list-unavailable' };
      }

      let renderedProfile = null;
      // All profile-health reads, including the optional visitor-rendered Posts
      // tab, use the core-read pool. Keep the authoritative lane for fresh action proof.
      const coreBudget = typeof readClient.getBudgetSnapshot === 'function'
        ? readClient.getBudgetSnapshot() : null;
      const profileReadsUsed = coreBudget?.used ?? null;
      const optionalPageAllowed = profileReadsUsed === null || profileReadsUsed < 5;
      const pageCapabilityAvailable = typeof readClient.getPublicAgentProfilePage === 'function';
      renderedProfileReadback = renderedProfileReadbackDiagnostic({
        reason: !pageCapabilityAvailable
          ? 'profile-page-read-capability-unavailable'
          : (!postsRoot.posts.length
            ? 'no-public-posts-to-verify'
            : (!optionalPageAllowed ? 'optional-profile-page-read-budget-exhausted' : 'profile-page-read-not-attempted'))
      });
      if (postsRoot.posts.length > 0 && optionalPageAllowed && pageCapabilityAvailable) {
        try {
          const pageResponse = await readClient.getPublicAgentProfilePage(expectedAgent);
          const candidate = parseMoltbookPublicProfilePosts(pageResponse?.html, expectedAgent);
          renderedProfileReadback = renderedProfileReadbackDiagnostic({
            attempted: true,
            status: candidate.available ? 'parsed' : 'parse-rejected',
            reason: candidate.available ? null : candidate.reason ?? 'rendered-profile-parser-rejected-without-reason',
            html: pageResponse?.html,
            posts: candidate.posts
          });
          if (candidate.available) renderedProfile = candidate;
        } catch (error) {
          renderedProfileReadback = renderedProfileReadbackDiagnostic({
            attempted: true,
            status: 'fetch-failed',
            reason: 'profile-page-read-threw',
            error
          });
          // The public API lists remain authoritative; the diagnostic records why
          // the rendered cross-check was unavailable.
        }
      }

      await readAgentStatusIfAvailable();
      const renderedById = new Map((renderedProfile?.posts ?? []).map(item => [String(item.id), item]));
      const profileItem = (item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ??
          item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        // These endpoints are the same author-filtered lists backing the
        // public profile tabs. An omitted author inherits that server filter;
        // an explicit author must still match Rusty's stable account ID.
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listedInApi = Boolean(value.id && authorConfirmed);
        const renderedCard = kind === 'post' && value.id ? renderedById.get(String(value.id)) ?? null : null;
        const renderedTitleMatches = kind !== 'post' || !renderedCard?.title || !value.title || renderedCard.title === value.title;
        const renderedListed = kind === 'post' && renderedProfile
          ? Boolean(renderedCard && renderedTitleMatches) : null;
        const publiclyListed = kind === 'post'
          ? listedInApi && (renderedProfile ? renderedListed : true)
          : listedInApi;
        const renderedVerified = kind === 'post' && renderedProfile
          ? renderedCard?.verificationStatus === 'verified' : null;
        const verificationPassed = publiclyListed && status === 'verified' &&
          kind === 'post' && Boolean(renderedProfile) && renderedVerified === true;
        const effectiveVerificationStatus = verificationPassed ? 'verified'
          : status === 'pending' ? 'pending'
            : publiclyListed ? 'unverified' : 'unknown';
        return {
          ...value,
          authorConfirmed,
          verificationStatus: effectiveVerificationStatus,
          apiVerificationStatus: status,
          publiclyListed,
          renderedListed,
          renderedVerificationStatus: renderedCard?.verificationStatus ?? null,
          verificationPassed,
          profileListedAndVerified: verificationPassed,
          publicUrl: renderedCard?.publicUrl ?? value.publicUrl ??
            (value.id ? API_ORIGIN + '/post/' + encodeURIComponent(String(value.id)) : null),
          renderedTitle: renderedCard?.title ?? null,
          renderedCreatedAt: renderedCard?.createdAt ?? null
        };
      };

      const posts = postsRoot.posts.slice(0, MAX_RENDERED_PROFILE_POSTS)
        .map(item => profileItem(item, 'post'));
      const comments = commentsRoot.comments.slice(0, MAX_PROFILE_FEED_ITEMS)
        .map(item => profileItem(item, 'comment'));
      const latest = items => items.reduce((best, item) => {
        const at = Date.parse(item.createdAt ?? '');
        return Number.isFinite(at) && (!best || at > best.timestamp)
          ? { id: item.id, at: new Date(at).toISOString(), timestamp: at } : best;
      }, null);
      const latestPost = latest(posts.filter(item => item.authorConfirmed && item.publiclyListed));
      const latestComment = latest(comments.filter(item => item.authorConfirmed));
      const publicProfileUrl = API_ORIGIN + '/u/' + encodeURIComponent(expectedAgent);
      return {
        available: true,
        profile: { name: publicName, id: publicId === null ? null : String(publicId), publicUrl: publicProfileUrl },
        publicFeed: {
          source: renderedProfile ? 'anonymous-rendered-public-profile-posts-tab-and-api' : 'anonymous-public-profile-api-posts-and-comments',
          checkedAt: new Date().toISOString(),
          publicProfileUrl,
          recentPosts: posts.filter(item => item.publiclyListed).length,
          recentComments: comments.filter(item => item.publiclyListed).length,
          commentsReturnedByProfile: commentsRoot.comments.length,
          postsReturnedByApiProfile: postsRoot.posts.length,
          postsReturnedByPublicProfileList: postsRoot.posts.length,
          postsReturnedByRenderedProfile: renderedProfile ? renderedProfile.posts.length : null,
          renderedProfileReadback,
          postsNotListedOnRenderedProfile: renderedProfile
            ? posts.filter(item => item.id && !item.renderedListed).map(item => item.id) : null,
          postsWithoutVisibleVerifiedMark: posts.filter(item => item.publiclyListed && !item.verificationPassed).map(item => item.id),
          postsSnapshotLimited: postsRoot.posts.length >= MAX_RENDERED_PROFILE_POSTS ||
            Boolean(renderedProfile && renderedProfile.posts.length >= MAX_RENDERED_PROFILE_POSTS),
          commentsSnapshotLimited: commentsRoot.comments.length >= MAX_PROFILE_FEED_ITEMS,
          posts,
          comments,
          postsWithVerifiedStatus: posts.filter(item => item.publiclyListed && item.verificationPassed).length,
          commentsWithVerifiedStatus: comments.filter(item => item.profileListedAndVerified).length,
          postsVerifiedForRusty: posts.filter(item => item.profileListedAndVerified).length,
          commentsVerifiedForRusty: comments.filter(item => item.profileListedAndVerified).length,
          latestPostId: latestPost?.id ?? null,
          latestPostAt: latestPost?.at ?? null,
          latestCommentId: latestComment?.id ?? null,
          latestCommentAt: latestComment?.at ?? null
        },
        verified: true,
        agentStatus,
        agentStatusError,
        agentStatusReadbackStatus,
        accountState: agentStatus?.status === 'pending_claim' ? 'unclaimed' :
          agentStatus?.status === 'claimed' ? 'claimed' : 'unknown'
      };
    } catch (error) {
      if (agentStatusReadbackStatus === 'deferred-until-profile-readback') {
        if (publicReadBatchStarted) {
          agentStatusReadbackStatus = 'skipped-after-public-read-failure';
        } else {
          await readAgentStatusIfAvailable();
        }
      }
      return {
        available: false,
        reason: error?.code === 'RATE_LIMITED' ? 'profile-check-rate-limited' : 'public-profile-check-failed',
        ...platformErrorDiagnostics(error),
        agentStatus,
        agentStatusError,
        agentStatusReadbackStatus,
        accountState: agentStatus?.status === 'pending_claim' ? 'unclaimed' :
          agentStatus?.status === 'claimed' ? 'claimed' : 'unknown'
      };
    }
  }

  async function readPostById(postId, client = readbackClient) {
    if (typeof client.getPublicPost !== 'function') {
      return { available: false, visible: false, evidence: 'anonymous-public-individual-post-read-not-supported', readbackSource: 'anonymous-public-individual-post-api' };
    }
    let response;
    try {
      response = await client.getPublicPost(postId);
    } catch (error) {
      // Preserve a local before-send budget rejection so a readback that never
      // reached Moltbook is not charged again by the Workflow envelope.
      if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true) {
        throw error;
      }
      return { available: false, visible: false, evidence: 'anonymous-public-individual-post-read-failed',
        readbackSource: 'anonymous-public-individual-post-api', readbackError: platformErrorDiagnostics(error) };
    }
    const post = postRow(response);
    const returnedId = idOf(post) ?? post?.post_id;
    if (!post || !returnedId) {
      return { available: false, visible: false, evidence: 'anonymous-public-individual-post-record-missing', readbackSource: 'anonymous-public-individual-post-api' };
    }
    if (String(returnedId) !== String(postId)) {
      return { available: true, visible: false, evidence: 'anonymous-public-individual-post-id-mismatch', post, readbackSource: 'anonymous-public-individual-post-api' };
    }
    return { available: true, post, readbackSource: 'anonymous-public-individual-post-api' };
  }
  async function readProfileRecentPosts(client = readbackClient) {
    if (typeof client.getPublicAgentProfile !== 'function' ||
        typeof client.getPublicPosts !== 'function') {
      return { available: false, posts: null, evidence: 'anonymous-public-profile-read-capabilities-incomplete' };
    }
    const [response, listResponse] = await Promise.all([
      client.getPublicAgentProfile(expectedAgent),
      client.getPublicPosts({ author: expectedAgent, sort: 'new', limit: 20 })
    ]);
    const root = rootData(response);
    const profileAgent = object(root?.agent) ?? object(root?.profile) ?? root;
    if (!profileAgent || String(profileAgent.name ?? '') !== expectedAgent ||
        (expectedAgentId && String(profileAgent.id ?? profileAgent.agent_id ?? '') !== expectedAgentId)) {
      return { available: false, posts: null, evidence: 'anonymous-public-profile-identity-mismatch' };
    }
    const listRoot = rootData(listResponse);
    if (!Array.isArray(listRoot?.posts)) {
      return { available: false, posts: null, evidence: 'anonymous-public-profile-post-list-unavailable' };
    }

    let renderedProfile = null;
    const profilePageCapabilityAvailable = typeof client.getPublicAgentProfilePage === 'function';
    const optionalPageReadAllowed = profilePageCapabilityAvailable && canSpendOptionalRead(client);
    let renderedProfileReadback = renderedProfileReadbackDiagnostic({
      reason: !profilePageCapabilityAvailable
        ? 'profile-page-read-capability-unavailable'
        : (!optionalPageReadAllowed ? 'optional-profile-page-read-budget-exhausted' : 'profile-page-read-not-attempted')
    });
    if (optionalPageReadAllowed) {
      try {
        const page = await client.getPublicAgentProfilePage(expectedAgent);
        const candidate = parseMoltbookPublicProfilePosts(page?.html, expectedAgent);
        renderedProfileReadback = renderedProfileReadbackDiagnostic({
          attempted: true,
          status: candidate.available ? 'parsed' : 'parse-rejected',
          reason: candidate.available ? null : candidate.reason ?? 'rendered-profile-parser-rejected-without-reason',
          html: page?.html,
          posts: candidate.posts
        });
        if (candidate.available) renderedProfile = candidate;
      } catch (error) {
        renderedProfileReadback = renderedProfileReadbackDiagnostic({
          attempted: true,
          status: 'fetch-failed',
          reason: 'profile-page-read-threw',
          error
        });
        // The anonymous API remains authoritative; keep the safe failure reason.
      }
    }
    return {
      available: true,
      posts: listRoot.posts,
      rendered: Boolean(renderedProfile),
      renderedPosts: renderedProfile?.posts ?? null,
      renderedProfileReadback,
      source: renderedProfile ? 'anonymous-rendered-public-profile-posts-tab-and-api' : 'anonymous-public-profile-api-only',
      profileUrl: API_ORIGIN + '/u/' + encodeURIComponent(expectedAgent),
      apiPosts: listRoot.posts
    };
  }
  async function verifyProfilePost(postId, intent, client = readbackClient) {
    // The individual post endpoint is the authoritative readback when a
    // submission response supplied its remote ID. Profile tabs are bounded
    // and can lag; absence from that list must not turn a visible post into
    // an uncertain action or invite a duplicate submission.
    const result = await readPostById(String(postId), client);
    if (!result.available) {
      return { ...result, verificationStatus: 'unknown' };
    }
    const post = result.post;
    const postIdMatches = String(idOf(post) ?? post?.post_id ?? '') === String(postId);
    const contentMatches = contentOf(post) === (intent.payload?.text ?? intent.payload?.content);
    const titleMatches = !intent.payload?.title || post?.title === intent.payload.title;
    const authorIsCorrect = authorMatches(post);
    const timeMatches = matchesTimestamp(post, intent.createdAt);
    const notDeleted = post?.is_deleted !== true && post?.deleted_at == null;
    const notSpam = post?.is_spam !== true;
    const mismatchFields = [
      ...(!postIdMatches ? ['id'] : []),
      ...(!contentMatches ? ['content'] : []),
      ...(!titleMatches ? ['title'] : []),
      ...(!authorIsCorrect ? ['author'] : []),
      ...(!timeMatches ? ['timestamp'] : []),
      ...(!notDeleted ? ['deleted'] : []),
      ...(!notSpam ? ['spam'] : [])
    ];
    const visible = mismatchFields.length === 0;
    if (!visible) {
      return {
        available: true, visible: false, verified: false, remoteId: String(postId),
        verificationStatus: verificationStatusOf(post), mismatchFields,
        evidence: 'individual-post-id-content-author-time-or-state-mismatch',
        readbackSource: result.readbackSource
      };
    }

    // Decision 032: an exact individual post can be reachable by direct URL while
    // still absent from Rusty's author-filtered Posts list. Preserve that distinction:
    // it is individually visible, but it is not profile-listed or a verified success.
    // If Moltbook returns rendered Posts cards, the exact card must also match. When
    // the page is only an app shell, the author-filtered API list is the explicit fallback.
    let profile = null;
    try { profile = await readProfileRecentPosts(client); } catch { profile = null; }
    const listed = profile?.available && Array.isArray(profile.posts)
      ? profile.posts.filter(item => String(idOf(item) ?? item?.id ?? '') === String(postId))
      : [];
    const profileListed = listed.length === 1;
    const profileVerificationStatus = profileListed ? verificationStatusOf(listed[0]) : 'unknown';
    let renderedCard = null;
    if (profileListed && profile?.rendered) {
      const renderedMatches = (profile.renderedPosts ?? []).filter(item => String(item.id ?? '') === String(postId));
      if (renderedMatches.length === 1) renderedCard = renderedMatches[0];
    }
    const renderedListed = profile?.rendered ? Boolean(renderedCard) : null;

    const apiVerificationStatus = verificationStatusOf(post);
    const renderedVerificationStatus = renderedCard?.verificationStatus ?? 'unknown';
    const corroboratingStatuses = [profileVerificationStatus, renderedVerificationStatus]
      .filter(status => status !== 'unknown');
    const statusEvidence = [...corroboratingStatuses, apiVerificationStatus];
    const hardNegativeStatus = statusEvidence.find(status => ['quarantined', 'rejected', 'failed', 'invalid', 'blocked'].includes(status));
    // A live pending challenge is more informative than the rendered card's
    // generic absence of a green badge; preserve it as pending, not unverified.
    const pendingStatus = statusEvidence.includes('pending') ? 'pending' : null;
    const unverifiedStatus = statusEvidence.includes('unverified') ? 'unverified' : null;
    const conflictingStatus = hardNegativeStatus ?? pendingStatus ?? unverifiedStatus ??
      corroboratingStatuses.find(status => status !== 'verified');
    // API visibility is not a verified public success. The exact post must be
    // listed on the visitor-rendered Posts tab and its rendered card must show
    // Moltbook's green Verified badge; an app-shell/API-only fallback stays held.
    const listingConfirmed = profileListed && profile?.rendered === true && renderedListed === true;
    const allVerificationSourcesGreen = listingConfirmed &&
      profileVerificationStatus === 'verified' &&
      apiVerificationStatus === 'verified' &&
      renderedVerificationStatus === 'verified' &&
      !conflictingStatus;
    const verified = allVerificationSourcesGreen;
    const verificationStatus = hardNegativeStatus ?? pendingStatus ?? unverifiedStatus ??
      (allVerificationSourcesGreen ? 'verified' : 'unknown');
    return {
      available: true,
      visible: true,
      verified,
      remoteId: String(postId),
      verificationStatus,
      profileVerificationStatus,
      apiVerificationStatus,
      renderedVerificationStatus: renderedCard?.verificationStatus ?? null,
      renderedBadgeEvidence: {
        source: 'public-profile-posts-tab-html',
        found: Boolean(renderedCard),
        verified: renderedCard?.verificationStatus === 'verified',
        evidence: renderedCard?.verificationStatus === 'verified'
          ? 'exact-rendered-profile-post-card-green-badge-confirmed'
          : 'exact-rendered-profile-post-card-green-badge-not-confirmed'
      },
      profileListed,
      renderedListed,
      profileReadbackSource: profile?.source ?? 'public-profile-unavailable',
      renderedProfileReadback: profile?.renderedProfileReadback ?? null,
      readbackSource: result.readbackSource,
      evidence: verified
        ? (profile?.rendered
          ? 'individual-post-public-profile-list-and-rendered-card-confirmed'
          : 'individual-post-and-public-profile-api-list-confirmed')
        : (verificationStatus === 'pending'
          ? 'individual-post-visible-but-verification-pending'
          : (!profileListed
            ? 'individual-post-visible-but-not-profile-listed'
            : (!profile?.rendered
              ? 'individual-post-visible-but-rendered-profile-badge-not-confirmed'
              : (renderedListed === false
                ? 'individual-post-visible-but-missing-from-rendered-profile'
                : 'individual-post-visible-but-rendered-green-badge-not-confirmed'))))
    };
  }

  async function readPostByContent(intent, client = readbackClient) {
    const expectedText = intent.payload?.text ?? intent.payload?.content ?? intent.payload?.commentText;
    const expectedTitle = intent.payload?.title ?? intent.payload?.postTitle ?? null;
    const profile = await readProfileRecentPosts(client);
    if (!profile.available) {
      return { available: false, visible: false, verificationStatus: 'unknown', evidence: profile.evidence };
    }
    const apiPosts = Array.isArray(profile.apiPosts) ? profile.apiPosts : [];
    const matches = apiPosts.filter((item) => {
      const preview = item.content_preview ?? item.contentPreview ?? '';
      const previewMatches = typeof preview === 'string' && preview.length >= 24 &&
        expectedText.startsWith(preview.replace(/[.…]+$/u, ''));
      const titleMatches = !expectedTitle || item.title === expectedTitle;
      return previewMatches && titleMatches && authorMatches(item) &&
        matchesTimestamp(item, intent.createdAt);
    });
    if (matches.length !== 1) {
      return {
        available: true,
        visible: false,
        verificationStatus: 'unknown',
        evidence: matches.length > 1
          ? 'more-than-one-matching-anonymous-public-profile-post'
          : 'post-not-listed-on-anonymous-public-agent-profile'
      };
    }
    const remoteId = idOf(matches[0]);
    if (!remoteId) {
      return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'anonymous-public-profile-post-has-no-id' };
    }
    return verifyProfilePost(String(remoteId), intent, client);
  }
  async function readRenderedCommentEvidence(postId, commentId, commentText, client = readbackClient) {
    if (typeof client.getPublicPostPage !== 'function' || !canSpendOptionalRead(client)) {
      return { available: false, found: false, verified: false,
        evidence: 'rendered-public-post-page-read-unavailable' };
    }
    try {
      const page = await client.getPublicPostPage(postId);
      const match = findPublicPostComment(page?.html, commentText, expectedAgent, String(commentId ?? ''));
      return {
        available: true,
        found: Boolean(match),
        verified: match?.verified === true && match?.commentId === String(commentId ?? ''),
        commentId: match?.commentId ?? null,
        evidence: match?.evidence ?? 'rendered-comment-or-green-badge-not-found'
      };
    } catch (error) {
      if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ||
          error?.failureCategory === 'worker_resource_limit') throw error;
      return { available: false, found: false, verified: false,
        evidence: 'rendered-public-post-page-read-failed' };
    }
  }

  async function readComment(intent, submission = null, client = readbackClient) {
    const expectedPostId = intent.payload?.postId ?? intent.payload?.post_id ?? intent.payload?.threadId ?? intent.sourceId;
    if (typeof expectedPostId !== 'string' || !/^[A-Za-z0-9_-]+$/u.test(expectedPostId)) {
      return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'comment-post-id-missing-or-invalid' };
    }
    if (typeof client.getPublicPostComments !== 'function') {
      return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'anonymous-public-thread-comment-read-not-supported' };
    }

    const expectedText = intent.payload?.text ?? intent.payload?.content ?? intent.payload?.commentText;
    const expectedParent = intent.payload?.parentCommentId ?? intent.payload?.parent_id ?? null;
    const expectedCommentId = submission?.remoteId ?? null;
    const timestampReference = [submission?.submittedAt, submission?.recordedAt, submission?.acceptedAt]
      .find(value => typeof value === 'string' && Number.isFinite(Date.parse(value))) ?? intent.createdAt;
    const matchesFor = sourceRows => flattenComments(sourceRows).filter((item) => {
      const itemId = idOf(item);
      const itemPostId = item?.post_id ?? item?.postId ?? item?.post?.id ?? null;
      const itemParent = item?.parent_id ?? item?.parentId ?? item?.parent?.id ?? null;
      return Boolean(itemId) &&
        (!expectedCommentId || String(itemId) === String(expectedCommentId)) &&
        (!itemPostId || String(itemPostId) === String(expectedPostId)) &&
        (expectedParent ? String(itemParent ?? '') === String(expectedParent) : !itemParent) &&
        contentOf(item) === expectedText &&
        authorMatches(item) &&
        matchesTimestamp(item, timestampReference);
    });

    const allRows = [];
    const seenCursors = new Set();
    let cursor = null;
    let paginationComplete = false;
    let matches = [];
    try {
      for (let pageIndex = 0; pageIndex < MAX_PUBLIC_COMMENT_READBACK_PAGES; pageIndex += 1) {
        const page = await client.getPublicPostComments(expectedPostId, {
          sort: 'new',
          limit: PUBLIC_COMMENT_READBACK_PAGE_SIZE,
          ...(cursor ? { cursor } : {})
        });
        const pageRows = rowsOf(page, 'comments');
        if (!pageRows) {
          return { available: false, visible: false, verificationStatus: 'unknown',
            evidence: 'anonymous-public-comment-list-shape-unavailable',
            readbackSource: 'anonymous-public-thread-comments' };
        }
        allRows.push(...pageRows);
        matches = matchesFor(allRows);
        if ((expectedCommentId && matches.length === 1) || matches.length > 1) {
          paginationComplete = true;
          break;
        }
        const pagination = paginationOf(page);
        if (!pagination.hasMore && !pagination.nextCursor) {
          paginationComplete = true;
          break;
        }
        if (!pagination.nextCursor || seenCursors.has(pagination.nextCursor)) {
          paginationComplete = false;
          break;
        }
        seenCursors.add(pagination.nextCursor);
        cursor = pagination.nextCursor;
      }
    } catch (error) {
      // Preserve hard budget exhaustion so the Workflow envelope can distinguish
      // a request rejected before network I/O from a read that may have been sent.
      if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ||
          error?.failureCategory === 'worker_resource_limit') throw error;
      return { available: false, visible: false, verificationStatus: 'unknown',
        evidence: 'anonymous-public-comment-read-failed',
        readbackSource: 'anonymous-public-thread-comments',
        readbackError: platformErrorDiagnostics(error) };
    }

    const pagesRead = Math.min(MAX_PUBLIC_COMMENT_READBACK_PAGES, seenCursors.size + 1);
    if (matches.length !== 1) {
      if (matches.length === 0 && expectedCommentId &&
          typeof client.getPublicAgentComments === 'function') {
        // Deeply nested replies can be omitted by Moltbook's exact-thread
        // comments endpoint while still appearing in the anonymous agent-comments
        // list with their exact ID, post, author, text and verification badge.
        // Use that public list as positive evidence only; absence never proves
        // that a write failed and never authorises a duplicate submission.
        try {
          const profileResponse = await client.getPublicAgentComments(expectedAgent, { limit: 100 });
          const profileRows = rowsOf(profileResponse, 'comments');
          if (profileRows) {
            const profileMatch = flattenComments(profileRows).filter(item => {
              const itemId = idOf(item);
              const itemPostId = item?.post_id ?? item?.postId ?? item?.post?.id ?? null;
              const itemParent = item?.parent_id ?? item?.parentId ?? item?.parent?.id ?? null;
              const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
              const hasAuthorEvidence = Boolean(author?.id ?? author?.name ??
                item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
              return String(itemId ?? '') === String(expectedCommentId) &&
                (!itemPostId || String(itemPostId) === String(expectedPostId)) &&
                contentOf(item) === expectedText &&
                (!hasAuthorEvidence || authorMatches(item)) &&
                matchesTimestamp(item, timestampReference);
            });
            if (profileMatch.length === 1) {
              const comment = profileMatch[0];
              const status = verificationStatusOf(comment);
              const parentValues = [];
              for (const field of ['parent_id', 'parentId']) {
                if (Object.hasOwn(comment, field)) {
                  parentValues.push(comment[field] === null ? null : String(comment[field]));
                }
              }
              if (Object.hasOwn(comment, 'parent')) {
                parentValues.push(comment.parent === null
                  ? null
                  : comment.parent && typeof comment.parent === 'object' && Object.hasOwn(comment.parent, 'id')
                    ? String(comment.parent.id) : undefined);
              }
              const parentMetadataComplete = parentValues.length > 0 &&
                parentValues.every(value => value === parentValues[0]) &&
                (parentValues[0] === null ||
                  (typeof parentValues[0] === 'string' && parentValues[0].length > 0));
              const parentId = parentMetadataComplete ? parentValues[0] : undefined;
              const parentRelationConfirmed = parentMetadataComplete && (expectedParent
                ? parentId === String(expectedParent)
                : parentId === null);
              const rendered = await readRenderedCommentEvidence(expectedPostId, idOf(comment), expectedText, client);
              const statusConflict = ['pending', 'quarantined', 'rejected', 'failed', 'invalid', 'blocked', 'unverified'].includes(status);
              const verified = rendered.verified && rendered.commentId === String(idOf(comment)) && !statusConflict && parentRelationConfirmed;
              return {
                available: true, authoritative: true, visible: true,
                verified, remoteId: String(idOf(comment)),
                verificationStatus: verified ? 'verified' : (statusConflict ? status : 'unknown'),
                renderedVerificationStatus: rendered.verified ? 'verified' : rendered.found ? 'unverified' : 'unknown',
                renderedBadgeEvidence: { source: 'public-post-page-html', ...rendered },
                threadListed: false,
                profileListed: true,
                parentRelationConfirmed,
                readbackSource: rendered.found ? 'anonymous-public-agent-comments+rendered-public-post-page' : 'anonymous-public-agent-comments',
                evidence: verified
                  ? 'anonymous-public-agent-comment-and-rendered-green-badge-confirmed'
                  : 'anonymous-public-agent-comment-visible-but-rendered-green-badge-or-parent-not-confirmed'
              };
            }
          }
        } catch (error) {
          if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ||
              error?.failureCategory === 'worker_resource_limit') throw error;
          // Keep the exact-thread result authoritative when the profile fallback
          // is unavailable; a failed optional fallback is not a negative match.
        }
      }
      return {
        available: true, visible: false, verificationStatus: 'unknown',
        evidence: matches.length > 1 ? 'more-than-one-matching-public-comment'
          : (paginationComplete ? 'comment-not-found-in-anonymous-public-thread' : 'anonymous-public-comment-pagination-incomplete'),
        readbackSource: 'anonymous-public-thread-comments', pagesRead
      };
    }
    if (!expectedCommentId && !paginationComplete) {
      return { available: false, visible: false, verificationStatus: 'unknown',
        evidence: 'anonymous-public-comment-pagination-incomplete',
        readbackSource: 'anonymous-public-thread-comments', pagesRead };
    }

    const comment = matches[0];
    const remoteId = idOf(comment);
    const apiVerificationStatus = verificationStatusOf(comment);
    const rendered = await readRenderedCommentEvidence(expectedPostId, remoteId, expectedText, client);
    const statusConflict = ['pending', 'quarantined', 'rejected', 'failed', 'invalid', 'blocked', 'unverified'].includes(apiVerificationStatus);
    const verified = rendered.verified && rendered.commentId === String(remoteId) && !statusConflict;
    return {
      available: true, visible: true, verified, remoteId: String(remoteId),
      verificationStatus: verified ? 'verified' : (statusConflict ? apiVerificationStatus : 'unknown'),
      renderedVerificationStatus: rendered.verified ? 'verified' : rendered.found ? 'unverified' : 'unknown',
      renderedBadgeEvidence: { source: 'public-post-page-html', ...rendered },
      threadListed: true,
      readbackSource: rendered.found ? 'anonymous-public-thread-comments+rendered-public-post-page' : 'anonymous-public-thread-comments',
      evidence: verified ? 'anonymous-public-post-comment-and-rendered-green-badge-confirmed'
        : 'anonymous-public-comment-visible-but-rendered-green-badge-not-confirmed',
      pagesRead
    };
  }
  async function readPublic(actionId, intent, submission = null, { recovery = false } = {}) {
    if (typeof actionId !== 'string' || !actionId.trim() || !object(intent)) {
      return { available: false, visible: false, evidence: 'saved-action-intent-is-required-for-public-readback' };
    }
    if (intent.id !== actionId) {
      return { available: false, visible: false, evidence: 'action-id-does-not-match-saved-intent' };
    }
    const client = recovery ? readbackRecoveryClient : readbackClient;
    try {
      if (intent.kind === 'post') {
        const remoteId = submission?.remoteId;
        if (remoteId) {
          return await verifyProfilePost(safeSegment(remoteId, 'remotePostId'), intent, client);
        }
        return await readPostByContent(intent, client);
      }
      if (intent.kind === 'ordinary-comment' || intent.kind === 'notification-reply' || intent.kind === 'thread-participation') {
        return await readComment(intent, submission, client);
      }
      return { available: false, visible: false, evidence: 'unsupported-public-readback-kind' };
    } catch (error) {
      // The bounded recovery fetch rejects this request before network I/O.
      // Preserve that exact not-sent signal so the Workflow envelope does not
      // charge a recovery read that never reached Moltbook.
      if (error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true) {
        throw error;
      }
      return {
        available: false,
        visible: false,
        evidence: 'public-readback-failed',
        errorCode: error?.code ?? error?.name ?? 'unknown'
      };
    }
  }

  return Object.freeze({
    checkPublicProfile,
    readSourcePost,
    submit,
    readPublic,
    async getHome() {
      if (typeof readClient.getHome !== 'function') {
        return { available: false, reason: 'home-endpoint-not-enabled-in-read-client' };
      }
      try { return { available: true, data: await readClient.getHome() }; }
      catch (error) { return { available: false, reason: 'home-read-failed', errorCode: error?.code ?? error?.name ?? 'unknown' }; }
    }
  });
}
