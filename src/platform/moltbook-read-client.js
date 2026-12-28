import { fetchMoltbookApi } from './moltbook-fetch.js';
const API_ORIGIN = 'https://www.moltbook.com';
const API_BASE = API_ORIGIN + '/api/v1';
const DEFAULT_TIMEOUT_MS = 12_000;
const DEFAULT_MAX_RESPONSE_BYTES = 1_000_000;
const SORTS = new Set(['hot', 'new', 'top', 'rising']);
const COMMENT_SORTS = new Set(['best', 'new', 'old']);
const FEED_FILTERS = new Set(['all', 'following']);

function requiredText(value, name, maxLength = 200) {
  if (typeof value !== 'string' || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + ' must be a non-empty string of at most ' + maxLength + ' characters');
  }
  return value.trim();
}

function safeSegment(value, name) {
  const segment = requiredText(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(segment)) throw new TypeError(name + ' contains unsupported characters');
  return encodeURIComponent(segment);
}

function boundedInteger(value, fallback, min, max, name) {
  if (value === undefined || value === null) return fallback;
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new TypeError(name + ' must be an integer from ' + min + ' to ' + max);
  }
  return value;
}

function redactPlatformText(value, apiKey, maxLength = 400) {
  if (typeof value !== 'string' || !value) return null;
  let safe = value;
  if (apiKey) safe = safe.split(apiKey).join('[redacted]');
  safe = safe
    .replace(/moltbook_[A-Za-z0-9_-]{8,}/giu, '[redacted]')
    .replace(/Bearer\s+[^\s"'<>]+/giu, 'Bearer [redacted]')
    .replace(/("(?:api[_-]?key|access[_-]?token|refresh[_-]?token|token|secret|password)"\s*:\s*")[^"]*"/giu, '$1[redacted]"')
    .replace(/(?:moltbook[_-]?(?:api[_-]?)?key|api[_-]?key|access[_-]?token|refresh[_-]?token|password|secret)\s*[:=]\s*[^\s,;]+/giu, 'credential=[redacted]')
    .replace(/\s+/gu, ' ')
    .trim();
  return safe.slice(0, maxLength) || null;
}

function classifyHttpFailure(status, details = {}) {
  if (status === 401) return 'authentication';
  if (status === 403) {
    const explanation = [details.platformError, details.platformHint]
      .filter(value => typeof value === 'string').join(' ').toLowerCase();
    if (/\bgeo[_ -]?blocked\b/u.test(explanation)) return 'geo_blocked';
    if (/\b(?:account|agent)\b.{0,48}\b(?:suspend(?:ed)?|restrict(?:ed|ion)?|disable(?:d)?|deactivat(?:ed|ion)?|ban(?:ned)?)\b/u.test(explanation)) {
      return 'account_restricted';
    }
    if (/\bunclaimed\b|\bclaim(?:ing)? required\b|\bpending_claim\b|\bclaim your agent\b/u.test(explanation)) {
      return 'account_claim_required';
    }
    if (/\b(?:endpoint|permission|scope|privilege|resource)\b|\bnot allowed to (?:read|access)\b|\binsufficient access\b/u.test(explanation)) {
      return 'endpoint_permission';
    }
    return 'forbidden';
  }
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 410) return 'expired';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'upstream';
  return 'http_error';
}

function parsePlatformErrorBody(body, apiKey) {
  if (!body) return { responseBodyKind: 'empty', platformError: null, platformHint: null, responsePreview: null };
  let parsed;
  try { parsed = JSON.parse(body); } catch {
    return { responseBodyKind: 'malformed-json', platformError: null, platformHint: null,
      responsePreview: redactPlatformText(body, apiKey, 320) };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { responseBodyKind: 'unexpected-json', platformError: null, platformHint: null,
      responsePreview: redactPlatformText(body, apiKey, 320) };
  }
  return {
    responseBodyKind: 'json',
    platformError: redactPlatformText(
      typeof parsed.error === 'string' ? parsed.error : typeof parsed.message === 'string' ? parsed.message : '',
      apiKey, 240
    ),
    platformHint: redactPlatformText(typeof parsed.hint === 'string' ? parsed.hint : '', apiKey, 320),
    responsePreview: null
  };
}

const SAFE_TRANSPORT_ERROR_NAMES = new Set([
  'typeerror', 'error', 'aborterror', 'timeouterror', 'networkerror', 'rangeerror', 'referenceerror', 'syntaxerror'
]);
const SAFE_TRANSPORT_ERROR_CODES = new Set([
  'ECONNRESET', 'ECONNREFUSED', 'EHOSTUNREACH', 'ENOTFOUND', 'ETIMEDOUT',
  'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_HEADERS_TIMEOUT', 'UND_ERR_SOCKET',
  'ERR_TLS_CERT_ALTNAME_INVALID', 'ERR_SSL_WRONG_VERSION_NUMBER'
]);

export function safeTransportErrorName(value) {
  const name = typeof value === 'string' ? value.toLowerCase() : '';
  return SAFE_TRANSPORT_ERROR_NAMES.has(name) ? name : null;
}

export function safeTransportErrorCode(value) {
  const code = typeof value === 'string' ? value.toUpperCase() : '';
  return SAFE_TRANSPORT_ERROR_CODES.has(code) ? code : null;
}

export function safeTransportErrorMessageClass(value) {
  const message = typeof value === 'string' ? value.toLowerCase() : '';
  if (/dns|resolve|enotfound|no such host/u.test(message)) return 'dns-resolution';
  if (/econnreset|connection reset|reset by peer|socket hang up/u.test(message)) return 'connection-reset';
  if (/econnrefused|connection refused/u.test(message)) return 'connection-refused';
  if (/timeout|timed out|etimedout/u.test(message)) return 'connect-timeout';
  if (/tls|ssl|certificate|handshake/u.test(message)) return 'tls-handshake';
  if (/network|fetch failed|connection|socket/u.test(message)) return 'network-failure';
  return 'unclassified';
}

export function safeTransportErrorFingerprint(error, apiKey) {
  const message = redactPlatformText([
    error?.name, error?.message, error?.cause?.name,
    error?.cause?.message, error?.cause?.code
  ].filter(value => typeof value === 'string' && value).join('|'), apiKey, 512);
  if (!message) return null;
  let hash = 2166136261;
  for (let index = 0; index < message.length; index += 1) {
    hash ^= message.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

function isWorkerSubrequestLimitError(error) {
  const message = [error?.message, error?.cause?.message].filter(value => typeof value === 'string').join(' ');
  return error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ||
    /too many subrequests(?: by single worker invocation)?/iu.test(message);
}

function workerSubrequestLimitReadMessage(error, resource) {
  // The local lane guard sets notSent before fetch; a real Worker ceiling
  // rejection is distinct and must never be reported as a safe preflight hold.
  if (error?.notSent === true) {
    const lane = typeof error?.budgetName === 'string' && error.budgetName.trim()
      ? error.budgetName.trim() : 'external';
    return 'The protected ' + lane + ' subrequest lane is exhausted; the ' + resource + ' read is deferred.';
  }
  return 'Cloudflare rejected the request at the Worker invocation subrequest ceiling; the ' + resource + ' read is deferred.';
}

export class MoltbookReadError extends Error {
  constructor(message, {
    status = null,
    retryAfterSeconds = null,
    code = 'READ_FAILED',
    failureCategory = null,
    endpoint = null,
    platformError = null,
    platformHint = null,
    responseBodyKind = null,
    responsePreview = null,
    retryAttempts = 0,
    fallbackHostTried = false,
    notSent = false,
    budgetName = null,
    budgetLimit = null,
    budgetUsed = null,
    transportErrorName = null,
    transportErrorCode = null,
    transportErrorMessageClass = null,
    transportErrorFingerprint = null
  } = {}) {
    super(message);
    this.name = 'MoltbookReadError';
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.code = code;
    this.failureCategory = failureCategory;
    this.endpoint = endpoint;
    this.platformError = platformError;
    this.platformHint = platformHint;
    this.responseBodyKind = responseBodyKind;
    this.responsePreview = responsePreview;
    this.retryAttempts = retryAttempts;
    this.fallbackHostTried = fallbackHostTried;
    // Preserve the local budget wrapper's proof that fetch was never sent.
    // A genuine Cloudflare invocation-ceiling error has no notSent marker.
    this.notSent = notSent === true;
    this.budgetName = typeof budgetName === 'string' ? budgetName : null;
    this.budgetLimit = Number.isInteger(budgetLimit) ? budgetLimit : null;
    this.budgetUsed = Number.isInteger(budgetUsed) ? budgetUsed : null;
    this.transportErrorName = safeTransportErrorName(transportErrorName);
    this.transportErrorCode = safeTransportErrorCode(transportErrorCode);
    this.transportErrorMessageClass = transportErrorMessageClass;
    this.transportErrorFingerprint = typeof transportErrorFingerprint === 'string' && /^[a-f0-9]{8}$/u.test(transportErrorFingerprint)
      ? transportErrorFingerprint : null;
  }
}

export function createMoltbookReadClient({
  apiKey,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES,
  // The retry loop below is GET-only; keep its default ceiling aligned with validation.
  connectionRetries = 3,
  retryDelayMs = 500
} = {}) {
  const key = requiredText(apiKey, 'apiKey', 512);
  if (typeof fetchImpl !== 'function') throw new TypeError('fetchImpl must be a function');
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 60_000) {
    throw new TypeError('timeoutMs must be between 100 and 60000');
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1_024 || maxResponseBytes > 5_000_000) {
    throw new TypeError('maxResponseBytes must be between 1024 and 5000000');
  }
  if (!Number.isInteger(connectionRetries) || connectionRetries < 0 || connectionRetries > 3) {
    throw new TypeError('connectionRetries must be between 0 and 3');
  }
  if (!Number.isInteger(retryDelayMs) || retryDelayMs < 0 || retryDelayMs > 2_000) {
    throw new TypeError('retryDelayMs must be between 0 and 2000');
  }

  async function get(path, params = {}, {
    authenticated = true,
    retryLimit = connectionRetries,
    allowHostFallback = true
  } = {}) {
    if (!Number.isInteger(retryLimit) || retryLimit < 0 || retryLimit > 3) {
      throw new TypeError('retryLimit must be between 0 and 3');
    }
    if (typeof allowHostFallback !== 'boolean') throw new TypeError('allowHostFallback must be boolean');
    const url = new URL(API_BASE + path);
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== '') url.searchParams.set(name, String(value));
    }
    if (url.origin !== 'https://www.moltbook.com' || !url.pathname.startsWith('/api/v1/')) {
      throw new MoltbookReadError('Refused a request outside the official Moltbook API host.', { code: 'HOST_BLOCKED' });
    }

    let response;
    let requestUrl = url;
    let retryAttempts = 0;
    let hostRetryAttempts = 0;
    let fallbackHostTried = false;
    const switchToPublicFallback = () => {
      if (authenticated || !allowHostFallback || fallbackHostTried) return false;
      requestUrl = new URL(url.href);
      requestUrl.hostname = 'moltbook.com';
      fallbackHostTried = true;
      hostRetryAttempts = 0;
      return true;
    };
    for (;;) {
      try {
        response = await fetchMoltbookApi(fetchImpl, requestUrl, {
          method: 'GET',
          headers: {
            ...(authenticated ? { Authorization: 'Bearer ' + key } : {}),
            Accept: 'application/json',
            // Moltbook's edge has intermittently dropped API GETs without a
            // normal User-Agent. Identify Rusty honestly; never impersonate a browser.
            'User-Agent': 'RustyMoltbookAgent/1.0'
          },
          signal: AbortSignal.timeout(timeoutMs)
        }, { allowedHosts: authenticated ? ['www.moltbook.com'] : ['www.moltbook.com', 'moltbook.com'] });
        // GETs are idempotent. Retry only transient server failures as well as
        // transport failures; never retry 4xx denials or any public write.
        if ([500, 502, 503, 504].includes(response?.status)) {
          if (hostRetryAttempts < retryLimit) {
            hostRetryAttempts += 1;
            retryAttempts += 1;
            const delay = Math.min(2_000, retryDelayMs * (2 ** (hostRetryAttempts - 1)));
            if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
            continue;
          }
          if (switchToPublicFallback()) { retryAttempts += 1; continue; }
        }
        break;
      } catch (error) {
        if (isWorkerSubrequestLimitError(error)) {
          throw new MoltbookReadError(workerSubrequestLimitReadMessage(error, 'Moltbook API'), {
            code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
            failureCategory: 'worker_resource_limit',
            endpoint: url.pathname,
            retryAttempts,
            fallbackHostTried,
            notSent: error?.notSent === true,
            budgetName: error?.budgetName ?? null,
            budgetLimit: error?.budgetLimit ?? null,
            budgetUsed: error?.budgetUsed ?? null,
            transportErrorName: safeTransportErrorName(error?.name),
            transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
            transportErrorMessageClass: 'worker-subrequest-limit',
            transportErrorFingerprint: safeTransportErrorFingerprint(error, key)
          });
        }
        if (error?.code === 'REDIRECT_REJECTED') {
          throw new MoltbookReadError('Moltbook redirected to an unapproved address.', {
            code: 'REDIRECT_REJECTED',
            failureCategory: 'redirect',
            endpoint: url.pathname,
            retryAttempts,
            fallbackHostTried
          });
        }
        const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
        // GET is idempotent: retry transient connection failures and timeouts.
        // Redirects and HTTP denials are not retried; writes use a separate client.
        // Keep every authenticated read on Moltbook's canonical www hostname.
        // Never forward the bearer key to the bare hostname, even after a network failure.
        if (hostRetryAttempts < retryLimit) {
          hostRetryAttempts += 1;
          retryAttempts += 1;
          const delay = Math.min(2_000, retryDelayMs * (2 ** (hostRetryAttempts - 1)));
          if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        if (switchToPublicFallback()) { retryAttempts += 1; continue; }
        throw new MoltbookReadError(
          timedOut ? 'Moltbook read timed out on the official host.' : 'Moltbook read could not connect to the official host.',
          {
            code: timedOut ? 'TIMEOUT' : 'CONNECTION_FAILED',
            failureCategory: timedOut ? 'timeout' : 'network',
            endpoint: url.pathname,
            retryAttempts,
            fallbackHostTried,
            notSent: error?.notSent === true,
            budgetName: error?.budgetName ?? null,
            budgetLimit: error?.budgetLimit ?? null,
            budgetUsed: error?.budgetUsed ?? null,
            transportErrorName: safeTransportErrorName(error?.name),
            transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
            transportErrorMessageClass: safeTransportErrorMessageClass([error?.message, error?.cause?.message].filter(value => typeof value === 'string' && value).join(' ')),
            transportErrorFingerprint: safeTransportErrorFingerprint(error, key)
          }
        );
      }
    }

    const retryHeader = response.headers?.get?.('retry-after');
    const retryAfterSeconds = retryHeader && /^\d+$/u.test(retryHeader) ? Number(retryHeader) : null;
    const contentLength = Number(response.headers?.get?.('content-length'));
    if (Number.isFinite(contentLength) && contentLength > maxResponseBytes) {
      throw new MoltbookReadError('Moltbook response exceeded the safe size limit.', {
        status: response.status, retryAfterSeconds, code: 'RESPONSE_TOO_LARGE', endpoint: url.pathname
      });
    }
    let body;
    try { body = await response.text(); } catch {
      throw new MoltbookReadError('Moltbook response body could not be read.', {
        status: response.status, retryAfterSeconds, code: 'BODY_READ_FAILED', endpoint: url.pathname
      });
    }
    if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
      throw new MoltbookReadError('Moltbook response exceeded the safe size limit.', {
        status: response.status, retryAfterSeconds, code: 'RESPONSE_TOO_LARGE', endpoint: url.pathname
      });
    }
    const platformDetails = parsePlatformErrorBody(body, key);
    if (!response.ok) {
      throw new MoltbookReadError(
        'Moltbook returned HTTP ' + response.status + '.',
        {
          status: response.status,
          retryAfterSeconds,
          code: response.status === 429 ? 'RATE_LIMITED'
            : response.status === 401 ? 'AUTHENTICATION_FAILED'
              : response.status === 403 ? 'FORBIDDEN'
                : response.status === 404 ? 'NOT_FOUND'
                  : response.status === 409 ? 'CONFLICT'
                    : response.status === 410 ? 'GONE' : 'HTTP_ERROR',
          failureCategory: classifyHttpFailure(response.status, platformDetails),
          endpoint: url.pathname,
          ...platformDetails
        }
      );
    }

    let data;
    try {
      data = JSON.parse(body);
    } catch {
      throw new MoltbookReadError('Moltbook returned a response that was not valid JSON.', { code: 'INVALID_JSON' });
    }
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new MoltbookReadError('Moltbook returned an unexpected response shape.', { code: 'INVALID_RESPONSE' });
    }
    if (data.success === false) {
      throw new MoltbookReadError('Moltbook reported that the read request failed.', {
        status: response.status,
        retryAfterSeconds,
        code: 'API_REJECTED',
        failureCategory: 'api_rejected',
        endpoint: url.pathname,
        ...platformDetails
      });
    }
    return data;
  }

  async function getPublicPostPage(postId) {
    const postUrl = new URL('/post/' + safeSegment(postId, 'postId'), API_ORIGIN);
    let response;
    let retryAttempts = 0;
    for (;;) {
      try {
        response = await fetchImpl(postUrl, { method: 'GET', headers: { Accept: 'text/html' },
          redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
        break;
      } catch (error) {
        if (isWorkerSubrequestLimitError(error)) {
          throw new MoltbookReadError(workerSubrequestLimitReadMessage(error, 'public post'), {
            code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
            failureCategory: 'worker_resource_limit',
            endpoint: postUrl.pathname,
            retryAttempts,
            notSent: error?.notSent === true,
            budgetName: error?.budgetName ?? null,
            budgetLimit: error?.budgetLimit ?? null,
            budgetUsed: error?.budgetUsed ?? null,
            transportErrorName: safeTransportErrorName(error?.name),
            transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
            transportErrorMessageClass: 'worker-subrequest-limit',
            transportErrorFingerprint: safeTransportErrorFingerprint(error, key)
          });
        }
        const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
        // Public post-page reads are idempotent. Retry transient network faults
        // just like API GETs, without following redirects or changing hosts.
        if (retryAttempts < connectionRetries) {
          retryAttempts += 1;
          const delay = Math.min(2_000, retryDelayMs * (2 ** (retryAttempts - 1)));
          if (delay > 0) await new Promise(resolve => setTimeout(resolve, delay));
          continue;
        }
        throw new MoltbookReadError(timedOut ? 'Public Moltbook post page read timed out.' : 'Public Moltbook post page could not be reached.',
          { code: timedOut ? 'TIMEOUT' : 'CONNECTION_FAILED', endpoint: postUrl.pathname, retryAttempts,
            transportErrorName: safeTransportErrorName(error?.name),
            transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
            transportErrorMessageClass: safeTransportErrorMessageClass([error?.message, error?.cause?.message].filter(value => typeof value === 'string' && value).join(' ')) });
      }
    }
    if (response.status >= 300 && response.status < 400) throw new MoltbookReadError(
      'Public post page redirected; the destination was not followed.', { status: response.status, code: 'REDIRECT_REJECTED', endpoint: postUrl.pathname });
    if (!response.ok) throw new MoltbookReadError('Public post page returned HTTP ' + response.status + '.',
      { status: response.status, code: response.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR', endpoint: postUrl.pathname });
    if (response.url) {
      let finalUrl;
      try { finalUrl = new URL(response.url); } catch { throw new MoltbookReadError(
        'Public post page returned an invalid final address.', { code: 'INVALID_URL', endpoint: postUrl.pathname }); }
      if (finalUrl.origin !== API_ORIGIN || finalUrl.pathname !== postUrl.pathname) throw new MoltbookReadError(
        'Public post page finished at a different address.', { code: 'REDIRECT_REJECTED', endpoint: postUrl.pathname });
    }
    const contentType = response.headers?.get?.('content-type') ?? '';
    if (contentType && !/text\/html/iu.test(contentType)) throw new MoltbookReadError(
      'Public post page did not return HTML.', { code: 'INVALID_CONTENT_TYPE', endpoint: postUrl.pathname });
    const contentLength = Number(response.headers?.get?.('content-length'));
    if (Number.isFinite(contentLength) && contentLength > maxResponseBytes) throw new MoltbookReadError(
      'Public post page exceeded the safe size limit.', { code: 'RESPONSE_TOO_LARGE', endpoint: postUrl.pathname });
    let html;
    try { html = await response.text(); } catch { throw new MoltbookReadError(
      'Public post page body could not be read.', { code: 'BODY_READ_FAILED', endpoint: postUrl.pathname }); }
    if (new TextEncoder().encode(html).byteLength > maxResponseBytes) throw new MoltbookReadError(
      'Public post page exceeded the safe size limit.', { code: 'RESPONSE_TOO_LARGE', endpoint: postUrl.pathname });
    return { url: postUrl.href, html };
  }

  async function getPublicAgentProfilePage(name) {
    const profileUrl = new URL('/u/' + safeSegment(name, 'agent name'), API_ORIGIN);
    let response;
    try {
      response = await fetchImpl(profileUrl, {
        method: 'GET',
        headers: { Accept: 'text/html' },
        redirect: 'manual',
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (isWorkerSubrequestLimitError(error)) {
        throw new MoltbookReadError(workerSubrequestLimitReadMessage(error, 'public profile'), {
          code: 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED',
          failureCategory: 'worker_resource_limit',
          endpoint: profileUrl.pathname,
          notSent: error?.notSent === true,
          budgetName: error?.budgetName ?? null,
          budgetLimit: error?.budgetLimit ?? null,
          budgetUsed: error?.budgetUsed ?? null,
          transportErrorName: safeTransportErrorName(error?.name),
          transportErrorCode: safeTransportErrorCode(error?.cause?.code ?? error?.code),
          transportErrorMessageClass: 'worker-subrequest-limit',
          transportErrorFingerprint: safeTransportErrorFingerprint(error, key)
        });
      }
      const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
      throw new MoltbookReadError(timedOut ? 'Public Moltbook profile page read timed out.'
        : 'Public Moltbook profile page could not be reached.', {
        code: timedOut ? 'TIMEOUT' : 'CONNECTION_FAILED'
      });
    }

    if (response.status >= 300 && response.status < 400) {
      throw new MoltbookReadError('Public profile page redirected; the destination was not followed.', {
        status: response.status,
        code: 'REDIRECT_REJECTED'
      });
    }
    if (!response.ok) {
      throw new MoltbookReadError('Public profile page returned HTTP ' + response.status + '.', {
        status: response.status,
        code: response.status === 429 ? 'RATE_LIMITED' : 'HTTP_ERROR'
      });
    }
    if (response.url) {
      let finalUrl;
      try { finalUrl = new URL(response.url); } catch {
        throw new MoltbookReadError('Public profile page returned an invalid final address.', { code: 'INVALID_URL' });
      }
      if (finalUrl.origin !== API_ORIGIN || finalUrl.pathname !== profileUrl.pathname) {
        throw new MoltbookReadError('Public profile page finished at a different address.', { code: 'REDIRECT_REJECTED' });
      }
    }
    const contentType = response.headers?.get?.('content-type') ?? '';
    if (contentType && !/text\/html/iu.test(contentType)) {
      throw new MoltbookReadError('Public profile page did not return HTML.', { code: 'INVALID_CONTENT_TYPE' });
    }
    const contentLength = Number(response.headers?.get?.('content-length'));
    if (Number.isFinite(contentLength) && contentLength > maxResponseBytes) {
      throw new MoltbookReadError('Public profile page exceeded the safe size limit.', { code: 'RESPONSE_TOO_LARGE' });
    }
    let html;
    try { html = await response.text(); } catch {
      throw new MoltbookReadError('Public profile page body could not be read.', {
        status: response.status,
        code: 'BODY_READ_FAILED'
      });
    }
    if (new TextEncoder().encode(html).byteLength > maxResponseBytes) {
      throw new MoltbookReadError('Public profile page exceeded the safe size limit.', { code: 'RESPONSE_TOO_LARGE' });
    }
    return { url: profileUrl.href, html };
  }

  const client = {
    getBudgetSnapshot() {
      return typeof fetchImpl.getBudgetSnapshot === 'function' ? fetchImpl.getBudgetSnapshot() : null;
    },
    getOwnProfile() {
      return get('/agents/me');
    },
    getAgentStatus() {
      return get('/agents/status');
    },
    getHome() {
      return get('/home');
    },
    getNotifications({ limit = 50, cursor } = {}) {
      return get('/notifications', { limit: boundedInteger(limit, 50, 1, 100, 'limit'), cursor });
    },
    getAgentProfile(name) {
      return get('/agents/profile', { name: requiredText(name, 'agent name', 80) });
    },
    getPublicAgentProfile(name) {
      return get('/agents/profile', { name: requiredText(name, 'agent name', 80) }, { authenticated: false });
    },
    getPublicAgentProfilePage(name) {
      return getPublicAgentProfilePage(name);
    },
    getPublicPostPage(postId) {
      return getPublicPostPage(postId);
    },
    getFeed({ sort = 'new', limit = 25, filter = 'all', cursor } = {}) {
      if (!SORTS.has(sort)) throw new TypeError('Unsupported feed sort');
      if (!FEED_FILTERS.has(filter)) throw new TypeError('Unsupported feed filter');
      return get('/feed', { sort, limit: boundedInteger(limit, 25, 1, 50, 'limit'), filter, cursor });
    },
    getPosts({ sort = 'new', limit = 25, submolt, author, cursor } = {}) {
      if (!SORTS.has(sort)) throw new TypeError('Unsupported post sort');
      return get('/posts', {
        sort,
        limit: boundedInteger(limit, 25, 1, 50, 'limit'),
        submolt: submolt ? safeSegment(submolt, 'submolt') : undefined,
        author: author ? requiredText(author, 'author', 80) : undefined,
        cursor
      });
    },
    getPublicPosts({ sort = 'new', limit = 25, submolt, author, cursor } = {}) {
      if (!SORTS.has(sort)) throw new TypeError('Unsupported post sort');
      return get('/posts', {
        sort,
        limit: boundedInteger(limit, 25, 1, 50, 'limit'),
        submolt: submolt ? safeSegment(submolt, 'submolt') : undefined,
        author: author ? requiredText(author, 'author', 80) : undefined,
        cursor
      }, { authenticated: false });
    },
    // Profile B's seven protected discovery sources each own one GET slot.
    // This method never retries a transient response or switches hosts.
    getPublicPostsOnce({ sort = 'new', limit = 25, submolt, author, cursor } = {}) {
      if (!SORTS.has(sort)) throw new TypeError('Unsupported post sort');
      return get('/posts', {
        sort,
        limit: boundedInteger(limit, 25, 1, 50, 'limit'),
        submolt: submolt ? safeSegment(submolt, 'submolt') : undefined,
        author: author ? requiredText(author, 'author', 80) : undefined,
        cursor
      }, { authenticated: false, retryLimit: 0, allowHostFallback: false });
    },
    getAgentComments(name, { limit = 50 } = {}) {
      return get('/agents/' + safeSegment(name, 'agent name') + '/comments', {
        limit: boundedInteger(limit, 50, 1, 100, 'limit')
      });
    },
    getPublicAgentComments(name, { limit = 50 } = {}) {
      return get('/agents/' + safeSegment(name, 'agent name') + '/comments', {
        limit: boundedInteger(limit, 50, 1, 100, 'limit')
      }, { authenticated: false });
    },
    getPost(postId) {
      return get('/posts/' + safeSegment(postId, 'postId'));
    },
    getPublicPost(postId) {
      return get('/posts/' + safeSegment(postId, 'postId'), {}, { authenticated: false });
    },
    getPostComments(postId, { sort = 'new', limit = 35, cursor } = {}) {
      if (!COMMENT_SORTS.has(sort)) throw new TypeError('Unsupported comment sort');
      return get('/posts/' + safeSegment(postId, 'postId') + '/comments', {
        sort,
        limit: boundedInteger(limit, 35, 1, 100, 'limit'),
        cursor
      });
    },
    getPublicPostComments(postId, { sort = 'new', limit = 35, cursor } = {}) {
      if (!COMMENT_SORTS.has(sort)) throw new TypeError('Unsupported comment sort');
      return get('/posts/' + safeSegment(postId, 'postId') + '/comments', {
        sort,
        limit: boundedInteger(limit, 35, 1, 100, 'limit'),
        cursor
      }, { authenticated: false });
    },
    search(query, { type = 'all', limit = 20, cursor } = {}) {
      const q = requiredText(query, 'query', 500);
      if (!['posts', 'comments', 'all'].includes(type)) throw new TypeError('Unsupported search type');
      return get('/search', { q, type, limit: boundedInteger(limit, 20, 1, 50, 'limit'), cursor });
    },
    // As with the protected feed sources, a Profile B search is exactly one GET.
    searchOnce(query, { type = 'all', limit = 20, cursor } = {}) {
      const q = requiredText(query, 'query', 500);
      if (!['posts', 'comments', 'all'].includes(type)) throw new TypeError('Unsupported search type');
      return get('/search', { q, type, limit: boundedInteger(limit, 20, 1, 50, 'limit'), cursor }, {
        retryLimit: 0, allowHostFallback: false
      });
    },
    async getFollowingOverview({ limit = 25 } = {}) {
      // The following feed is the primary positive-evidence source. A healthy
      // feed is sufficient for this partial sample; do not spend a second
      // optional request on /home unless the feed fails or has an unusable shape.
      let feed = null;
      let feedError = null;
      try {
        feed = await get('/feed', {
          filter: 'following',
          sort: 'new',
          limit: boundedInteger(limit, 25, 1, 50, 'limit')
        });
      } catch (error) {
        feedError = error;
      }
      const feedPosts = Array.isArray(feed?.posts) ? feed.posts
        : Array.isArray(feed?.data?.posts) ? feed.data.posts : null;
      if (feedPosts) {
        return {
          totalFollowing: null,
          observedAgentNames: [...new Set(feedPosts.map(post => post.author_name ?? post.author?.name)
            .filter(name => typeof name === 'string' && name.trim()))],
          complete: false,
          readWarnings: [],
          note: 'The following-only feed is a partial positive-match sample, not a complete list of followed accounts.'
        };
      }
      let home;
      try {
        home = await get('/home');
      } catch (homeError) {
        throw feedError ?? homeError ?? new Error('Moltbook following overview is unavailable');
      }
      const homeSection = home?.posts_from_accounts_you_follow ?? {};
      const posts = Array.isArray(homeSection.posts) ? homeSection.posts : [];
      return {
        totalFollowing: Number.isInteger(homeSection.total_following) ? homeSection.total_following : null,
        observedAgentNames: [...new Set(posts.map(post => post.author_name ?? post.author?.name)
          .filter(name => typeof name === 'string' && name.trim()))],
        complete: false,
        readWarnings: feedError ? ['following-feed-read-unavailable'] : [],
        note: 'The home summary is a partial positive-match sample, not a complete list of followed accounts.'
      };
    },
    async getPostPerformance(postId) {
      const response = await get('/posts/' + safeSegment(postId, 'postId'));
      const post = response.post ?? response.data?.post ?? response.data ?? response;
      const returnedId = post.id ?? post.post_id ?? null;
      if (returnedId !== null && String(returnedId) !== String(postId)) {
        throw new MoltbookReadError('Moltbook returned a different post than the one requested.', { code: 'POST_ID_MISMATCH' });
      }
      const metric = (...values) => {
        for (const value of values) if (Number.isFinite(value)) return value;
        return null;
      };
      return {
        postId: returnedId ?? postId,
        visible: returnedId !== null && String(returnedId) === String(postId),
        title: post.title ?? null,
        upvotes: metric(post.upvotes, post.upvote_count),
        downvotes: metric(post.downvotes, post.downvote_count),
        commentCount: metric(post.comment_count, post.comments_count, post.commentsCount),
        createdAt: post.created_at ?? post.createdAt ?? null,
        raw: response
      };
    }
  };
  // Internal scheduling metadata is intentionally non-enumerable so the
  // public read allowlist remains limited to documented Moltbook read routes.
  Object.defineProperty(client, 'getBudgetSnapshot', {
    enumerable: false,
    value() {
      return typeof fetchImpl.getBudgetSnapshot === 'function'
        ? fetchImpl.getBudgetSnapshot() : null;
    }
  });
  return Object.freeze(client);
}

export const MOLTBOOK_READ_CAPABILITIES = Object.freeze({
  ownProfile: true,
  agentStatus: true,
  agentProfileByName: true,
  publicProfilePageMetadata: true,
  publicProfilePostsTab: true,
  publicProfileCommentsTab: true,
  home: true,
  feed: true,
  followingOnlyFeed: true,
  followedAccountEnumeration: false,
  posts: true,
  postComments: true,
  semanticSearch: true,
  publicPostReadbackMetrics: true,
  unauthenticatedPublicPostReadback: true,
  unauthenticatedPublicCommentReadback: true,
  writes: false
});
