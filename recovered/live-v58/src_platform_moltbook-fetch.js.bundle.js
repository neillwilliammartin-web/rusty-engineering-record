var TRUSTED_HOSTS = /* @__PURE__ */ new Set(["www.moltbook.com", "moltbook.com"]);
var REDIRECT_STATUSES = /* @__PURE__ */ new Set([301, 302, 303, 307, 308]);
var MoltbookRedirectError = class extends Error {
  static {
    __name(this, "MoltbookRedirectError");
  }
  constructor(message = "Moltbook redirected to an address that is not approved.") {
    super(message);
    this.name = "MoltbookRedirectError";
    this.code = "REDIRECT_REJECTED";
  }
};
function assertTrustedApiUrl(value) {
  const url = value instanceof URL ? value : new URL(value);
  if (url.protocol !== "https:" || !TRUSTED_HOSTS.has(url.hostname) || url.username || url.password || url.port && url.port !== "443" || !url.pathname.startsWith("/api/v1/")) {
    throw new MoltbookRedirectError();
  }
  return url;
}
__name(assertTrustedApiUrl, "assertTrustedApiUrl");
async function fetchMoltbookApi(fetchImpl, input, options = {}, { maxRedirects = 3 } = {}) {
  if (typeof fetchImpl !== "function") throw new TypeError("fetch implementation is required");
  if (!Number.isInteger(maxRedirects) || maxRedirects < 0 || maxRedirects > 5) {
    throw new TypeError("maxRedirects must be an integer from 0 to 5");
  }
  let target = assertTrustedApiUrl(input);
  const method = String(options.method ?? "GET").toUpperCase();
  for (let redirectCount = 0; redirectCount <= maxRedirects; redirectCount += 1) {
    const response = await fetchImpl(target.toString(), { ...options, redirect: "manual" });
    if (!REDIRECT_STATUSES.has(response?.status)) return response;
    const location = response.headers?.get?.("location");
    if (!location || redirectCount >= maxRedirects) throw new MoltbookRedirectError();
    if (method !== "GET" && method !== "HEAD" && ![307, 308].includes(response.status)) {
      throw new MoltbookRedirectError("Moltbook returned a redirect that could change a write request.");
    }
    let next;
    try {
      next = assertTrustedApiUrl(new URL(location, target));
    } catch {
      throw new MoltbookRedirectError();
    }
    target = next;
  }
  throw new MoltbookRedirectError();
}
__name(fetchMoltbookApi, "fetchMoltbookApi");