var API_ORIGIN = "https://www.moltbook.com";
var API_BASE = API_ORIGIN + "/api/v1";
var DEFAULT_TIMEOUT_MS = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES = 1e6;
var SORTS = /* @__PURE__ */ new Set(["hot", "new", "top", "rising"]);
var COMMENT_SORTS = /* @__PURE__ */ new Set(["best", "new", "old"]);
var FEED_FILTERS = /* @__PURE__ */ new Set(["all", "following"]);
function requiredText3(value, name, maxLength = 200) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(requiredText3, "requiredText");
function safeSegment(value, name) {
  const segment = requiredText3(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(segment)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(segment);
}
__name(safeSegment, "safeSegment");
function boundedInteger(value, fallback, min, max, name) {
  if (value === void 0 || value === null) return fallback;
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new TypeError(name + " must be an integer from " + min + " to " + max);
  }
  return value;
}
__name(boundedInteger, "boundedInteger");
var MoltbookReadError = class extends Error {
  static {
    __name(this, "MoltbookReadError");
  }
  constructor(message, { status = null, retryAfterSeconds = null, code = "READ_FAILED" } = {}) {
    super(message);
    this.name = "MoltbookReadError";
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
    this.code = code;
  }
};
function createMoltbookReadClient({
  apiKey,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES
} = {}) {
  const key = requiredText3(apiKey, "apiKey", 512);
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function get(path, params = {}) {
    const url = new URL(API_BASE + path);
    for (const [name, value] of Object.entries(params)) {
      if (value !== void 0 && value !== null && value !== "") url.searchParams.set(name, String(value));
    }
    if (url.origin !== "https://www.moltbook.com" || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookReadError("Refused a request outside the official Moltbook API host.", { code: "HOST_BLOCKED" });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "GET",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json"
        },
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookReadError("Moltbook redirected to an unapproved address.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookReadError(timedOut ? "Moltbook read timed out." : "Moltbook read could not connect.", {
        code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED"
      });
    }
    const retryHeader = response.headers?.get?.("retry-after");
    const retryAfterSeconds = retryHeader && /^\d+$/u.test(retryHeader) ? Number(retryHeader) : null;
    if (!response.ok) {
      throw new MoltbookReadError("Moltbook returned HTTP " + response.status + ".", {
        status: response.status,
        retryAfterSeconds,
        code: response.status === 429 ? "RATE_LIMITED" : "HTTP_ERROR"
      });
    }
    const contentLength = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxResponseBytes) {
      throw new MoltbookReadError("Moltbook response exceeded the safe size limit.", { code: "RESPONSE_TOO_LARGE" });
    }
    let body;
    try {
      body = await response.text();
    } catch {
      throw new MoltbookReadError("Moltbook response body could not be read.", {
        status: response.status,
        retryAfterSeconds,
        code: "BODY_READ_FAILED"
      });
    }
    if (new TextEncoder().encode(body).byteLength > maxResponseBytes) {
      throw new MoltbookReadError("Moltbook response exceeded the safe size limit.", { code: "RESPONSE_TOO_LARGE" });
    }
    let data;
    try {
      data = JSON.parse(body);
    } catch {
      throw new MoltbookReadError("Moltbook returned a response that was not valid JSON.", { code: "INVALID_JSON" });
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new MoltbookReadError("Moltbook returned an unexpected response shape.", { code: "INVALID_RESPONSE" });
    }
    if (data.success === false) {
      throw new MoltbookReadError("Moltbook reported that the read request failed.", { code: "API_REJECTED" });
    }
    return data;
  }
  __name(get, "get");
  async function getPublicAgentProfilePage(name) {
    const profileUrl = new URL("/u/" + safeSegment(name, "agent name"), API_ORIGIN);
    let response;
    try {
      response = await fetchImpl(profileUrl, {
        method: "GET",
        headers: { Accept: "text/html" },
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookReadError(timedOut ? "Public Moltbook profile page read timed out." : "Public Moltbook profile page could not be reached.", {
        code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED"
      });
    }
    if (response.status >= 300 && response.status < 400) {
      throw new MoltbookReadError("Public profile page redirected; the destination was not followed.", {
        status: response.status,
        code: "REDIRECT_REJECTED"
      });
    }
    if (!response.ok) {
      throw new MoltbookReadError("Public profile page returned HTTP " + response.status + ".", {
        status: response.status,
        code: response.status === 429 ? "RATE_LIMITED" : "HTTP_ERROR"
      });
    }
    if (response.url) {
      let finalUrl;
      try {
        finalUrl = new URL(response.url);
      } catch {
        throw new MoltbookReadError("Public profile page returned an invalid final address.", { code: "INVALID_URL" });
      }
      if (finalUrl.origin !== API_ORIGIN || finalUrl.pathname !== profileUrl.pathname) {
        throw new MoltbookReadError("Public profile page finished at a different address.", { code: "REDIRECT_REJECTED" });
      }
    }
    const contentType = response.headers?.get?.("content-type") ?? "";
    if (contentType && !/text\/html/iu.test(contentType)) {
      throw new MoltbookReadError("Public profile page did not return HTML.", { code: "INVALID_CONTENT_TYPE" });
    }
    const contentLength = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(contentLength) && contentLength > maxResponseBytes) {
      throw new MoltbookReadError("Public profile page exceeded the safe size limit.", { code: "RESPONSE_TOO_LARGE" });
    }
    let html;
    try {
      html = await response.text();
    } catch {
      throw new MoltbookReadError("Public profile page body could not be read.", {
        status: response.status,
        code: "BODY_READ_FAILED"
      });
    }
    if (new TextEncoder().encode(html).byteLength > maxResponseBytes) {
      throw new MoltbookReadError("Public profile page exceeded the safe size limit.", { code: "RESPONSE_TOO_LARGE" });
    }
    return { url: profileUrl.href, html };
  }
  __name(getPublicAgentProfilePage, "getPublicAgentProfilePage");
  return Object.freeze({
    getOwnProfile() {
      return get("/agents/me");
    },
    getHome() {
      return get("/home");
    },
    getNotifications() {
      return get("/notifications");
    },
    getAgentProfile(name) {
      return get("/agents/profile", { name: requiredText3(name, "agent name", 80) });
    },
    getPublicAgentProfilePage(name) {
      return getPublicAgentProfilePage(name);
    },
    getFeed({ sort = "new", limit = 25, filter = "all", cursor } = {}) {
      if (!SORTS.has(sort)) throw new TypeError("Unsupported feed sort");
      if (!FEED_FILTERS.has(filter)) throw new TypeError("Unsupported feed filter");
      return get("/feed", { sort, limit: boundedInteger(limit, 25, 1, 50, "limit"), filter, cursor });
    },
    getPosts({ sort = "new", limit = 25, submolt, author, cursor } = {}) {
      if (!SORTS.has(sort)) throw new TypeError("Unsupported post sort");
      return get("/posts", {
        sort,
        limit: boundedInteger(limit, 25, 1, 50, "limit"),
        submolt: submolt ? safeSegment(submolt, "submolt") : void 0,
        author: author ? requiredText3(author, "author", 80) : void 0,
        cursor
      });
    },
    getAgentComments(name, { limit = 50 } = {}) {
      return get("/agents/" + safeSegment(name, "agent name") + "/comments", {
        limit: boundedInteger(limit, 50, 1, 100, "limit")
      });
    },
    getPost(postId2) {
      return get("/posts/" + safeSegment(postId2, "postId"));
    },
    getPostComments(postId2, { sort = "new", limit = 35, cursor } = {}) {
      if (!COMMENT_SORTS.has(sort)) throw new TypeError("Unsupported comment sort");
      return get("/posts/" + safeSegment(postId2, "postId") + "/comments", {
        sort,
        limit: boundedInteger(limit, 35, 1, 100, "limit"),
        cursor
      });
    },
    search(query, { type = "all", limit = 20, cursor } = {}) {
      const q = requiredText3(query, "query", 500);
      if (!["posts", "comments", "all"].includes(type)) throw new TypeError("Unsupported search type");
      return get("/search", { q, type, limit: boundedInteger(limit, 20, 1, 50, "limit"), cursor });
    },
    async getFollowingOverview({ limit = 25 } = {}) {
      const home = await get("/home");
      const feed = await get("/feed", {
        filter: "following",
        sort: "new",
        limit: boundedInteger(limit, 25, 1, 50, "limit")
      });
      const homeSection = home.posts_from_accounts_you_follow ?? {};
      const posts = [
        ...Array.isArray(homeSection.posts) ? homeSection.posts : [],
        ...Array.isArray(feed.posts) ? feed.posts : Array.isArray(feed.data?.posts) ? feed.data.posts : []
      ];
      const names = [...new Set(posts.map((post) => post.author_name ?? post.author?.name).filter((name) => typeof name === "string" && name.trim()))];
      const totalFollowing = Number.isInteger(homeSection.total_following) ? homeSection.total_following : null;
      return {
        totalFollowing,
        observedAgentNames: names,
        complete: false,
        note: "Moltbook exposes a following-only feed and a home summary here; neither guarantees a complete list of followed accounts."
      };
    },
    async getPostPerformance(postId2) {
      const response = await get("/posts/" + safeSegment(postId2, "postId"));
      const post = response.post ?? response.data?.post ?? response.data ?? response;
      const returnedId = post.id ?? post.post_id ?? null;
      if (returnedId !== null && String(returnedId) !== String(postId2)) {
        throw new MoltbookReadError("Moltbook returned a different post than the one requested.", { code: "POST_ID_MISMATCH" });
      }
      const metric = /* @__PURE__ */ __name((...values) => {
        for (const value of values) if (Number.isFinite(value)) return value;
        return null;
      }, "metric");
      return {
        postId: returnedId ?? postId2,
        visible: returnedId !== null && String(returnedId) === String(postId2),
        title: post.title ?? null,
        upvotes: metric(post.upvotes, post.upvote_count),
        downvotes: metric(post.downvotes, post.downvote_count),
        commentCount: metric(post.comment_count, post.comments_count, post.commentsCount),
        createdAt: post.created_at ?? post.createdAt ?? null,
        raw: response
      };
    }
  });
}
__name(createMoltbookReadClient, "createMoltbookReadClient");
var MOLTBOOK_READ_CAPABILITIES = Object.freeze({
  ownProfile: true,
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
  writes: false
});