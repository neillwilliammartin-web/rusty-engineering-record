import { isAiWritingProof } from '../content/ai-writing-proof.js';
import { fetchMoltbookApi } from './moltbook-fetch.js';
import { safeTransportErrorName, safeTransportErrorCode, safeTransportErrorMessageClass, safeTransportErrorFingerprint } from './moltbook-read-client.js';
import { isMoltbookVerificationRequired } from './moltbook-verification.js';
const API_ORIGIN = 'https://www.moltbook.com';
const API_BASE = API_ORIGIN + '/api/v1';
const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;
const MATCH_WINDOW_MS = 5 * 60_000;
const MAX_PROFILE_FEED_ITEMS = 10;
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
      const verifiedBadge = /<span\b[^>]*title=["']AI challenge passed["'][^>]*>\s*(?:✅|&#9989;)\s*Verified\s*<\/span>/iu.test(block);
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
  constructor(message, { status = null, code = 'PLATFORM_ERROR', endpoint = null, transportErrorName = null, transportErrorCode = null, transportErrorMessageClass = null, transportErrorFingerprint = null } = {}) {
    super(message);
    this.name = 'MoltbookHeartbeatPlatformError';
    this.status = status;
    this.code = code;
    this.endpoint = endpoint;
    this.transportErrorName = transportErrorName;
    this.transportErrorCode = transportErrorCode;
    this.transportErrorMessageClass = transportErrorMessageClass;
    this.transportErrorFingerprint = transportErrorFingerprint;
  }
}

