const TRUSTED_HOSTS = new Set(['www.moltbook.com']);
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export class MoltbookRedirectError extends Error {
  constructor(message = 'Moltbook redirected to an address that is not approved.') {
    super(message);
    this.name = 'MoltbookRedirectError';
    this.code = 'REDIRECT_REJECTED';
  }
}

function assertTrustedApiUrl(value, allowedHosts = TRUSTED_HOSTS) {
  const url = value instanceof URL ? value : new URL(value);
  if (url.protocol !== 'https:' || !allowedHosts.has(url.hostname) ||
      url.username || url.password || (url.port && url.port !== '443') || !url.pathname.startsWith('/api/v1/')) {
    throw new MoltbookRedirectError();
  }
  return url;
}

/**
 * Cloudflare Workers accepts only "manual" or "follow" for fetch redirects.
 * Follow redirects ourselves so the bearer key can only reach Moltbook's
 * official hosts and API paths. POST requests follow only 307/308, which
 * preserve the original method and body.
 */
export async function fetchMoltbookApi(fetchImpl, input, options = {}, { maxRedirects = 3, allowedHosts = [...TRUSTED_HOSTS] } = {}) {
  if (typeof fetchImpl !== 'function') throw new TypeError('fetch implementation is required');
  if (!Number.isInteger(maxRedirects) || maxRedirects < 0 || maxRedirects > 5) {
    throw new TypeError('maxRedirects must be an integer from 0 to 5');
  }

  const approvedHosts = new Set(allowedHosts);
  if ([...approvedHosts].some(host => !TRUSTED_HOSTS.has(host) && host !== 'moltbook.com')) {
    throw new TypeError('Only approved Moltbook hosts may be enabled');
  }
  let target = assertTrustedApiUrl(input, approvedHosts);
  const method = String(options.method ?? 'GET').toUpperCase();

  for (let redirectCount = 0; redirectCount <= maxRedirects; redirectCount += 1) {
    const response = await fetchImpl(target.toString(), { ...options, redirect: 'manual' });
    if (!REDIRECT_STATUSES.has(response?.status)) return response;

    const location = response.headers?.get?.('location');
    if (!location || redirectCount >= maxRedirects) throw new MoltbookRedirectError();
    if (method !== 'GET' && method !== 'HEAD' && ![307, 308].includes(response.status)) {
      throw new MoltbookRedirectError('Moltbook returned a redirect that could change a write request.');
    }

    let next;
    try { next = assertTrustedApiUrl(new URL(location, target), approvedHosts); }
    catch { throw new MoltbookRedirectError(); }
    target = next;
  }

  throw new MoltbookRedirectError();
}
