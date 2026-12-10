var API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 charsvar API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 charsvar API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 charsvar API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 charsvar API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 charsvar API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 charsvar API_ORIGIN2 = "https://www.moltbook.com";
var API_BASE3 = API_ORIGIN2 + "/api/v1";
var DEFAULT_TIMEOUT_MS2 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES2 = 1e6;
var MATCH_WINDOW_MS = 5 * 6e4;
var MAX_PROFILE_FEED_ITEMS = 10;
var MAX_RENDERED_PROFILE_POSTS = 20;
var MAX_PROFILE_ITEM_TEXT_LENGTH = 4e3;
function text4(value, name, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(name + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(text4, "text");
function safeSegment2(value, name) {
  const item = text4(value, name, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(item)) throw new TypeError(name + " contains unsupported characters");
  return encodeURIComponent(item);
}
__name(safeSegment2, "safeSegment");
function object(value) {
  return value && typeof value === "object" && !Array.isArray(value) ? value : null;
}
__name(object, "object");
function rootData(response) {
  const value = object(response);
  if (!value) return null;
  return object(value.data) ?? value;
}
__name(rootData, "rootData");
function ownAgent(response) {
  const root = rootData(response);
  return object(root?.agent) ?? object(root?.data?.agent) ?? root;
}
__name(ownAgent, "ownAgent");
function authorName(item) {
  return item?.author?.name ?? item?.author_name ?? item?.agent?.name ?? item?.created_by?.name ?? item?.username ?? null;
}
__name(authorName, "authorName");
function contentOf(item) {
  return item?.content ?? item?.text ?? item?.body ?? null;
}
__name(contentOf, "contentOf");
function createdAtOf(item) {
  return item?.created_at ?? item?.createdAt ?? item?.posted_at ?? item?.timestamp ?? null;
}
__name(createdAtOf, "createdAtOf");
function stripHtml(value) {
  return String(value ?? "").replace(/<script\b[\s\S]*?<\/script>/giu, " ").replace(/<style\b[\s\S]*?<\/style>/giu, " ").replace(/<[^>]+>/gu, " ").replace(/&nbsp;/giu, " ").replace(/&amp;/giu, "&").replace(/&quot;/giu, '"').replace(/&#39;|&apos;/giu, "'").replace(/\s+/gu, " ").trim();
}
__name(stripHtml, "stripHtml");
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
__name(publicProfileMetaContent, "publicProfileMetaContent");
function parseMoltbookPublicProfileIdentity(html, expectedAgent) {
  if (typeof html !== "string" || html.length > 1e6 || typeof expectedAgent !== "string" || !/^[A-Za-z0-9_-]{1,80}$/u.test(expectedAgent)) {
    return { available: false, reason: "public-profile-html-unavailable" };
  }
  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/iu);
  const title = stripHtml(titleMatch?.[1] ?? "");
  const openGraphTitle = stripHtml(publicProfileMetaContent(html, "og:title") ?? "");
  const canonical = publicProfileMetaContent(html, "og:url");
  let parsed;
  try {
    parsed = new URL(canonical);
  } catch {
    return { available: false, reason: "public-profile-canonical-url-missing-or-invalid" };
  }
  const expectedPath = "/u/" + encodeURIComponent(expectedAgent);
  const validUrl = parsed.protocol === "https:" && ["moltbook.com", "www.moltbook.com"].includes(parsed.hostname.toLowerCase()) && parsed.pathname === expectedPath && !parsed.search && !parsed.hash;
  const expectedTitle = "u/" + expectedAgent + " | moltbook";
  if (title.toLowerCase() !== expectedTitle.toLowerCase() || openGraphTitle && openGraphTitle.toLowerCase() !== expectedTitle.toLowerCase() || !validUrl) {
    return {
      available: false,
      reason: "public-profile-identity-metadata-mismatch",
      actualTitle: title || null,
      actualUrl: canonical ?? null
    };
  }
  return {
    available: true,
    profileName: "u/" + expectedAgent,
    publicUrl: "https://www.moltbook.com" + expectedPath,
    canonicalUrl: parsed.href
  };
}
__name(parseMoltbookPublicProfileIdentity, "parseMoltbookPublicProfileIdentity");
function verificationStatusOf(item) {
  const row = object(item) ?? {};
  const status = row.verification_status ?? row.verificationStatus;
  if (typeof status === "string" && status.trim()) return status.trim().toLowerCase();
  if (row.verified === true || row.is_verified === true || row.isVerified === true) return "verified";
  if (row.verified === false || row.is_verified === false || row.isVerified === false) return "unverified";
  return "unknown";
}
__name(verificationStatusOf, "verificationStatusOf");
function publicProfileActivityItem(item, kind, expectedAgentId, expectedAgent) {
  const row = object(item) ?? {};
  const author = object(row.author) ?? object(row.agent) ?? {};
  const id = idOf(row);
  const authorId = author.id ?? row.author_id ?? row.agent_id ?? null;
  const authorLabel = author.name ?? authorName(row);
  const hasExpectedAgentId = typeof expectedAgentId === "string" && expectedAgentId.trim().length > 0;
  const authorConfirmed = hasExpectedAgentId ? Boolean(authorId && String(authorId) === String(expectedAgentId)) : authorLabel === expectedAgent;
  const verificationStatus = verificationStatusOf(row);
  const rawText = contentOf(row);
  const textValue = typeof rawText === "string" ? rawText : "";
  const maxTextLength = MAX_PROFILE_ITEM_TEXT_LENGTH;
  const postId2 = kind === "post" ? id ?? row.post_id ?? null : row.post_id ?? row.postId ?? row.post?.id ?? null;
  const publicUrl = postId2 && /^[A-Za-z0-9_-]+$/u.test(String(postId2)) ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(postId2)) : null;
  const createdAtRaw = createdAtOf(row);
  const createdAtMs = Date.parse(createdAtRaw ?? "");
  const createdAt = Number.isFinite(createdAtMs) ? new Date(createdAtMs).toISOString() : null;
  return {
    kind,
    id: id === null ? null : String(id),
    postId: postId2 === null ? null : String(postId2),
    parentCommentId: (row.parent_id ?? row.parentId ?? row.parent?.id ?? null) === null ? null : String(row.parent_id ?? row.parentId ?? row.parent?.id),
    title: typeof row.title === "string" ? row.title.slice(0, 300) : null,
    text: textValue.slice(0, maxTextLength),
    textTruncated: textValue.length > maxTextLength,
    submolt: typeof (row.submolt?.name ?? row.submolt_name ?? row.submolt) === "string" ? String(row.submolt?.name ?? row.submolt_name ?? row.submolt).slice(0, 80) : null,
    authorId: authorId === null ? null : String(authorId),
    authorName: typeof authorLabel === "string" ? authorLabel : null,
    authorConfirmed: authorConfirmed === true,
    createdAt,
    verificationStatus,
    publiclyListed: true,
    verificationPassed: verificationStatus === "verified",
    profileListedAndVerified: verificationStatus === "verified" && authorConfirmed === true && Boolean(id),
    publicUrl,
    individualReadback: "not-performed-by-profile-snapshot"
  };
}
__name(publicProfileActivityItem, "publicProfileActivityItem");
function idOf(item) {
  return item?.id ?? item?.post_id ?? item?.comment_id ?? null;
}
__name(idOf, "idOf");
function postRow(response) {
  const root = rootData(response);
  return object(root?.post) ?? object(root?.data?.post) ?? root;
}
__name(postRow, "postRow");
function rowsOf(response, key) {
  const root = rootData(response);
  const rows = root?.[key] ?? root?.data?.[key] ?? response?.[key];
  return Array.isArray(rows) ? rows : null;
}
__name(rowsOf, "rowsOf");
function flattenComments(rows) {
  const output = [];
  const stack = rows.map((item) => ({ item, inheritedParentId: null }));
  const seen = /* @__PURE__ */ new Set();
  let cursor = 0;
  while (cursor < stack.length) {
    const { item, inheritedParentId } = stack[cursor++];
    if (!object(item) || seen.has(item)) continue;
    seen.add(item);
    const explicitParentId = item.parent_id ?? item.parentId ?? item.parent?.id ?? null;
    const effectiveParentId = explicitParentId ?? inheritedParentId;
    output.push(effectiveParentId && !explicitParentId ? { ...item, parent_id: effectiveParentId } : item);
    const ownId = idOf(item);
    if (Array.isArray(item.replies)) {
      for (const reply of item.replies) stack.push({ item: reply, inheritedParentId: ownId });
    }
  }
  return output;
}
__name(flattenComments, "flattenComments");
function matchesTimestamp(item, createdAt) {
  const itemMs = Date.parse(createdAtOf(item) ?? "");
  const intentMs = Date.parse(createdAt ?? "");
  return Number.isFinite(itemMs) && Number.isFinite(intentMs) && itemMs >= intentMs - 3e4 && itemMs <= intentMs + MATCH_WINDOW_MS;
}
__name(matchesTimestamp, "matchesTimestamp");
function responsePostId(response) {
  const root = rootData(response);
  const post = object(root?.post) ?? object(root?.data?.post) ?? root;
  return idOf(post) ?? root?.post_id ?? root?.id ?? null;
}
__name(responsePostId, "responsePostId");
function responseCommentId(response) {
  const root = rootData(response);
  const comment = object(root?.comment) ?? object(root?.data?.comment) ?? root;
  return idOf(comment) ?? root?.comment_id ?? root?.id ?? null;
}
__name(responseCommentId, "responseCommentId");
var MoltbookHeartbeatPlatformError = class extends Error {
  static {
    __name(this, "MoltbookHeartbeatPlatformError");
  }
  constructor(message, { status = null, code = "PLATFORM_ERROR" } = {}) {
    super(message);
    this.name = "MoltbookHeartbeatPlatformError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookHeartbeatPlatform({
  apiKey,
  agentName,
  agentId = null,
  defaultSubmolt,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS2,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES2
} = {}) {
  const key = text4(apiKey, "apiKey", 512);
  const expectedAgent = text4(agentName, "agentName", 80);
  const expectedAgentId = agentId === null ? null : text4(agentId, "agentId", 128);
  const authorMatches = /* @__PURE__ */ __name((item) => {
    const author = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
    const authorId = author?.id ?? item?.author_id ?? item?.agent_id ?? null;
    return authorName(item) === expectedAgent && (!expectedAgentId || authorId !== null && authorId !== void 0 && String(authorId) === expectedAgentId);
  }, "authorMatches");
  const submolt = text4(defaultSubmolt, "defaultSubmolt", 80);
  if (!readClient || typeof readClient.getOwnProfile !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getPost !== "function" || typeof readClient.getPostComments !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) {
    throw new TypeError("timeoutMs must be between 100 and 60000");
  }
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) {
    throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  }
  async function post(path, body) {
    const url = new URL(API_BASE3 + path);
    if (url.origin !== API_ORIGIN2 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookHeartbeatPlatformError("Request outside the official Moltbook API was refused.", {
        code: "HOST_BLOCKED"
      });
    }
    let response;
    try {
      response = await fetchMoltbookApi(fetchImpl, url, {
        method: "POST",
        headers: {
          Authorization: "Bearer " + key,
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookHeartbeatPlatformError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timedOut = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookHeartbeatPlatformError(
        timedOut ? "Moltbook write timed out; its result is unknown." : "Moltbook write connection failed; its result is unknown.",
        { code: timedOut ? "TIMEOUT" : "CONNECTION_FAILED" }
      );
    }
    const length = Number(response.headers?.get?.("content-length"));
    if (Number.isFinite(length) && length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let bodyText;
    try {
      bodyText = await response.text();
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response could not be read; its result is unknown.", {
        code: "RESPONSE_UNREADABLE"
      });
    }
    if (bodyText.length > maxResponseBytes) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write response was too large to check safely.", {
        code: "RESPONSE_TOO_LARGE"
      });
    }
    let data;
    try {
      data = bodyText ? JSON.parse(bodyText) : {};
    } catch {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned invalid JSON; its result is unknown.", {
        status: response.status,
        code: "INVALID_JSON"
      });
    }
    if (!object(data)) {
      throw new MoltbookHeartbeatPlatformError("Moltbook write returned an unexpected response shape.", {
        status: response.status,
        code: "INVALID_RESPONSE"
      });
    }
    return { response, data };
  }
  __name(post, "post");
  async function submit({ id, idempotencyKey, kind, sourceId, payload = {} } = {}) {
    const actionId = text4(id, "action id", 128);
    text4(idempotencyKey, "idempotencyKey", 256);
    if (!object(payload)) throw new TypeError("action payload must be an object");
    let path;
    let body;
    if (kind === "post") {
      const content = text4(payload.text ?? payload.content, "post content", 1e4);
      const postSubmolt = text4(payload.submolt ?? submolt, "post submolt", 80);
      const fallbackTitle = (typeof payload.ideaPremise === "string" && payload.ideaPremise.trim() ? payload.ideaPremise.trim() : content.split(/[.!?\n]/u).map((part) => part.trim()).find(Boolean) ?? content).slice(0, 300);
      const postTitle = text4(payload.title ?? fallbackTitle, "post title", 300);
      body = {
        submolt_name: postSubmolt,
        title: postTitle,
        content,
        ...typeof payload.url === "string" && payload.url.trim() ? { url: text4(payload.url, "post URL", 2e3) } : {}
      };
      path = "/posts";
    } else if (kind === "ordinary-comment" || kind === "notification-reply") {
      if (!isAiWritingProof(payload.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const postId2 = safeSegment2(payload.postId ?? sourceId, "postId");
      const content = text4(payload.text ?? payload.content, "comment content", 1e4);
      const parentCommentId = payload.parentCommentId ?? payload.parent_id ?? null;
      body = {
        content,
        ...parentCommentId ? { parent_id: safeSegment2(parentCommentId, "parentCommentId") } : {}
      };
      path = "/posts/" + postId2 + "/comments";
    } else {
      throw new TypeError("Unsupported Moltbook heartbeat action kind");
    }
    const result = await post(path, body);
    const challengeRequired = isMoltbookVerificationRequired(result.data);
    if (result.response.status === 429) {
      const retrySeconds = Number(result.data.retry_after_seconds ?? result.data.retry_after ?? null);
      const retryMinutes = Number(result.data.retry_after_minutes ?? null);
      const retry = Number.isFinite(retrySeconds) && retrySeconds > 0 ? retrySeconds : Number.isFinite(retryMinutes) && retryMinutes > 0 ? retryMinutes * 60 : null;
      return {
        accepted: false,
        notSent: true,
        rateLimited: true,
        retryAfterSeconds: retry,
        actionId
      };
    }
    if (result.response.status >= 500) {
      throw new MoltbookHeartbeatPlatformError("Moltbook returned a server error; the write result is unknown.", {
        status: result.response.status,
        code: "SERVER_ERROR"
      });
    }
    if (!result.response.ok || result.data.success === false) {
      return {
        accepted: false,
        actionId,
        status: result.response.status,
        reason: typeof result.data.error === "string" ? result.data.error : "Moltbook rejected the action."
      };
    }
    if (result.data.success !== true) {
      throw new MoltbookHeartbeatPlatformError("Moltbook did not clearly confirm that it accepted the action.", {
        status: result.response.status,
        code: "ACCEPTANCE_UNCONFIRMED"
      });
    }
    const verification = typeof verificationHandler === "function" ? await verificationHandler(result.data, { actionId, kind, createdAt: payload.createdAt ?? null }) : {
      status: challengeRequired ? "unresolved" : "not-required",
      verified: !challengeRequired,
      verificationRequired: challengeRequired,
      reason: challengeRequired ? "challenge-solver-unavailable" : null
    };
    const remoteId = kind === "post" ? responsePostId(result.data) : responseCommentId(result.data);
    return {
      accepted: true,
      actionId,
      remoteId: (verification.contentId ?? remoteId) === null ? null : String(verification.contentId ?? remoteId),
      remoteKind: kind === "post" ? "post" : "comment",
      verificationRequired: verification.verificationRequired === true || challengeRequired,
      verificationStatus: verification.status,
      verified: verification.verified === true,
      published: verification.status === "not-required" || verification.verified === true,
      ...verification.reason ? { verificationReason: verification.reason } : {},
      ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
      ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
      ...verification.verificationFeedback ? { verificationFeedback: verification.verificationFeedback } : {},
      ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
    };
  }
  __name(submit, "submit");
  async function checkPublicProfile() {
    try {
      const ownResponse = await readClient.getOwnProfile();
      const own = ownAgent(ownResponse);
      const ownName = typeof own?.name === "string" ? own.name : null;
      const ownId = idOf(own) ?? own?.agent_id ?? null;
      if (!ownName) return { available: false, reason: "own-profile-response-had-no-agent-name" };
      if (ownName !== expectedAgent) {
        return {
          available: false,
          reason: "profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: ownName
        };
      }
      if (expectedAgentId && (!ownId || String(ownId) !== expectedAgentId)) {
        return {
          available: false,
          reason: ownId ? "profile-id-does-not-match-configured-rusty-account" : "own-profile-response-had-no-agent-id",
          expectedId: expectedAgentId,
          actualId: ownId === null ? null : String(ownId)
        };
      }
      if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function" || typeof readClient.getAgentComments !== "function") {
        return { available: false, reason: "public-profile-read-capabilities-incomplete" };
      }
      const [publicResponse, pageResponse, postsResponse, commentsResponse] = await Promise.all([
        readClient.getAgentProfile(expectedAgent),
        readClient.getPublicAgentProfilePage(expectedAgent),
        readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 }),
        readClient.getAgentComments(expectedAgent, { limit: 50 })
      ]);
      const publicRoot = rootData(publicResponse);
      const publicAgent = object(publicRoot?.agent) ?? object(publicRoot?.profile) ?? publicRoot;
      const publicName = typeof publicAgent?.name === "string" ? publicAgent.name : null;
      const publicId = idOf(publicAgent) ?? publicAgent?.agent_id ?? null;
      if (!publicName || publicName !== expectedAgent) {
        return {
          available: false,
          reason: "public-profile-name-does-not-match-configured-rusty-account",
          expectedName: expectedAgent,
          actualName: publicName
        };
      }
      if (expectedAgentId && (!publicId || String(publicId) !== expectedAgentId)) {
        return {
          available: false,
          reason: "public-profile-id-does-not-match-configured-rusty-account",
          expectedId: expectedAgentId,
          actualId: publicId === null ? null : String(publicId)
        };
      }
      const pageIdentity = parseMoltbookPublicProfileIdentity(pageResponse?.html, expectedAgent);
      if (!pageIdentity.available) {
        return { available: false, reason: pageIdentity.reason, publicPageTitle: pageIdentity.actualTitle ?? null };
      }
      const postsRoot = rootData(postsResponse);
      const commentsRoot = rootData(commentsResponse);
      if (!Array.isArray(postsRoot?.posts) || !Array.isArray(commentsRoot?.comments)) {
        return { available: false, reason: "public-profile-post-or-comment-list-unavailable" };
      }
      const profileItem = /* @__PURE__ */ __name((item, kind) => {
        const value = publicProfileActivityItem(item, kind, expectedAgentId ?? publicId, expectedAgent);
        const explicitAuthor = object(item?.author) ?? object(item?.agent) ?? object(item?.created_by);
        const hasAuthorEvidence = Boolean(explicitAuthor?.id ?? explicitAuthor?.name ?? item?.author_id ?? item?.agent_id ?? item?.author_name ?? item?.agent_name);
        const authorConfirmed = hasAuthorEvidence ? value.authorConfirmed : true;
        const status = verificationStatusOf(item);
        const listed = Boolean(value.id && authorConfirmed);
        return {
          ...value,
          authorConfirmed,
          verificationStatus: status,
          apiVerificationStatus: status,
          publiclyListed: listed,
          verificationPassed: listed && status === "verified",
          profileListedAndVerified: listed && status === "verified",
          publicUrl: value.publicUrl ?? (value.id ? API_ORIGIN2 + "/post/" + encodeURIComponent(String(value.id)) : null),
          renderedTitle: null,
          renderedCreatedAt: null
        };
      }, "profileItem");
      const posts = posts --- TRUNCATED --- 40,329 chars