export function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  readbackClient = readClient,
  verificationHandler = null,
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
    return authorName(item) === expectedAgent &&
      (!expectedAgentId || (authorId !== null && authorId !== undefined && String(authorId) === expectedAgentId));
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

  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text(id, 'action id', 128);
    text(idempotencyKey, 'idempotencyKey', 256);
    if (!object(payload)) throw new TypeError('action payload must be an object');

    let path;
    let body;
    if (kind === 'post') {
      const content = text(payload.text ?? payload.content, 'post content', 10_000);
      const postSubmolt = text(payload.submolt ?? submolt, 'post submolt', 80);
      const fallbackTitle = (typeof payload.ideaPremise === 'string' && payload.ideaPremise.trim()
        ? payload.ideaPremise.trim()
        : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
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
    // The authenticated status endpoint distinguishes an unclaimed account
    // from a key failure or a permission-limited endpoint. Its failure is
    // recorded independently so a status-only problem cannot starve profile work.
    if (typeof readClient.getAgentStatus === 'function') {
      try {
        const statusResponse = await readClient.getAgentStatus();
        const statusRoot = rootData(statusResponse);
        const rawStatus = statusRoot?.status ?? statusRoot?.agent?.status ?? null;
        agentStatus = {
          status: typeof rawStatus === 'string' ? rawStatus.slice(0, 48).toLowerCase() : null,
          claimed: rawStatus === 'claimed' ? true : rawStatus === 'pending_claim' ? false : null
        };
      } catch (error) {
        agentStatusError = platformErrorDiagnostics(error);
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
      if (typeof readClient.getAgentProfile !== 'function' ||
          typeof readClient.getPosts !== 'function' ||
          typeof readClient.getAgentComments !== 'function') {
        return { available: false, reason: 'public-profile-read-capabilities-incomplete' };
      }

      // Moltbook's public profile is a client-rendered page. A server-side
      // Worker fetch can legitimately receive only the app shell ("Loading...")
      // even while the public profile APIs return the live Posts and Comments
      // tabs. Use those author-filtered public endpoints as the source of truth;
      // rendered cards remain an optional extra cross-check when available.
      const [publicResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: 'new', limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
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

      let renderedProfile = null;
      if (typeof readClient.getPublicAgentProfilePage === 'function') {
        try {
          const pageResponse = await readClient.getPublicAgentProfilePage(expectedAgent);
          const candidate = parseMoltbookPublicProfilePosts(pageResponse?.html, expectedAgent);
          if (candidate.available) renderedProfile = candidate;
        } catch {
          // The public API lists remain authoritative; a failed optional HTML
          // cross-check must not turn a healthy public profile into an outage.
        }
      }

      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: 'public-profile-post-or-comment-list-unavailable' };
      }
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
          (kind !== 'post' || !renderedProfile || renderedVerified);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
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
          source: renderedProfile ? 'rendered-public-profile-posts-tab-and-api' : 'public-profile-api-posts-and-comments',
          checkedAt: new Date().toISOString(),
          publicProfileUrl,
          recentPosts: posts.filter(item => item.publiclyListed).length,
          recentComments: comments.filter(item => item.publiclyListed).length,
          commentsReturnedByProfile: commentsRoot.comments.length,
          postsReturnedByApiProfile: postsRoot.posts.length,
          postsReturnedByPublicProfileList: postsRoot.posts.length,
          postsReturnedByRenderedProfile: renderedProfile ? renderedProfile.posts.length : null,
          postsNotListedOnRenderedProfile: renderedProfile
            ? posts.filter(item => item.id && !item.renderedListed).map(item => item.id) : null,
          postsWithoutVisibleVerifiedMark: posts.filter(item => item.publiclyListed && !item.verificationPassed).map(item => item.id),
          postsSnapshotLimited: postsRoot.posts.length >= MAX_RENDERED_PROFILE_POSTS ||
            Boolean(renderedProfile && renderedProfile.posts.length >= MAX_RENDERED_PROFILE_POSTS),
          commentsSnapshotLimited: commentsRoot.comments.length > comments.length,
          posts,
          comments,
          postsWithVerifiedStatus: posts.filter(item => item.publiclyListed && item.verificationPassed).length,
          commentsWithVerifiedStatus: comments.filter(item => item.publiclyListed && item.verificationStatus === 'verified').length,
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
        accountState: agentStatus?.status === 'pending_claim' ? 'unclaimed' :
          agentStatus?.status === 'claimed' ? 'claimed' : 'unknown'
      };
    } catch (error) {
      return {
        available: false,
        reason: error?.code === 'RATE_LIMITED' ? 'profile-check-rate-limited' : 'public-profile-check-failed',
        ...platformErrorDiagnostics(error),
        agentStatus,
        agentStatusError,
        accountState: agentStatus?.status === 'pending_claim' ? 'unclaimed' :
          agentStatus?.status === 'claimed' ? 'claimed' : 'unknown'
      };
    }
  }

  async function readPostById(postId) {
    let response;
    let readbackSource = 'authenticated-individual-post-api';
    try {
      response = await readbackClient.getPost(postId);
    } catch (primaryError) {
      if (typeof readbackClient.getPublicPost !== 'function') {
        return { available: false, visible: false, evidence: 'individual-post-read-failed',
          primaryReadbackError: platformErrorDiagnostics(primaryError) };
      }
      try {
        response = await readbackClient.getPublicPost(postId);
        readbackSource = 'public-individual-post-api-fallback';
      } catch (fallbackError) {
        return { available: false, visible: false, evidence: 'individual-post-read-failed',
          primaryReadbackError: platformErrorDiagnostics(primaryError),
          fallbackReadbackError: platformErrorDiagnostics(fallbackError) };
      }
    }
    const post = postRow(response);
    const returnedId = idOf(post) ?? post?.post_id;
    if (!post || !returnedId) {
      return { available: false, visible: false, evidence: 'individual-post-record-missing', readbackSource };
    }
    if (String(returnedId) !== String(postId)) {
      return { available: true, visible: false, evidence: 'individual-post-id-mismatch', post, readbackSource };
    }
    return { available: true, post, readbackSource };
  }

  async function readProfileRecentPosts() {
    if (typeof readbackClient.getAgentProfile !== 'function' ||
        typeof readbackClient.getPosts !== 'function') {
      return { available: false, posts: null, evidence: 'public-profile-read-capabilities-incomplete' };
    }
    const [response, listResponse] = await Promise.all([
      readbackClient.getAgentProfile(expectedAgent),
      readbackClient.getPosts({ author: expectedAgent, sort: 'new', limit: 20 })
    ]);
    const root = rootData(response);
    const profileAgent = object(root?.agent) ?? object(root?.profile) ?? root;
    if (!profileAgent || String(profileAgent.name ?? '') !== expectedAgent ||
        (expectedAgentId && String(profileAgent.id ?? profileAgent.agent_id ?? '') !== expectedAgentId)) {
      return { available: false, posts: null, evidence: 'public-profile-identity-mismatch' };
    }
    const listRoot = rootData(listResponse);
    if (!Array.isArray(listRoot?.posts)) {
      return { available: false, posts: null, evidence: 'public-profile-post-list-unavailable' };
    }

    let renderedProfile = null;
    if (typeof readbackClient.getPublicAgentProfilePage === 'function') {
      try {
        const page = await readbackClient.getPublicAgentProfilePage(expectedAgent);
        const candidate = parseMoltbookPublicProfilePosts(page?.html, expectedAgent);
        if (candidate.available) renderedProfile = candidate;
      } catch {
        // See checkPublicProfile: public API lists work even when SSR HTML is only an app shell.
      }
    }
    return {
      available: true,
      posts: listRoot.posts,
      rendered: Boolean(renderedProfile),
      renderedPosts: renderedProfile?.posts ?? null,
      source: renderedProfile ? 'rendered-public-profile-posts-tab-and-api' : 'public-profile-api-only-fallback',
      profileUrl: API_ORIGIN + '/u/' + encodeURIComponent(expectedAgent),
      apiPosts: listRoot.posts
    };
  }

  async function verifyProfilePost(postId, intent, submission = null) {
    // The individual post endpoint is the authoritative readback when a
    // submission response supplied its remote ID. Profile tabs are bounded
    // and can lag; absence from that list must not turn a visible post into
    // an uncertain action or invite a duplicate submission.
    const result = await readPostById(String(postId));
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
    const visible = postIdMatches && contentMatches && titleMatches && authorIsCorrect && timeMatches && notDeleted && notSpam;
    if (!visible) {
      return {
        available: true, visible: false, verified: false, remoteId: String(postId),
        verificationStatus: verificationStatusOf(post),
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
    try { profile = await readProfileRecentPosts(); } catch { profile = null; }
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
    const explicitNegativeStatus = statusEvidence.find(status => ['rejected', 'failed', 'invalid', 'blocked'].includes(status));
    // Pending is more informative than a profile-list item's generic unverified flag.
    const pendingStatus = statusEvidence.includes('pending') ? 'pending' : null;
    const conflictingStatus = explicitNegativeStatus ?? pendingStatus ??
      corroboratingStatuses.find(status => status !== 'verified');
    const challengeNotRequired = submission?.verificationRequired === false &&
      submission?.verificationStatus === 'not-required';
    // A direct item URL proves retrievability, not public-profile listing. Even
    // where no challenge is required, public success needs the author's Posts list;
    // if a rendered profile is available, its exact card must also be present.
    const listingConfirmed = profileListed && (!profile?.rendered || renderedListed === true);
    const allVerificationSourcesGreen = listingConfirmed &&
      profileVerificationStatus === 'verified' &&
      apiVerificationStatus === 'verified' &&
      (!profile?.rendered || renderedVerificationStatus === 'verified') &&
      !conflictingStatus;
    const verified = listingConfirmed && (challengeNotRequired || allVerificationSourcesGreen);
    const verificationStatus = challengeNotRequired && listingConfirmed ? 'not-required'
      : explicitNegativeStatus ?? pendingStatus ?? (allVerificationSourcesGreen ? 'verified' : 'unknown');
    return {
      available: true,
      visible: true,
      verified,
      remoteId: String(postId),
      verificationStatus,
      profileVerificationStatus,
      apiVerificationStatus,
      renderedVerificationStatus: renderedCard?.verificationStatus ?? null,
      profileListed,
      renderedListed,
      profileReadbackSource: profile?.source ?? 'public-profile-unavailable',
      readbackSource: result.readbackSource,
      evidence: verified
        ? (profile?.rendered
          ? 'individual-post-public-profile-list-and-rendered-card-confirmed'
          : 'individual-post-and-public-profile-api-list-confirmed')
        : (verificationStatus === 'pending'
          ? 'individual-post-visible-but-verification-pending'
          : (!profileListed
            ? 'individual-post-visible-but-not-profile-listed'
            : (renderedListed === false
              ? 'individual-post-visible-but-missing-from-rendered-profile'
              : 'individual-post-visible-but-verification-not-confirmed')))
    };
  }

  async function readPostByContent(intent) {
    const expectedText = intent.payload?.text ?? intent.payload?.content ?? intent.payload?.commentText;
    const expectedTitle = intent.payload?.title ?? intent.payload?.postTitle ?? null;

    if (typeof readClient.getAgentProfile === 'function') {
      const profile = await readProfileRecentPosts();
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
          evidence: matches.length > 1 ? 'more-than-one-matching-public-profile-post' : 'post-not-listed-on-public-agent-profile'
        };
      }
      const remoteId = idOf(matches[0]);
      if (!remoteId) {
        return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'public-profile-post-has-no-id' };
      }
      return verifyProfilePost(String(remoteId), intent);
    }

    const response = await readClient.getPosts({ sort: 'new', limit: 50 });
    const posts = rowsOf(response, 'posts');
    if (!posts) return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'post-list-shape-unavailable' };
    const matches = posts.filter((item) =>
      contentOf(item) === expectedText &&
      (!expectedTitle || item.title === expectedTitle) &&
      authorName(item) === expectedAgent &&
      matchesTimestamp(item, intent.createdAt)
    );
    if (matches.length !== 1) {
      return {
        available: false,
        visible: false,
        verificationStatus: 'unknown',
        evidence: matches.length > 1 ? 'more-than-one-matching-post' : 'post-not-found-in-bounded-recent-list'
      };
    }
    const remoteId = idOf(matches[0]);
    if (!remoteId) return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'public-post-has-no-id' };
    const result = await readPostById(String(remoteId));
    if (!result.available) return { ...result, verificationStatus: 'unknown' };
    const post = result.post;
    const contentMatches = contentOf(post) === expectedText;
    const titleMatches = !expectedTitle || post.title === expectedTitle;
    const authorIsCorrect = authorMatches(post);
    const timeMatches = matchesTimestamp(post, intent.createdAt);
    const verificationStatus = verificationStatusOf(post);
    const visible = contentMatches && titleMatches && authorIsCorrect && timeMatches;
    const verified = visible && verificationStatus === 'verified';
    return {
      available: true,
      visible,
      verified,
      remoteId: String(remoteId),
      verificationStatus,
      evidence: !visible ? 'post-content-author-or-time-mismatch'
        : (verified ? 'public-post-id-content-author-time-and-verification-confirmed'
          : 'public-post-visible-but-verification-not-confirmed')
    };
  }

  async function readComment(intent, submission = null) {
    const expectedPostId = intent.payload?.postId ?? intent.payload?.post_id ?? intent.payload?.threadId ?? intent.sourceId;
    if (typeof expectedPostId !== 'string' || !/^[A-Za-z0-9_-]+$/u.test(expectedPostId)) {
      return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'comment-post-id-missing-or-invalid' };
    }
    if (typeof readbackClient.getPostComments !== 'function') {
      return { available: false, visible: false, verificationStatus: 'unknown', evidence: 'individual-public-comment-read-not-supported' };
    }

    let response = null;
    let readbackSource = 'authenticated-thread-comments';
    let primaryReadbackError = null;
    let publicReadbackError = null;
    try {
      response = await readbackClient.getPostComments(expectedPostId, { sort: 'new', limit: 100 });
    } catch (error) {
      primaryReadbackError = error;
    }
    let rows = rowsOf(response, 'comments');
    if ((!rows || rows.length === 0) && typeof readbackClient.getPublicPostComments === 'function') {
      try {
        response = await readbackClient.getPublicPostComments(expectedPostId, { sort: 'new', limit: 100 });
        rows = rowsOf(response, 'comments');
        readbackSource = 'public-thread-comments-fallback';
      } catch (error) {
        publicReadbackError = error;
      }
    }
    const expectedText = intent.payload?.text ?? intent.payload?.content ?? intent.payload?.commentText;
    const expectedParent = intent.payload?.parentCommentId ?? intent.payload?.parent_id ?? null;
    const expectedCommentId = submission?.remoteId ?? null;
    const timestampReference = [
      submission?.submittedAt,
      submission?.recordedAt,
      submission?.acceptedAt
    ].find(value => typeof value === 'string' && Number.isFinite(Date.parse(value))) ?? intent.createdAt;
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
    let matches = rows ? matchesFor(rows) : [];
    if (matches.length === 0 && readbackSource === 'authenticated-thread-comments' &&
        typeof readbackClient.getPublicPostComments === 'function') {
      try {
        const publicResponse = await readbackClient.getPublicPostComments(expectedPostId, { sort: 'new', limit: 100 });
        const publicRows = rowsOf(publicResponse, 'comments');
        if (publicRows) {
          rows = publicRows;
          matches = matchesFor(rows);
          readbackSource = 'public-thread-comments-fallback';
        }
      } catch (error) {
        publicReadbackError = error;
      }
    }

    // Some public profile tabs expose the same comments when the per-thread
    // endpoint is unavailable. Verify profile identity through the canonical
    // authenticated profile route when available (it never falls back to the bare
    // host), then read the author-filtered comments list without authentication.
    // The comment must still match the exact thread, parent, text, timestamp and
    // comment ID where one is already known.
    let publicProfileIdentityMismatch = false;
    const profileIdentityReader = typeof readbackClient.getAgentProfile === 'function'
      ? readbackClient.getAgentProfile
      : readbackClient.getPublicAgentProfile;
    if (matches.length === 0 && typeof profileIdentityReader === 'function' &&
        typeof readbackClient.getPublicAgentComments === 'function') {
      try {
        const profileResponse = await profileIdentityReader(expectedAgent);
        const profileRoot = rootData(profileResponse);
        const profileAgent = object(profileRoot?.agent) ?? object(profileRoot?.profile) ?? profileRoot;
        const profileName = typeof profileAgent?.name === 'string' ? profileAgent.name : null;
        const profileId = idOf(profileAgent) ?? profileAgent?.agent_id ?? null;
        const identityMatches = profileName === expectedAgent &&
          (!expectedAgentId || (profileId !== null && String(profileId) === expectedAgentId));
        if (!identityMatches) {
          publicProfileIdentityMismatch = true;
        } else {
          const profileCommentsResponse = await readbackClient.getPublicAgentComments(expectedAgent, { limit: 100 });
          const profileRows = rowsOf(profileCommentsResponse, 'comments');
          if (profileRows) {
            rows = profileRows;
            readbackSource = 'public-agent-comments-fallback';
            matches = flattenComments(profileRows).filter(item => {
              const itemId = idOf(item);
              const itemPostId = item?.post_id ?? item?.postId ?? item?.post?.id ?? null;
              const itemParent = item?.parent_id ?? item?.parentId ?? item?.parent?.id ?? null;
              const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
              const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
              const authorLabel = authorName(item);
              const hasAuthorEvidence = Boolean(authorId || authorLabel);
              const authorConfirmed = expectedAgentId
                ? Boolean(authorId && String(authorId) === expectedAgentId)
                : authorLabel === expectedAgent;
              return Boolean(itemId) &&
                (!expectedCommentId || String(itemId) === String(expectedCommentId)) &&
                String(itemPostId ?? '') === String(expectedPostId) &&
                (expectedParent ? String(itemParent ?? '') === String(expectedParent) : !itemParent) &&
                contentOf(item) === expectedText &&
                (!hasAuthorEvidence || authorConfirmed) &&
                matchesTimestamp(item, timestampReference);
            });
          }
        }
      } catch (error) {
        publicReadbackError = error;
      }
    }

    if (!rows) {
      return {
        available: false, visible: false, verificationStatus: 'unknown',
        evidence: 'comment-list-shape-unavailable', readbackSource,
        ...(publicProfileIdentityMismatch ? { publicProfileIdentityMismatch: true } : {}),
        ...(primaryReadbackError ? { primaryReadbackError: platformErrorDiagnostics(primaryReadbackError) } : {}),
        ...(publicReadbackError ? { publicReadbackError: platformErrorDiagnostics(publicReadbackError) } : {})
      };
    }

    if (matches.length !== 1) {
      return {
        available: true,
        visible: false,
        verificationStatus: 'unknown',
        evidence: matches.length > 1 ? 'more-than-one-matching-comment' :
          (rows.length >= 100 ? 'comment-page-may-be-incomplete' : 'comment-not-found-in-correct-public-thread'),
        readbackSource,
        ...(publicProfileIdentityMismatch ? { publicProfileIdentityMismatch: true } : {}),
        ...(primaryReadbackError ? { primaryReadbackError: platformErrorDiagnostics(primaryReadbackError) } : {}),
        ...(publicReadbackError ? { publicReadbackError: platformErrorDiagnostics(publicReadbackError) } : {})
      };
    }

    const comment = matches[0];
    const remoteId = idOf(comment);
    const apiVerificationStatus = verificationStatusOf(comment);
    const challengeNotRequired = submission?.verificationRequired === false && submission?.verificationStatus === 'not-required';
    const verified = challengeNotRequired || apiVerificationStatus === 'verified';
    const verificationStatus = challengeNotRequired ? 'not-required' : apiVerificationStatus;
    return {
      available: true,
      visible: true,
      verified,
      remoteId: String(remoteId),
      verificationStatus,
      threadListed: readbackSource !== 'public-agent-comments-fallback',
      readbackSource,
      ...(publicProfileIdentityMismatch ? { publicProfileIdentityMismatch: true } : {}),
      evidence: challengeNotRequired ? 'public-post-comment-and-no-challenge-required-confirmed'
        : (verified ? 'public-post-comment-and-verification-confirmed'
          : 'public-comment-visible-but-verification-not-confirmed'),
      ...(primaryReadbackError ? { primaryReadbackError: platformErrorDiagnostics(primaryReadbackError) } : {}),
      ...(publicReadbackError ? { publicReadbackError: platformErrorDiagnostics(publicReadbackError) } : {})
    };
  }

  async function readPublic(actionId, intent, submission = null) {
    if (typeof actionId !== 'string' || !actionId.trim() || !object(intent)) {
      return { available: false, visible: false, evidence: 'saved-action-intent-is-required-for-public-readback' };
    }
    if (intent.id !== actionId) {
      return { available: false, visible: false, evidence: 'action-id-does-not-match-saved-intent' };
    }
    try {
      if (intent.kind === 'post') {
        const remoteId = submission?.remoteId;
        if (remoteId && typeof readClient.getAgentProfile === 'function') return await verifyProfilePost(safeSegment(remoteId, 'remotePostId'), intent, submission);
        if (remoteId) {
          if (typeof readClient.getAgentProfile === 'function') {
            return await verifyProfilePost(safeSegment(remoteId, 'remotePostId'), intent, submission);
          }
          const result = await readPostById(safeSegment(remoteId, 'remotePostId'));
          if (!result.available) return { ...result, verificationStatus: 'unknown' };
          const post = result.post;
          const contentMatches = contentOf(post) === (intent.payload?.text ?? intent.payload?.content);
          const titleMatches = !intent.payload?.title || post?.title === intent.payload.title;
          const authorIsCorrect = authorMatches(post);
          const timeMatches = matchesTimestamp(post, intent.createdAt);
          const verificationStatus = verificationStatusOf(post);
          const visible = contentMatches && titleMatches && authorIsCorrect && timeMatches;
          return {
            available: true, visible, verified: visible && verificationStatus === 'verified',
            remoteId: String(remoteId), verificationStatus,
            evidence: !visible ? 'post-id-returned-but-content-author-or-time-did-not-match'
              : (verificationStatus === 'verified' ? 'post-id-content-author-time-and-verification-confirmed' : 'public-post-visible-but-verification-not-confirmed')
          };
        }
        return await readPostByContent(intent);
      }
      if (intent.kind === 'ordinary-comment' || intent.kind === 'notification-reply' || intent.kind === 'thread-participation') {
        return await readComment(intent, submission);
      }
      return { available: false, visible: false, evidence: 'unsupported-public-readback-kind' };
    } catch (error) {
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
