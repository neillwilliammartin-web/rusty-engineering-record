var API_ORIGIN3 = "https://www.moltbook.com";
var API_BASE4 = API_ORIGIN3 + "/api/v1";
var DEFAULT_TIMEOUT_MS3 = 12e3;
var DEFAULT_MAX_RESPONSE_BYTES3 = 1e6;
var COMMENT_MATCH_WINDOW_MS = 5 * 6e4;
function requiredText4(value, field2, maxLength = 2e3) {
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new TypeError(field2 + " must be a non-empty string of at most " + maxLength + " characters");
  }
  return value.trim();
}
__name(requiredText4, "requiredText");
function safeSegment3(value, field2) {
  const text5 = requiredText4(value, field2, 128);
  if (!/^[A-Za-z0-9_-]+$/u.test(text5)) throw new TypeError(field2 + " contains unsupported characters");
  return encodeURIComponent(text5);
}
__name(safeSegment3, "safeSegment");
function parseJson2(text5) {
  if (!text5) return {};
  let data;
  try {
    data = JSON.parse(text5);
  } catch {
    throw new Error("Moltbook write returned invalid JSON");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Moltbook write returned an invalid response shape");
  return data;
}
__name(parseJson2, "parseJson");
function commentRows(response) {
  const root = response?.data && typeof response.data === "object" ? response.data : response;
  const rows = root?.comments ?? root?.data?.comments;
  return Array.isArray(rows) ? rows : null;
}
__name(commentRows, "commentRows");
function flattenComments2(rows) {
  const output = [];
  const stack = [...rows];
  const seen = /* @__PURE__ */ new Set();
  while (stack.length) {
    const item = stack.shift();
    if (!item || typeof item !== "object" || seen.has(item)) continue;
    seen.add(item);
    output.push(item);
    if (Array.isArray(item.replies)) stack.push(...item.replies);
  }
  return output;
}
__name(flattenComments2, "flattenComments");
function ownAgent2(profile) {
  return profile?.agent ?? profile?.data?.agent ?? profile?.data ?? null;
}
__name(ownAgent2, "ownAgent");
function authorOf(comment) {
  return comment?.author && typeof comment.author === "object" ? comment.author : {};
}
__name(authorOf, "authorOf");
var MoltbookCommunityActionError = class extends Error {
  static {
    __name(this, "MoltbookCommunityActionError");
  }
  constructor(message, { status = null, code = "WRITE_FAILED" } = {}) {
    super(message);
    this.name = "MoltbookCommunityActionError";
    this.status = status;
    this.code = code;
  }
};
function createMoltbookCommunityActionClient({
  apiKey,
  readClient,
  verificationHandler = null,
  fetchImpl = globalThis.fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS3,
  maxResponseBytes = DEFAULT_MAX_RESPONSE_BYTES3
} = {}) {
  const key = requiredText4(apiKey, "apiKey", 512);
  if (!readClient || typeof readClient.getFollowingOverview !== "function" || typeof readClient.getPostComments !== "function" || typeof readClient.getOwnProfile !== "function") {
    throw new TypeError("A complete Moltbook read client is required for safe readback");
  }
  if (typeof fetchImpl !== "function") throw new TypeError("fetchImpl must be a function");
  if (!Number.isInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 6e4) throw new TypeError("timeoutMs must be between 100 and 60000");
  if (!Number.isInteger(maxResponseBytes) || maxResponseBytes < 1024 || maxResponseBytes > 5e6) throw new TypeError("maxResponseBytes must be between 1024 and 5000000");
  async function post(path, body) {
    const url = new URL(API_BASE4 + path);
    if (url.origin !== API_ORIGIN3 || !url.pathname.startsWith("/api/v1/")) {
      throw new MoltbookCommunityActionError("Refused a request outside the official Moltbook API host.", { code: "HOST_BLOCKED" });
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
        body: body === void 0 ? void 0 : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs)
      });
    } catch (error) {
      if (error?.code === "REDIRECT_REJECTED") throw new MoltbookCommunityActionError("Moltbook redirected a write; its outcome is unknown and it will not be retried automatically.", { code: "REDIRECT_REJECTED" });
      const timeout = error?.name === "TimeoutError" || error?.name === "AbortError";
      throw new MoltbookCommunityActionError(timeout ? "Moltbook write timed out; outcome is unknown." : "Moltbook write connection failed; outcome is unknown.", {
        code: timeout ? "TIMEOUT" : "CONNECTION_FAILED"
      });
    }
    const text5 = await response.text();
    if (new TextEncoder().encode(text5).byteLength > maxResponseBytes) {
      throw new MoltbookCommunityActionError("Moltbook write response exceeded the safe size limit.", { status: response.status, code: "RESPONSE_TOO_LARGE" });
    }
    const data = parseJson2(text5);
    if (response.status >= 500 || response.status === 408) {
      throw new MoltbookCommunityActionError("Moltbook may have processed the write but returned an uncertain server response.", { status: response.status, code: "SERVER_OUTCOME_UNKNOWN" });
    }
    const pathParts = url.pathname.split("/");
    const voteRoute = ["upvote", "downvote"].includes(pathParts.at(-1)) && ["posts", "comments"].includes(pathParts.at(-3));
    if (voteRoute && response.status === 409) {
      return {
        accepted: true,
        rejected: false,
        alreadyVoted: true,
        voteAccepted: false,
        status: response.status,
        code: data.error ?? "ALREADY_VOTED"
      };
    }
    if (response.status === 429) {
      const retryHeader = Number(response.headers?.get?.("Retry-After"));
      const retryBody = Number(data.retry_after_seconds ?? data.retryAfterSeconds);
      return {
        accepted: false,
        rejected: true,
        rateLimited: true,
        status: response.status,
        retryAfterSeconds: Number.isFinite(retryBody) && retryBody > 0 ? retryBody : Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : null,
        code: data.error ?? "RATE_LIMITED"
      };
    }
    if (!response.ok || data.success === false) {
      return { accepted: false, rejected: true, status: response.status, code: data.error ?? "PLATFORM_REJECTED" };
    }
    if (data.success !== true) {
      throw new MoltbookCommunityActionError("Moltbook did not explicitly confirm the write response; outcome is unknown.", { status: response.status, code: "SUCCESS_NOT_CONFIRMED" });
    }
    return {
      accepted: true,
      status: response.status,
      verificationRequired: isMoltbookVerificationRequired(data),
      result: data
    };
  }
  __name(post, "post");
  async function submit(intent) {
    if (!intent || intent.state !== "intent-saved") throw new TypeError("saved public-action intent required");
    let response;
    if (intent.kind === "follow-agent") {
      const name = safeSegment3(intent.payload?.agentName, "agentName");
      response = await post("/agents/" + name + "/follow");
    } else if (intent.kind === "thread-participation") {
      const postId2 = safeSegment3(intent.payload?.threadId, "threadId");
      const content = requiredText4(intent.payload?.commentText, "commentText", 1e4);
      if (!isAiWritingProof(intent.payload?.aiWriting)) {
        throw new TypeError("Comment refused: verified AI-writing record is missing");
      }
      const parentId = intent.payload?.parentCommentId ? safeSegment3(intent.payload.parentCommentId, "parentCommentId") : null;
      response = await post("/posts/" + postId2 + "/comments", {
        content,
        ...parentId ? { parent_id: parentId } : {}
      });
    } else if (intent.kind === "vote") {
      const targetType = intent.payload?.targetType;
      const direction = intent.payload?.direction;
      const targetId = safeSegment3(intent.payload?.targetId, "targetId");
      if (!["post", "comment"].includes(targetType) || !["up", "down"].includes(direction) || targetType === "comment" && direction === "down") {
        throw new TypeError("Comment downvotes are not supported; only post upvote/downvote and comment upvote are available");
      }
      const route = targetType === "post" ? "/posts/" + targetId + "/" + (direction === "up" ? "upvote" : "downvote") : "/comments/" + targetId + "/upvote";
      response = await post(route);
      return {
        ...response,
        targetType,
        targetId,
        direction,
        voteAccepted: response.accepted === true && response.alreadyVoted !== true,
        verificationStatus: "not-required"
      };
    } else {
      throw new TypeError("Only follow-agent, thread-participation and supported vote actions are allowed");
    }
    if (response.verificationRequired) {
      const verification = typeof verificationHandler === "function" ? await verificationHandler(response.result, {
        actionId: intent.id,
        kind: intent.kind,
        createdAt: intent.createdAt ?? null
      }) : {
        status: "unresolved",
        verified: false,
        verificationRequired: true,
        reason: "challenge-solver-unavailable"
      };
      return {
        ...response,
        verificationRequired: true,
        verificationStatus: verification.status,
        verified: verification.verified === true,
        ...verification.reason ? { verificationReason: verification.reason } : {},
        ...Number.isInteger(verification.verificationAttemptCount) ? { verificationAttemptCount: verification.verificationAttemptCount } : {},
        ...typeof verification.verificationAnswerSubmitted === "string" ? { verificationAnswerSubmitted: verification.verificationAnswerSubmitted } : {},
        ...typeof verification.learningRecordSaved === "boolean" ? { verificationLearningRecordSaved: verification.learningRecordSaved } : {}
      };
    }
    return { ...response, verificationStatus: "not-required", verified: true };
  }
  __name(submit, "submit");
  async function vote({ targetType, targetId, direction } = {}) {
    const id = safeSegment3(targetId, "targetId");
    if (!["post", "comment"].includes(targetType) || !["up", "down"].includes(direction) || targetType === "comment" && direction === "down") {
      throw new TypeError("Comment downvotes are not supported; only post upvote/downvote and comment upvote are available");
    }
    const route = targetType === "post" ? "/posts/" + id + "/" + (direction === "up" ? "upvote" : "downvote") : "/comments/" + id + "/upvote";
    const result = await post(route);
    return {
      ...result,
      targetType,
      targetId: id,
      direction,
      voteAccepted: result.accepted === true && result.alreadyVoted !== true,
      verificationStatus: "not-required"
    };
  }
  __name(vote, "vote");
  async function readback(intent) {
    if (!intent || !["follow-agent", "thread-participation"].includes(intent.kind)) {
      throw new TypeError("follow or thread participation intent required");
    }
    try {
      if (intent.kind === "follow-agent") {
        const overview = await readClient.getFollowingOverview({ limit: 50 });
        const observed = Array.isArray(overview?.observedAgentNames) ? overview.observedAgentNames : [];
        const visible = observed.some((name) => typeof name === "string" && name.toLowerCase() === String(intent.payload?.agentName ?? "").toLowerCase());
        return visible ? { available: true, authoritative: true, visible: true, evidence: "agent-observed-in-following-feed" } : { available: false, authoritative: false, visible: false, evidence: "following-list-is-partial" };
      }
      const postId2 = requiredText4(intent.payload?.threadId, "threadId", 128);
      const content = requiredText4(intent.payload?.commentText, "commentText", 1e4);
      const [profileResponse, commentsResponse] = await Promise.all([
        readClient.getOwnProfile(),
        readClient.getPostComments(postId2, { sort: "new", limit: 100 })
      ]);
      const agent = ownAgent2(profileResponse);
      const ownId = typeof agent?.id === "string" ? agent.id : null;
      const ownName = typeof agent?.name === "string" ? agent.name : null;
      const rows = commentRows(commentsResponse);
      if (!rows || !ownId && !ownName) {
        return { available: false, authoritative: false, visible: false, evidence: "comment-readback-shape-or-identity-unavailable" };
      }
      const submittedAt = Date.parse(intent.createdAt);
      const match = flattenComments2(rows).find((comment) => {
        if (comment.content !== content) return false;
        const author = authorOf(comment);
        const identityMatches = ownId ? String(author.id ?? "") === ownId : String(author.name ?? "").toLowerCase() === ownName.toLowerCase();
        if (!identityMatches) return false;
        if (intent.payload?.parentCommentId && String(comment.parent_id ?? "") !== String(intent.payload.parentCommentId)) return false;
        const createdAt = Date.parse(comment.created_at ?? comment.createdAt ?? "");
        return Number.isFinite(createdAt) && Number.isFinite(submittedAt) && Math.abs(createdAt - submittedAt) <= COMMENT_MATCH_WINDOW_MS;
      });
      if (match) {
        const verificationStatus = typeof match.verification_status === "string" ? match.verification_status : "unknown";
        const verified = verificationStatus === "verified";
        return {
          available: true,
          authoritative: true,
          found: true,
          visible: true,
          verified,
          commentId: match.id ?? null,
          verificationStatus,
          evidence: verified ? "matching-public-comment-and-verification-confirmed" : "matching-public-comment-visible-but-verification-not-confirmed"
        };
      }
      return { available: false, authoritative: false, visible: false, evidence: "comment-not-observed-is-not-proof-of-absence" };
    } catch {
      return { available: false, authoritative: false, visible: false, evidence: "public-readback-failed" };
    }
  }
  __name(readback, "readback");
  return Object.freeze({ submit, readback, vote });
}
__name(createMoltbookCommunityActionClient, "createMoltbookCommunityActionClient");
var MOLTBOOK_COMMUNITY_ACTION_CAPABILITIES = Object.freeze({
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