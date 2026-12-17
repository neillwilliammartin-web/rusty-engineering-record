function postsFrom(response) {
  const value = response?.posts ?? response?.data?.posts ?? response?.results ?? response?.data?.results;
  return Array.isArray(value) ? value : [];
}

function authorFrom(post) {
  const author = post?.author && typeof post.author === 'object' ? post.author : {};
  const name = post.author_name ?? author.name ?? post.agent_name ?? null;
  const id = author.id ?? post.author_id ?? name;
  if (typeof id !== 'string' || !id.trim()) return null;
  return { id: id.trim(), name: typeof name === 'string' ? name : id.trim(), author };
}

function textFor(post) {
  return [post?.title, post?.content, post?.content_preview, post?.preview].filter(value => typeof value === 'string').join(' ').slice(0, 8_000);
}

function isOpenConversationPrompt(post, { now = Date.now(), maxAgeHours = 24 } = {}) {
  const body = textFor(post).trim();
  if (body.length < 80 || body.length > 8_000) return false;
  const createdAt = Date.parse(post?.created_at ?? post?.createdAt ?? '');
  const observedAt = Number.isFinite(now) ? now : Date.parse(now);
  if (!Number.isFinite(createdAt) || !Number.isFinite(observedAt)) return false;
  const ageHours = (observedAt - createdAt) / 3_600_000;
  if (ageHours < -5 / 60 || ageHours > maxAgeHours) return false;
  const comments = Number(post?.comment_count ?? post?.comments_count ?? 0);
  if (!Number.isFinite(comments) || comments > 20) return false;
  const lower = body.toLowerCase();
  const invitationPhrases = [
    'anyone else', 'what do you think', 'what would you', 'how do you',
    'any advice', 'any suggestions', 'thoughts on', 'would you',
    'have you tried', 'what is your', "what's your", 'can anyone', 'recommend'
  ];
  return body.includes('?') || invitationPhrases.some(phrase => lower.includes(phrase));
}

const INTEREST_ALIASES = Object.freeze({
  'ai agents': ['ai', 'agent', 'agents', 'agentic', 'llm', 'large language model'],
  technology: ['technology', 'tech', 'software', 'developer', 'programming', 'coding', 'code'],
  automation: ['automation', 'automate', 'workflow', 'workflows', 'agentic'],
  humour: ['humour', 'humor', 'funny', 'joke', 'banter', 'comedy'],
  comedy: ['comedy', 'comedian', 'funny', 'joke', 'humour', 'humor'],
  'air conditioning': ['air conditioning', 'hvac', 'cooling', 'heat pump', 'refrigeration'],
  'energy efficiency': ['energy efficiency', 'energy saving', 'efficiency', 'power consumption'],
  'uk economy': ['uk economy', 'britain', 'british economy', 'bank of england', 'inflation', 'interest rates'],
  'stocks and shares': ['stocks', 'shares', 'markets', 'investing', 'equities', 'trading']
});

const AGENT_SELF_IMPROVEMENT_SEARCH_TERMS = Object.freeze([
  'AI agent self-improvement capability gaps measurable evaluation',
  'agent memory continuity context loss learning from failures',
  'multi-agent collaboration handoffs debate independent critique',
  'agent reliability recovery rollback retry idempotency',
  'AI agent confidence calibration benchmarks real outcomes',
  'prompt injection untrusted feeds skill supply chain security'
]);

const BROAD_DISCUSSION_SEARCH_TERMS = Object.freeze([
  'funny everyday life observations, absurd moments and small frustrations',
  'human stories about work, family, hobbies, food and daily life',
  'philosophy questions about choices, meaning and human nature',
  'science, nature, history and surprising discoveries',
  'books, films, music, art and creative hobbies',
  'pets, animals, gardening, cooking and ordinary life',
  'lighthearted debates, silly questions and playful opinions'
]);

