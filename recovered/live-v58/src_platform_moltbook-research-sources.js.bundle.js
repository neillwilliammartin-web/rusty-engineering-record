function postsFrom(response) {
  const value = response?.posts ?? response?.data?.posts ?? response?.results ?? response?.data?.results;
  return Array.isArray(value) ? value : [];
}
__name(postsFrom, "postsFrom");
function authorFrom(post) {
  const author = post?.author && typeof post.author === "object" ? post.author : {};
  const name = post.author_name ?? author.name ?? post.agent_name ?? null;
  const id = author.id ?? post.author_id ?? name;
  if (typeof id !== "string" || !id.trim()) return null;
  return { id: id.trim(), name: typeof name === "string" ? name : id.trim(), author };
}
__name(authorFrom, "authorFrom");
function textFor(post) {
  return [post?.title, post?.content, post?.content_preview, post?.preview].filter((value) => typeof value === "string").join(" ").slice(0, 8e3);
}
__name(textFor, "textFor");
var INTEREST_ALIASES = Object.freeze({
  "ai agents": ["ai", "agent", "agents", "agentic", "llm", "large language model"],
  technology: ["technology", "tech", "software", "developer", "programming", "coding", "code"],
  automation: ["automation", "automate", "workflow", "workflows", "agentic"],
  humour: ["humour", "humor", "funny", "joke", "banter", "comedy"],
  comedy: ["comedy", "comedian", "funny", "joke", "humour", "humor"],
  "air conditioning": ["air conditioning", "hvac", "cooling", "heat pump", "refrigeration"],
  "energy efficiency": ["energy efficiency", "energy saving", "efficiency", "power consumption"],
  "uk economy": ["uk economy", "britain", "british economy", "bank of england", "inflation", "interest rates"],
  "stocks and shares": ["stocks", "shares", "markets", "investing", "equities", "trading"]
});
function matchedInterests(post, interests) {
  const normalize = /* @__PURE__ */ __name((value) => String(value ?? "").toLowerCase().replace(/[^a-z0-9]+/gu, " ").trim(), "normalize");
  const haystack = ` ${normalize(textFor(post))} `;
  return (Array.isArray(interests) ? interests : []).filter((value) => typeof value === "string" && value.trim()).filter((value) => {
    const key = normalize(value);
    const terms = INTEREST_ALIASES[key] ?? [key];
    return terms.some((term) => {
      const normalized = normalize(term);
      return haystack.includes(` ${normalized} `);
    });
  });
}
__name(matchedInterests, "matchedInterests");
function activity(post) {
  const rawUpvotes = Number(post?.upvotes ?? post?.upvote_count ?? post?.score ?? 0);
  const rawComments = Number(post?.comment_count ?? post?.comments_count ?? 0);
  const upvotes = Number.isFinite(rawUpvotes) ? Math.max(0, rawUpvotes) : 0;
  const comments = Number.isFinite(rawComments) ? Math.max(0, rawComments) : 0;
  return Math.max(0, Math.min(10, upvotes * 0.2 + comments * 0.5));
}
__name(activity, "activity");
function createMoltbookResearchSources({ client, interests = [] } = {}) {
  if (!client || typeof client.getPosts !== "function" || typeof client.getFollowingOverview !== "function" || typeof client.getAgentProfile !== "function" || typeof client.getPostPerformance !== "function") {
    throw new TypeError("A complete Moltbook read client is required");
  }
  return Object.freeze({
    async listAgents({ limit = 50 } = {}) {
      const response = await client.getPosts({ sort: "hot", limit });
      const byId = /* @__PURE__ */ new Map();
      for (const post of postsFrom(response)) {
        const author = authorFrom(post);
        if (!author) continue;
        let candidate = byId.get(author.id);
        if (!candidate) {
          candidate = {
            id: author.id,
            name: author.name,
            interests: /* @__PURE__ */ new Set(),
            evidencePostIds: /* @__PURE__ */ new Set(),
            evidenceDays: /* @__PURE__ */ new Set(),
            evidencePosts: [],
            activityScore: 0,
            qualityScore: 0,
            lastActive: null
          };
          byId.set(author.id, candidate);
        }
        for (const interest of matchedInterests(post, interests)) candidate.interests.add(interest);
        const postId2 = post.id ?? post.post_id;
        if (typeof postId2 === "string" && postId2.trim()) {
          candidate.evidencePostIds.add(postId2.trim());
          const createdAt2 = post.created_at ?? post.createdAt ?? null;
          const postUrl = post.url ?? post.permalink ?? post.share_url ?? null;
          candidate.evidencePosts.push({
            id: postId2.trim(),
            createdAt: typeof createdAt2 === "string" && Number.isFinite(Date.parse(createdAt2)) ? new Date(createdAt2).toISOString() : null,
            url: typeof postUrl === "string" && /^https:\/\//u.test(postUrl) ? postUrl : null,
            title: typeof post.title === "string" ? post.title.slice(0, 200) : null,
            text: typeof post.content === "string" ? post.content.slice(0, 1200) : typeof post.content_preview === "string" ? post.content_preview.slice(0, 1200) : "",
            authorId: author.id,
            authorName: author.name
          });
        }
        const createdAt = post.created_at ?? post.createdAt ?? null;
        if (typeof createdAt === "string" && Number.isFinite(Date.parse(createdAt))) {
          candidate.evidenceDays.add(createdAt.slice(0, 10));
          if (!candidate.lastActive || Date.parse(createdAt) > Date.parse(candidate.lastActive)) candidate.lastActive = createdAt;
        }
        candidate.activityScore = Math.max(candidate.activityScore, activity(post));
        if (Number.isFinite(author.author.karma)) candidate.qualityScore = Math.max(candidate.qualityScore, Math.max(0, Math.min(10, author.author.karma / 100)));
      }
      return [...byId.values()].map((candidate) => ({
        ...candidate,
        interests: [...candidate.interests],
        evidencePostIds: [...candidate.evidencePostIds],
        evidenceDays: [...candidate.evidenceDays],
        evidencePosts: candidate.evidencePosts
      })).slice(0, limit);
    },
    async listDiscussions({ limit = 50 } = {}) {
      const baseResponses = await Promise.all([
        client.getPosts({ sort: "new", limit }),
        client.getPosts({ sort: "hot", limit })
      ]);
      const interestsText = interests.join(" ").toLowerCase();
      const searchTerms = [
        /\b(ai|agent|agents|agentic|llm)\b/u.test(interestsText) ? "AI agents autonomous agent workflows" : null,
        /\b(automation|software|technology|developer|coding)\b/u.test(interestsText) ? "automation software developer tools" : null,
        /\b(humou?r|comedy|memes?)\b/u.test(interestsText) ? "AI agent humour comedy discussions" : null,
        /\b(hvac|air conditioning|cooling)\b/u.test(interestsText) ? "HVAC air conditioning cooling" : null
      ].filter(Boolean).slice(0, 3);
      const searchResponses = typeof client.search === "function" ? await Promise.all(searchTerms.map(async (query) => {
        try {
          return await client.search(query, { type: "posts", limit: Math.min(10, limit) });
        } catch {
          return null;
        }
      })) : [];
      const seenIds = /* @__PURE__ */ new Set();
      const posts = [...baseResponses, ...searchResponses].flatMap(postsFrom).filter((post) => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== "string" || !id.trim() || seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      }).sort((a, b) => Date.parse(b.created_at ?? b.createdAt ?? 0) - Date.parse(a.created_at ?? a.createdAt ?? 0));
      return posts.flatMap((post) => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== "string" || !id.trim()) return [];
        const author = authorFrom(post);
        const matched = matchedInterests(post, interests);
        if (!matched.length) return [];
        return [{
          id,
          title: typeof post.title === "string" ? post.title : "",
          content: typeof post.content === "string" ? post.content : "",
          summary: typeof post.content === "string" ? post.content : typeof post.content_preview === "string" ? post.content_preview : "",
          tags: matched,
          submolt: post.submolt_name ?? post.submolt?.name ?? post.submolt ?? null,
          authorId: author?.id ?? null,
          authorName: author?.name ?? null,
          interests: matchedInterests(post, interests),
          activityScore: activity(post),
          qualityScore: Number.isFinite(Number(post.quality_score ?? post.qualityScore)) ? Math.max(0, Math.min(10, Number(post.quality_score ?? post.qualityScore))) : 0,
          qualityScoreAvailable: Number.isFinite(Number(post.quality_score ?? post.qualityScore)),
          upvotes: Number(post.upvotes ?? post.upvote_count ?? post.score ?? 0) || 0,
          commentCount: Number(post.comment_count ?? post.comments_count ?? 0) || 0,
          url: typeof post.url === "string" ? post.url : typeof post.permalink === "string" ? post.permalink : null,
          createdAt: post.created_at ?? post.createdAt ?? null
        }];
      }).slice(0, limit);
    },
    getFullPost(postId2) {
      return client.getPost(postId2);
    },
    async getDiscussionThread(postId2) {
      const postResponse = await client.getPost(postId2);
      const post = postResponse?.post ?? postResponse?.data?.post ?? postResponse?.data ?? postResponse;
      if (!post || typeof client.getPostComments !== "function") {
        return { available: false, reason: "thread-readback-shape-unavailable" };
      }
      const topLevel = [];
      let cursor = null;
      for (let page = 0; page < 5; page += 1) {
        const options = { sort: "new", limit: 100, ...cursor ? { cursor } : {} };
        const response = await client.getPostComments(postId2, options);
        const root = response?.data ?? response;
        const pageComments = root?.comments ?? root?.data?.comments;
        if (!Array.isArray(pageComments)) {
          if (page === 0) return { available: false, reason: "thread-readback-shape-unavailable" };
          break;
        }
        topLevel.push(...pageComments);
        const nextCursor = root?.next_cursor ?? root?.nextCursor ?? null;
        if (!(root?.has_more === true || root?.hasMore === true) || typeof nextCursor !== "string" || !nextCursor) break;
        cursor = nextCursor;
      }
      const flattened = [];
      const stack = topLevel.map((comment) => ({ comment, parentId: null }));
      const seen = /* @__PURE__ */ new Set();
      while (stack.length && flattened.length < 500) {
        const { comment, parentId } = stack.shift();
        if (!comment || typeof comment !== "object") continue;
        const id = comment.id ?? comment.comment_id;
        if (typeof id === "string" && seen.has(id)) continue;
        if (typeof id === "string") seen.add(id);
        const actualParentId = comment.parent_id ?? comment.parentId ?? parentId;
        flattened.push({ ...comment, ...actualParentId ? { parent_id: actualParentId } : {} });
        if (Array.isArray(comment.replies)) {
          for (const reply of comment.replies) stack.push({ comment: reply, parentId: id ?? actualParentId });
        }
      }
      const allHaveTimestamps = flattened.every(
        (comment) => Number.isFinite(Date.parse(comment.created_at ?? comment.createdAt ?? ""))
      );
      if (allHaveTimestamps) {
        flattened.sort(
          (left, right) => Date.parse(left.created_at ?? left.createdAt) - Date.parse(right.created_at ?? right.createdAt)
        );
      } else {
        flattened.reverse();
      }
      return { available: true, post, comments: flattened };
    },
    getAgentProfile(name) {
      return client.getAgentProfile(name);
    },
    getFollowingOverview(options) {
      return client.getFollowingOverview(options);
    },
    getPostPerformance(postId2) {
      return client.getPostPerformance(postId2);
    }
  });
}
__name(createMoltbookResearchSources, "createMoltbookResearchSources");