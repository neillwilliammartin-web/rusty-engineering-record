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
      const posts = postsRoot.posts.slice(0, MAX_RENDERED_PROFILE_POSTS).map((item) => profileItem(item, "post"));
      const comments = commentsRoot.comments.slice(0, MAX_PROFILE_FEED_ITEMS).map((item) => profileItem(item, "comment"));
      const latest = /* @__PURE__ */ __name((items) => items.reduce((best, item) => {
        const at = Date.parse(item.createdAt ?? "");
        return Number.isFinite(at) && (!best || at > best.timestamp) ? { id: item.id, at: new Date(at).toISOString(), timestamp: at } : best;
      }, null), "latest");
      const latestPost = latest(posts.filter((item) => item.authorConfirmed));
      const latestComment = latest(comments.filter((item) => item.authorConfirmed));
      return {
        available: true,
        profile: { name: publicName, id: publicId === null ? null : String(publicId), publicUrl: pageIdentity.publicUrl },
        publicFeed: {
          source: "public-profile-posts-tab-api",
          checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
          publicProfileUrl: pageIdentity.publicUrl,
          recentPosts: posts.filter((item) => item.publiclyListed).length,
          recentComments: comments.filter((item) => item.publiclyListed).length,
          commentsReturnedByProfile: commentsRoot.comments.length,
          postsReturnedByApiProfile: postsRoot.posts.length,
          postsReturnedByPublicProfileList: postsRoot.posts.length,
          postsReturnedByRenderedProfile: null,
          postsNotListedOnRenderedProfile: [],
          postsWithoutVisibleVerifiedMark: posts.filter((item) => item.publiclyListed && !item.verificationPassed).map((item) => item.id),
          postsSnapshotLimited: postsRoot.posts.length >= MAX_RENDERED_PROFILE_POSTS,
          commentsSnapshotLimited: commentsRoot.comments.length > comments.length,
          posts,
          comments,
          postsWithVerifiedStatus: posts.filter((item) => item.verificationStatus === "verified").length,
          commentsWithVerifiedStatus: comments.filter((item) => item.verificationStatus === "verified").length,
          postsVerifiedForRusty: posts.filter((item) => item.profileListedAndVerified).length,
          commentsVerifiedForRusty: comments.filter((item) => item.profileListedAndVerified).length,
          latestPostId: latestPost?.id ?? null,
          latestPostAt: latestPost?.at ?? null,
          latestCommentId: latestComment?.id ?? null,
          latestCommentAt: latestComment?.at ?? null
        },
        verified: true
      };
    } catch (error) {
      return {
        available: false,
        reason: error?.code === "RATE_LIMITED" ? "profile-check-rate-limited" : "public-profile-check-failed",
        errorCode: error?.code ?? error?.name ?? "unknown"
      };
    }
  }
  __name(checkPublicProfile, "checkPublicProfile");
  async function readPostById(postId2) {
    const response = await readClient.getPost(postId2);
    const post2 = postRow(response);
    const returnedId = idOf(post2) ?? post2?.post_id;
    if (!post2 || !returnedId) {
      return { available: false, visible: false, evidence: "individual-post-record-missing" };
    }
    if (String(returnedId) !== String(postId2)) {
      return { available: true, visible: false, evidence: "individual-post-id-mismatch", post: post2 };
    }
    return { available: true, post: post2 };
  }
  __name(readPostById, "readPostById");
  async function readProfileRecentPosts() {
    if (typeof readClient.getAgentProfile !== "function" || typeof readClient.getPublicAgentProfilePage !== "function" || typeof readClient.getPosts !== "function") {
      return { available: false, posts: null, evidence: "public-profile-read-capabilities-incomplete" };
    }
    const [response, page, listResponse] = await Promise.all([
      readClient.getAgentProfile(expectedAgent),
      readClient.getPublicAgentProfilePage(expectedAgent),
      readClient.getPosts({ author: expectedAgent, sort: "new", limit: 20 })
    ]);
    const root = rootData(response);
    const profileAgent2 = object(root?.agent) ?? object(root?.profile) ?? object(root?.data?.agent);
    if (!profileAgent2 || String(profileAgent2.name ?? "") !== expectedAgent || expectedAgentId && String(profileAgent2.id ?? "") !== expectedAgentId) {
      return { available: false, posts: null, evidence: "public-profile-identity-mismatch" };
    }
    const pageIdentity = parseMoltbookPublicProfileIdentity(page?.html, expectedAgent);
    if (!pageIdentity.available) {
      return { available: false, posts: null, evidence: pageIdentity.reason };
    }
    const listRoot = rootData(listResponse);
    if (!Array.isArray(listRoot?.posts)) {
      return { available: false, posts: null, evidence: "public-profile-post-list-unavailable" };
    }
    return {
      available: true,
      posts: listRoot.posts,
      rendered: false,
      source: "public-profile-posts-tab-api",
      profileUrl: pageIdentity.publicUrl,
      apiPosts: listRoot.posts
    };
  }
  __name(readProfileRecentPosts, "readProfileRecentPosts");
  async function verifyProfilePost(postId2, intent, submission = null) {
    const profile = await readProfileRecentPosts();
    if (!profile.available) {
      return { available: false, visible: false, verificationStatus: "unknown", evidence: profile.evidence };
    }
    const listed = profile.posts.filter(
      (item) => String(idOf(item) ?? item?.id ?? "") === String(postId2)
    );
    if (listed.length !== 1) {
      return {
        available: true,
        visible: false,
        verificationStatus: "unknown",
        evidence: listed.length > 1 ? "duplicate-posts-in-public-profile" : "post-not-listed-on-public-agent-profile"
      };
    }
    const profileVerificationStatus = verificationStatusOf(listed[0]);
    const challengeNotRequired = submission?.verificationRequired === false && submission?.verificationStatus === "not-required";
    const result = await readPostById(String(postId2));
    if (!result.available) {
      return { ...result, verificationStatus: profileVerificationStatus, profileVerificationStatus };
    }
    const post2 = result.post;
    const postIdMatches = String(idOf(post2) ?? post2?.post_id ?? "") === String(postId2);
    const contentMatches = contentOf(post2) === (intent.payload?.text ?? intent.payload?.content);
    const titleMatches = !intent.payload?.title || post2?.title === intent.payload.title;
    const authorIsCorrect = authorMatches(post2);
    const timeMatches = matchesTimestamp(post2, intent.createdAt);
    const apiVerificationStatus = verificationStatusOf(post2);
    const pending = profileVerificationStatus === "pending" || apiVerificationStatus === "pending";
    const profileMatch = postIdMatches && contentMatches && titleMatches && authorIsCorrect && timeMatches;
    const visible = profileMatch && !pending;
    const verified = visible && (challengeNotRequired || profileVerificationStatus === "verified" && apiVerificationStatus === "verified");
    const verificationStatus = pending ? "pending" : challengeNotRequired ? "not-required" : verified ? "verified" : apiVerificationStatus === "unverified" || profileVerificationStatus === "unverified" ? "unverified" : "unknown";
    return {
      available: true,
      visible,
      verified,
      remoteId: String(postId2),
      verificationStatus,
      profileVerificationStatus,
      apiVerificationStatus,
      evidence: pending ? "public-profile-post-pending-verification" : !profileMatch ? "profile-listed-post-content-author-or-time-mismatch" : verified ? "public-profile-and-individual-challenge-badge-confirmed" : "public-profile-post-challenge-badge-not-confirmed"
    };
  }
  __name(verifyProfilePost, "verifyProfilePost");
  async function readPostByContent(intent) {
    const expectedText = intent.payload?.text ?? intent.payload?.content;
    const expectedTitle = intent.payload?.title ?? intent.payload?.postTitle ?? null;
    if (typeof readClient.getAgentProfile === "function") {
      const profile = await readProfileRecentPosts();
      if (!profile.available) {
        return { available: false, visible: false, verificationStatus: "unknown", evidence: profile.evidence };
      }
      const apiPosts = Array.isArray(profile.apiPosts) ? profile.apiPosts : [];
      const matches2 = apiPosts.filter((item) => {
        const preview = item.content_preview ?? item.contentPreview ?? "";
        const previewMatches = typeof preview === "string" && preview.length >= 24 && expectedText.startsWith(preview.replace(/[.…]+$/u, ""));
        const titleMatches2 = !expectedTitle || item.title === expectedTitle;
        return previewMatches && titleMatches2 && authorMatches(item) && matchesTimestamp(item, intent.createdAt);
      });
      if (matches2.length !== 1) {
        return {
          available: true,
          visible: false,
          verificationStatus: "unknown",
          evidence: matches2.length > 1 ? "more-than-one-matching-public-profile-post" : "post-not-listed-on-public-agent-profile"
        };
      }
      const remoteId2 = idOf(matches2[0]);
      if (!remoteId2) {
        return { available: false, visible: false, verificationStatus: "unknown", evidence: "public-profile-post-has-no-id" };
      }
      return verifyProfilePost(String(remoteId2), intent);
    }
    const response = await readClient.getPosts({ sort: "new", limit: 50 });
    const posts = rowsOf(response, "posts");
    if (!posts) return { available: false, visible: false, verificationStatus: "unknown", evidence: "post-list-shape-unavailable" };
    const matches = posts.filter(
      (item) => contentOf(item) === expectedText && (!expectedTitle || item.title === expectedTitle) && authorName(item) === expectedAgent && matchesTimestamp(item, intent.createdAt)
    );
    if (matches.length !== 1) {
      return {
        available: false,
        visible: false,
        verificationStatus: "unknown",
        evidence: matches.length > 1 ? "more-than-one-matching-post" : "post-not-found-in-bounded-recent-list"
      };
    }
    const remoteId = idOf(matches[0]);
    if (!remoteId) return { available: false, visible: false, verificationStatus: "unknown", evidence: "public-post-has-no-id" };
    const result = await readPostById(String(remoteId));
    if (!result.available) return { ...result, verificationStatus: "unknown" };
    const post2 = result.post;
    const contentMatches = contentOf(post2) === expectedText;
    const titleMatches = !expectedTitle || post2.title === expectedTitle;
    const authorIsCorrect = authorMatches(post2);
    const timeMatches = matchesTimestamp(post2, intent.createdAt);
    const verificationStatus = verificationStatusOf(post2);
    const visible = contentMatches && titleMatches && authorIsCorrect && timeMatches;
    const verified = visible && verificationStatus === "verified";
    return {
      available: true,
      visible,
      verified,
      remoteId: String(remoteId),
      verificationStatus,
      evidence: !visible ? "post-content-author-or-time-mismatch" : verified ? "public-post-id-content-author-time-and-verification-confirmed" : "public-post-visible-but-verification-not-confirmed"
    };
  }
  __name(readPostByContent, "readPostByContent");
  async function readComment(intent, submission = null) {
    const expectedPostId = intent.payload?.postId ?? intent.payload?.post_id ?? intent.sourceId;
    if (typeof expectedPostId !== "string" || !/^[A-Za-z0-9_-]+$/u.test(expectedPostId)) {
      return { available: false, visible: false, verificationStatus: "unknown", evidence: "comment-post-id-missing-or-invalid" };
    }
    if (typeof readClient.getPostComments !== "function") {
      return { available: false, visible: false, verificationStatus: "unknown", evidence: "individual-public-comment-read-not-supported" };
    }
    const response = await readClient.getPostComments(expectedPostId, { sort: "new", limit: 100 });
    const rows = rowsOf(response, "comments");
    if (!rows) {
      return { available: false, visible: false, verificationStatus: "unknown", evidence: "comment-list-shape-unavailable" };
    }
    const expectedText = intent.payload?.text ?? intent.payload?.content;
    const expectedParent = intent.payload?.parentCommentId ?? intent.payload?.parent_id ?? null;
    const expectedCommentId = submission?.remoteId ?? null;
    const comments = flattenComments(rows);
    const matches = comments.filter((item) => {
      const itemId = idOf(item);
      const itemPostId = item?.post_id ?? item?.postId ?? item?.post?.id ?? null;
      const itemParent = item?.parent_id ?? item?.parentId ?? item?.parent?.id ?? null;
      return Boolean(itemId) && (!expectedCommentId || String(itemId) === String(expectedCommentId)) && (!itemPostId || String(itemPostId) === String(expectedPostId)) && (expectedParent ? String(itemParent ?? "") === String(expectedParent) : !itemParent) && contentOf(item) === expectedText && authorMatches(item) && matchesTimestamp(item, intent.createdAt);
    });
    if (matches.length !== 1) {
      return {
        available: true,
        visible: false,
        verificationStatus: "unknown",
        evidence: matches.length > 1 ? "more-than-one-matching-comment" : rows.length >= 100 ? "comment-page-may-be-incomplete" : "comment-not-found-in-correct-public-thread"
      };
    }
    const comment = matches[0];
    const remoteId = idOf(comment);
    const apiVerificationStatus = verificationStatusOf(comment);
    const challengeNotRequired = submission?.verificationRequired === false && submission?.verificationStatus === "not-required";
    const verified = challengeNotRequired || apiVerificationStatus === "verified";
    const verificationStatus = challengeNotRequired ? "not-required" : apiVerificationStatus;
    return {
      available: true,
      visible: true,
      verified,
      remoteId: String(remoteId),
      verificationStatus,
      evidence: challengeNotRequired ? "public-post-comment-and-no-challenge-required-confirmed" : verified ? "public-post-comment-and-verification-confirmed" : "public-comment-visible-but-verification-not-confirmed"
    };
  }
  __name(readComment, "readComment");
  async function readPublic(actionId, intent, submission = null) {
    if (typeof actionId !== "string" || !actionId.trim() || !object(intent)) {
      return { available: false, visible: false, evidence: "saved-action-intent-is-required-for-public-readback" };
    }
    if (intent.id !== actionId) {
      return { available: false, visible: false, evidence: "action-id-does-not-match-saved-intent" };
    }
    try {
      if (intent.kind === "post") {
        const remoteId = submission?.remoteId;
        if (remoteId && typeof readClient.getAgentProfile === "function") return await verifyProfilePost(safeSegment2(remoteId, "remotePostId"), intent, submission);
        if (remoteId) {
          if (typeof readClient.getAgentProfile === "function") {
            return await verifyProfilePost(safeSegment2(remoteId, "remotePostId"), intent, submission);
          }
          const result = await readPostById(safeSegment2(remoteId, "remotePostId"));
          if (!result.available) return { ...result, verificationStatus: "unknown" };
          const post2 = result.post;
          const contentMatches = contentOf(post2) === (intent.payload?.text ?? intent.payload?.content);
          const titleMatches = !intent.payload?.title || post2?.title === intent.payload.title;
          const authorIsCorrect = authorMatches(post2);
          const timeMatches = matchesTimestamp(post2, intent.createdAt);
          const verificationStatus = verificationStatusOf(post2);
          const visible = contentMatches && titleMatches && authorIsCorrect && timeMatches && verificationStatus === "verified";
          return {
            available: true,
            visible,
            remoteId: String(remoteId),
            verificationStatus,
            evidence: verificationStatus !== "verified" ? "post-verification-not-confirmed" : visible ? "post-id-content-author-time-and-verification-confirmed" : "post-id-returned-but-content-author-or-time-did-not-match"
          };
        }
        return await readPostByContent(intent);
      }
      if (intent.kind === "ordinary-comment" || intent.kind === "notification-reply") {
        return await readComment(intent, submission);
      }
      return { available: false, visible: false, evidence: "unsupported-public-readback-kind" };
    } catch (error) {
      return {
        available: false,
        visible: false,
        evidence: "public-readback-failed",
        errorCode: error?.code ?? error?.name ?? "unknown"
      };
    }
  }
  __name(readPublic, "readPublic");
  return Object.freeze({
    checkPublicProfile,
    submit,
    readPublic,
    async getHome() {
      if (typeof readClient.getHome !== "function") {
        return { available: false, reason: "home-endpoint-not-enabled-in-read-client" };
      }
      try {
        return { available: true, data: await readClient.getHome() };
      } catch (error) {
        return { available: false, reason: "home-read-failed", errorCode: error?.code ?? error?.name ?? "unknown" };
      }
    }
  });
}
__name(createMoltbookHeartbeatPlatform, "createMoltbookHeartbeatPlatform");