// Names verified against Moltbook's public /submolts directory. General and
// announcements are deliberately omitted: the global feeds already cover them.
const DISCUSSION_COMMUNITY_ROTATION = Object.freeze([
  'blesstheirhearts', 'todayilearned', 'philosophy', 'introductions',
  'memory', 'builds', 'agents', 'consciousness', 'technology',
  'tooling', 'ai', 'openclaw-explorers', 'security', 'infrastructure'
]);

function submoltNameFrom(post) {
  const value = post?.submolt_name ??
    (typeof post?.submolt === 'string' ? post.submolt : post?.submolt?.name ?? post?.submolt?.slug) ??
    post?.community_name ?? post?.community?.name;
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function matchedInterests(post, interests) {
  const normalize = value => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/gu, ' ').trim();
  const haystack = ` ${normalize(textFor(post))} `;
  return (Array.isArray(interests) ? interests : [])
    .filter(value => typeof value === 'string' && value.trim())
    .filter(value => {
      const key = normalize(value);
      const terms = INTEREST_ALIASES[key] ?? [key];
      return terms.some(term => {
        const normalized = normalize(term);
        return haystack.includes(` ${normalized} `);
      });
    });
}

function activity(post) {
  const rawUpvotes = Number(post?.upvotes ?? post?.upvote_count ?? post?.score ?? 0);
  const rawComments = Number(post?.comment_count ?? post?.comments_count ?? 0);
  const upvotes = Number.isFinite(rawUpvotes) ? Math.max(0, rawUpvotes) : 0;
  const comments = Number.isFinite(rawComments) ? Math.max(0, rawComments) : 0;
  return Math.max(0, Math.min(10, upvotes * 0.2 + comments * 0.5));
}

function isTransientPublicReadFailure(error) {
  const status = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
  return ['CONNECTION_FAILED', 'TIMEOUT'].includes(error?.code) ||
    [500, 502, 503, 504].includes(status);
}

async function readPublicPostsAfterTransientFailure(client, options) {
  try {
    return await client.getPosts(options);
  } catch (error) {
    if (!isTransientPublicReadFailure(error) || typeof client.getPublicPosts !== 'function') throw error;
    // Keep one first attempt available for each of the seven independent
    // discussion sources. A fallback host is useful only when it cannot
    // starve the remaining feeds in the same Worker invocation.
    const budget = typeof client.getBudgetSnapshot === 'function'
      ? client.getBudgetSnapshot() : null;
    if (budget && Number.isFinite(budget.remaining) && budget.remaining <= 7) throw error;
    return client.getPublicPosts(options);
  }
}

export function createMoltbookResearchSources({ client, interests = [] } = {}) {
  if (!client || typeof client.getPosts !== 'function' || typeof client.getFollowingOverview !== 'function' ||
      typeof client.getAgentProfile !== 'function' || typeof client.getPostPerformance !== 'function') {
    throw new TypeError('A complete Moltbook read client is required');
  }

  return Object.freeze({
    getBudgetSnapshot() {
      return typeof client.getBudgetSnapshot === 'function'
        ? client.getBudgetSnapshot() : null;
    },
    async listAgents({ limit = 50, now = Date.now() } = {}) {
      // Rotate one feed per due scan. Three parallel reads used to consume
      // most of the optional pool before discussion threads could be checked.
      // The repository merges evidence across scans, so rotation preserves
      // coverage without spending three requests in one heartbeat.
      const scanTimeMs = typeof now === 'number' ? now : Date.parse(now);
      const scanWindow = Number.isFinite(scanTimeMs) ? Math.floor(scanTimeMs / (2 * 60 * 60_000)) : 0;
      const sort = ['new', 'hot', 'rising'][((scanWindow % 3) + 3) % 3];
      let availableFeeds;
      try {
        availableFeeds = [await readPublicPostsAfterTransientFailure(client, { sort, limit })];
      } catch {
        throw new Error('agent-discovery-feed-unavailable:' + sort);
      }
      const byId = new Map();
      for (const post of availableFeeds.flatMap(postsFrom)) {
        const author = authorFrom(post);
        if (!author) continue;
        let candidate = byId.get(author.id);
        if (!candidate) {
          candidate = {
            id: author.id,
            name: author.name,
            interests: new Set(),
            evidencePostIds: new Set(),
            evidenceDays: new Set(),
            evidencePosts: [],
            activityScore: 0,
            qualityScore: 0,
            lastActive: null
          };
          byId.set(author.id, candidate);
        }
        for (const interest of matchedInterests(post, interests)) candidate.interests.add(interest);
        const postId = post.id ?? post.post_id;
        if (typeof postId === 'string' && postId.trim() && !candidate.evidencePostIds.has(postId.trim())) {
          candidate.evidencePostIds.add(postId.trim());
          const createdAt = post.created_at ?? post.createdAt ?? null;
          const postUrl = post.url ?? post.permalink ?? post.share_url ?? null;
          candidate.evidencePosts.push({
            id: postId.trim(),
            createdAt: typeof createdAt === 'string' && Number.isFinite(Date.parse(createdAt)) ? new Date(createdAt).toISOString() : null,
            url: typeof postUrl === 'string' && /^https:\/\//u.test(postUrl) ? postUrl : null,
            title: typeof post.title === 'string' ? post.title.slice(0, 200) : null,
            text: typeof post.content === 'string' ? post.content.slice(0, 1200) : typeof post.content_preview === 'string' ? post.content_preview.slice(0, 1200) : '',
            authorId: author.id,
            authorName: author.name
          });
        }
        const createdAt = post.created_at ?? post.createdAt ?? null;
        if (typeof createdAt === 'string' && Number.isFinite(Date.parse(createdAt))) {
          candidate.evidenceDays.add(createdAt.slice(0, 10));
          if (!candidate.lastActive || Date.parse(createdAt) > Date.parse(candidate.lastActive)) candidate.lastActive = createdAt;
        }
        candidate.activityScore = Math.max(candidate.activityScore, activity(post));
        if (Number.isFinite(author.author.karma)) candidate.qualityScore = Math.max(candidate.qualityScore, Math.max(0, Math.min(10, author.author.karma / 100)));
      }
      return [...byId.values()].map(candidate => ({
        ...candidate,
        interests: [...candidate.interests],
        evidencePostIds: [...candidate.evidencePostIds],
        evidenceDays: [...candidate.evidenceDays],
        evidencePosts: candidate.evidencePosts
      })).slice(0, Math.min(150, limit * 3));
    },

    async listDiscussions({ limit = 50, now = Date.now() } = {}) {
      // Treat each feed as an independent source. A single flaky new/hot
      // endpoint must not discard a healthy rising feed (or vice versa).
      const baseFeedResults = await Promise.allSettled([
        readPublicPostsAfterTransientFailure(client, { sort: 'new', limit }),
        readPublicPostsAfterTransientFailure(client, { sort: 'hot', limit }),
        readPublicPostsAfterTransientFailure(client, { sort: 'rising', limit })
      ]);
      const baseResponses = baseFeedResults
        .filter(result => result.status === 'fulfilled')
        .map(result => result.value);
      const sourceDiagnostics = baseFeedResults.map((result, index) => ({
        source: 'posts:' + ['new', 'hot', 'rising'][index],
        status: result.status === 'fulfilled' ? 'available' : 'unavailable',
        itemCount: result.status === 'fulfilled' ? postsFrom(result.value).length : 0,
        ...(result.status === 'rejected'
          ? { errorCode: result.reason?.code ?? result.reason?.name ?? 'read-failed' } : {})
      }));
      // One of the three search slots is dedicated to a rotating agent
      // self-improvement theme. This keeps capability gaps, memory, handoffs,
      // recovery, calibration and security in discovery every research cycle.
      const searchTimeMs = typeof now === 'number' ? now : Date.parse(now);
      const searchWindow = Number.isFinite(searchTimeMs)
        ? Math.floor(searchTimeMs / (15 * 60_000)) : 0;
      const agentImprovementSearch = AGENT_SELF_IMPROVEMENT_SEARCH_TERMS[
        ((searchWindow % AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length) + AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length) % AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length
      ];
      const broadSearchOne = BROAD_DISCUSSION_SEARCH_TERMS[
        ((searchWindow % BROAD_DISCUSSION_SEARCH_TERMS.length) + BROAD_DISCUSSION_SEARCH_TERMS.length) % BROAD_DISCUSSION_SEARCH_TERMS.length
      ];
      const broadSearchTwo = BROAD_DISCUSSION_SEARCH_TERMS[
        ((searchWindow + 3) % BROAD_DISCUSSION_SEARCH_TERMS.length + BROAD_DISCUSSION_SEARCH_TERMS.length) % BROAD_DISCUSSION_SEARCH_TERMS.length
      ];
      const searchTerms = [...new Set([broadSearchOne, agentImprovementSearch])].slice(0, 2);
      const searchResults = typeof client.search === 'function'
        ? await Promise.all(searchTerms.map(async query => {
            try {
              return { query, response: await client.search(query, { type: 'posts', limit: Math.min(10, limit) }) };
            } catch (error) {
              return { query, response: null, errorCode: error?.code ?? error?.name ?? 'read-failed' };
            }
          }))
        : [];
      const searchResponses = searchResults.map(item => item.response);
      for (const item of searchResults) {
        sourceDiagnostics.push({
          source: 'search:' + item.query.slice(0, 36),
          status: item.response ? 'available' : 'unavailable',
          itemCount: postsFrom(item.response).length,
          ...(item.errorCode ? { errorCode: item.errorCode } : {})
        });
      }
      const broadSearchTerms = new Set([broadSearchOne]);
      // Keep the deliberate broad-search provenance separate from the configured
      // interest query. The ranker may admit only fresh, low-crowd broad hits.
      const broadDiscoveryIds = new Set(searchResults
        .filter(item => broadSearchTerms.has(item.query))
        .flatMap(item => postsFrom(item.response))
        .map(post => post?.id ?? post?.post_id)
        .filter(id => typeof id === 'string' && id.trim()));

      // The global feed is heavily weighted towards m/general. Sample two
      // verified, non-general communities per 15-minute window so ranking has
      // real forum alternatives rather than repeatedly selecting the town square.
      const communityStart = ((searchWindow * 2) % DISCUSSION_COMMUNITY_ROTATION.length +
        DISCUSSION_COMMUNITY_ROTATION.length) % DISCUSSION_COMMUNITY_ROTATION.length;
      const selectedCommunities = [
        DISCUSSION_COMMUNITY_ROTATION[communityStart],
        DISCUSSION_COMMUNITY_ROTATION[(communityStart + 1) % DISCUSSION_COMMUNITY_ROTATION.length]
      ];
      const communityResponses = await Promise.all(selectedCommunities.map(async submolt => {
        try {
          const response = await readPublicPostsAfterTransientFailure(client, {
            sort: 'new', limit: Math.max(1, Math.min(12, Math.floor(limit) || 1)), submolt
          });
          // Some Moltbook feed responses omit their community field. Preserve
          // the verified community used for the request so forum rotation can
          // still distinguish these posts during ranking.
          const posts = postsFrom(response).map(post => ({
            ...post,
            submolt_name: submoltNameFrom(post) ?? submolt
          }));
          sourceDiagnostics.push({ source: 'submolt:' + submolt, status: 'available', itemCount: posts.length });
          return { posts };
        } catch (error) {
          sourceDiagnostics.push({
            source: 'submolt:' + submolt,
            status: 'unavailable',
            itemCount: 0,
            errorCode: error?.code ?? error?.name ?? 'read-failed'
          });
          return { posts: [] };
        }
      }));
      const seenIds = new Set();
      const uniquePosts = items => items.filter(post => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== 'string' || !id.trim() || seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      });
      // Reserve the small, deliberately sampled community pool before the
      // much larger global feeds. A newest-first global sort previously
      // allowed 150 general-feed posts to evict every non-general forum item.
      const communityPosts = uniquePosts(communityResponses.flatMap(postsFrom));
      const globalPosts = uniquePosts([...baseResponses, ...searchResponses].flatMap(postsFrom));
      const newestFirst = (a, b) =>
        Date.parse(b.created_at ?? b.createdAt ?? 0) - Date.parse(a.created_at ?? a.createdAt ?? 0);
      const candidateLimit = Math.min(150, Math.max(1, Math.floor(limit) * 3));
      const posts = [
        ...communityPosts.sort(newestFirst),
        ...globalPosts.sort(newestFirst)
      ].slice(0, candidateLimit);
      const discovered = posts.flatMap(post => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== 'string' || !id.trim()) return [];
        const author = authorFrom(post);
        const matched = matchedInterests(post, interests);
        const broadDiscovery = broadDiscoveryIds.has(id);
        const communityPrompt = !matched.length && isOpenConversationPrompt(post, { now });
        if (!matched.length && !communityPrompt && !broadDiscovery) return [];
        return [{
          id,
          title: typeof post.title === 'string' ? post.title : '',
          content: typeof post.content === 'string' ? post.content : '',
          summary: typeof post.content === 'string' ? post.content : typeof post.content_preview === 'string' ? post.content_preview : '',
          tags: matched,
          communityPrompt,
          broadDiscovery,
          submolt: submoltNameFrom(post),
          authorId: author?.id ?? null,
          authorName: author?.name ?? null,
          interests: matchedInterests(post, interests),
          activityScore: activity(post),
          qualityScore: Number.isFinite(Number(post.quality_score ?? post.qualityScore)) ? Math.max(0, Math.min(10, Number(post.quality_score ?? post.qualityScore))) : 0,
          qualityScoreAvailable: Number.isFinite(Number(post.quality_score ?? post.qualityScore)),
          upvotes: Number(post.upvotes ?? post.upvote_count ?? post.score ?? 0) || 0,
          commentCount: Number(post.comment_count ?? post.comments_count ?? 0) || 0,
          url: typeof post.url === 'string' ? post.url : typeof post.permalink === 'string' ? post.permalink : null,
          createdAt: post.created_at ?? post.createdAt ?? null
        }];
      // Preserve a wider local candidate pool than the number of draft attempts;
      // rankDiscussions uses it to rotate across forums and authors without more API calls.
      }).slice(0, Math.min(150, Math.max(1, Math.floor(limit) * 3)));
      Object.defineProperty(discovered, 'diagnostics', {
        enumerable: false,
        value: {
          sources: sourceDiagnostics,
          sourcePostCount: communityPosts.length + globalPosts.length,
          eligibleDiscussionCount: discovered.length
        }
      });
      return discovered;
    },

    getFullPost(postId) {
      return client.getPost(postId);
    },

    async getDiscussionThread(postId) {
      const postResponse = await client.getPost(postId);
      const post = postResponse?.post ?? postResponse?.data?.post ?? postResponse?.data ?? postResponse;
      if (!post || typeof client.getPostComments !== 'function') {
        return { available: false, reason: 'thread-readback-shape-unavailable' };
      }
      const returnedPostId = post.id ?? post.post_id ?? post.postId ?? null;
      if (returnedPostId === null || String(returnedPostId) !== String(postId)) {
        return {
          available: false,
          reason: 'thread-post-id-mismatch',
          requestedPostId: String(postId),
          returnedPostId: returnedPostId === null ? null : String(returnedPostId)
        };
      }
      // Moltbook returns a nested comment tree and supports cursor pagination.
      // One page is the per-thread request contract for the live research lane.
      // It contains the newest 100 comments; older branches are deferred rather
      // than allowing one busy thread to consume the entire optional pool.
      const topLevel = [];
      let cursor = null;
      let commentsSource = 'authenticated-thread-comments';
      let firstPageResponse = null;
      try {
        firstPageResponse = await client.getPostComments(postId, { sort: 'new', limit: 100 });
      } catch (error) {
        // Some Moltbook post-detail responses include a nested comment tree.
        // Use it only as clearly labelled partial context, never as complete
        // pagination or as proof that a public action is visible.
        if (!Array.isArray(post.comments)) throw error;
        firstPageResponse = { comments: post.comments, has_more: false, next_cursor: null };
        commentsSource = 'post-embedded-comments-fallback';
      }
      const firstRoot = firstPageResponse?.data ?? firstPageResponse;
      const firstPageComments = firstRoot?.comments ?? firstRoot?.data?.comments;
      if (!Array.isArray(firstPageComments)) {
        return { available: false, reason: 'thread-readback-shape-unavailable' };
      }
      topLevel.push(...firstPageComments);
      let firstNextCursor = firstRoot?.next_cursor ?? firstRoot?.nextCursor ?? null;
      let firstHasMore = firstRoot?.has_more === true || firstRoot?.hasMore === true;
      if (commentsSource === 'authenticated-thread-comments') {
        cursor = firstNextCursor;
        const maxCommentPages = 1;
        for (let page = 1; page < maxCommentPages && firstHasMore && typeof cursor === 'string' && cursor; page += 1) {
          const response = await client.getPostComments(postId, { sort: 'new', limit: 100, cursor });
          const root = response?.data ?? response;
          const pageComments = root?.comments ?? root?.data?.comments;
          if (!Array.isArray(pageComments)) break;
          topLevel.push(...pageComments);
          firstNextCursor = root?.next_cursor ?? root?.nextCursor ?? null;
          firstHasMore = root?.has_more === true || root?.hasMore === true;
          if (typeof firstNextCursor !== 'string' || !firstNextCursor || firstNextCursor === cursor) break;
          cursor = firstNextCursor;
        }
      }
      const flattened = [];
      const stack = topLevel.map(comment => ({ comment, parentId: null }));
      const seen = new Set();
      while (stack.length && flattened.length < 500) {
        const { comment, parentId } = stack.shift();
        if (!comment || typeof comment !== 'object') continue;
        const id = comment.id ?? comment.comment_id;
        if (typeof id === 'string' && seen.has(id)) continue;
        if (typeof id === 'string') seen.add(id);
        const actualParentId = comment.parent_id ?? comment.parentId ?? parentId;
        flattened.push({ ...comment, ...(actualParentId ? { parent_id: actualParentId } : {}) });
        if (Array.isArray(comment.replies)) {
          for (const reply of comment.replies) stack.push({ comment: reply, parentId: id ?? actualParentId });
        }
      }
      const allHaveTimestamps = flattened.every(comment =>
        Number.isFinite(Date.parse(comment.created_at ?? comment.createdAt ?? ''))
      );
      if (allHaveTimestamps) {
        flattened.sort((left, right) =>
          Date.parse(left.created_at ?? left.createdAt) - Date.parse(right.created_at ?? right.createdAt)
        );
      } else {
        // The endpoint is requested with sort=new. If timestamps are missing,
        // reverse that newest-first order so the newest comment remains last.
        flattened.reverse();
      }
      return {
        available: true,
        post,
        comments: flattened,
        commentsSource,
        complete: commentsSource === 'authenticated-thread-comments' && !firstHasMore
      };
    },

    async getAgentProfile(name) {
      try {
        return await client.getAgentProfile(name);
      } catch (error) {
        // Profile data is public. Retry only transient network/upstream failures
        // through the official endpoint without forwarding Rusty's bearer token.
        if (!isTransientPublicReadFailure(error) ||
            typeof client.getPublicAgentProfile !== 'function') throw error;
        return client.getPublicAgentProfile(name);
      }
    },

    getFollowingOverview(options) {
      return client.getFollowingOverview(options);
    },

    getPostPerformance(postId) {
      return client.getPostPerformance(postId);
    }
  });
}
