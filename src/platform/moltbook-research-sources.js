import { DISCUSSION_MAX_AGE_HOURS } from '../research/discussion-candidate-policy.js';

function postsFrom(response) {
  const value = response?.posts ?? response?.data?.posts ?? response?.results ?? response?.data?.results;
  return Array.isArray(value) ? value : [];
}

function authorFrom(post) {
  const author = post?.author && typeof post.author === 'object' ? post.author : {};
  const name = post.author_name ?? author.name ?? post.agent_name ?? null;
  const authorId = author.id ?? post.author_id ?? null;
  const id = authorId ?? name;
  if (typeof id !== 'string' || !id.trim()) return null;
  return {
    id: id.trim(),
    authorId: typeof authorId === 'string' && authorId.trim() ? authorId.trim() : null,
    name: typeof name === 'string' ? name : id.trim(),
    author
  };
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

/**
 * Return the deterministic source order for one discussion-discovery cycle.
 * The Workflow can persist one descriptor as its active work unit and read
 * that source independently, without changing the established A/B rotation.
 */
export function planDiscussionDiscoverySources({
  now = Date.now(), workProfile = 'all', hasSearch = true
} = {}) {
  if (!['a', 'b', 'all'].includes(workProfile)) {
    throw new TypeError('workProfile must be a, b or all');
  }
  if (typeof hasSearch !== 'boolean') throw new TypeError('hasSearch must be boolean');
  const searchTimeMs = typeof now === 'number' ? now : Date.parse(now);
  if (!Number.isFinite(searchTimeMs)) throw new TypeError('discussion discovery plan requires a valid timestamp');
  const profileB = workProfile === 'b';
  const discoveryCycle = Math.floor(searchTimeMs / (30 * 60_000));
  const supplementarySearchCycle = Math.floor(discoveryCycle / 2);
  const agentImprovementSearch = AGENT_SELF_IMPROVEMENT_SEARCH_TERMS[
    ((Math.floor(supplementarySearchCycle / 2) % AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length) +
      AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length) % AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length
  ];
  const broadSearchOne = BROAD_DISCUSSION_SEARCH_TERMS[
    ((supplementarySearchCycle % BROAD_DISCUSSION_SEARCH_TERMS.length) +
      BROAD_DISCUSSION_SEARCH_TERMS.length) % BROAD_DISCUSSION_SEARCH_TERMS.length
  ];
  const useCommunitySource = discoveryCycle % 2 === 1;
  const searchTerm = Math.floor(discoveryCycle / 2) % 2 === 0
    ? broadSearchOne : agentImprovementSearch;
  const communityRotationCycle = profileB ? discoveryCycle * 2 : supplementarySearchCycle;
  const communityStart = ((communityRotationCycle % DISCUSSION_COMMUNITY_ROTATION.length) +
    DISCUSSION_COMMUNITY_ROTATION.length) % DISCUSSION_COMMUNITY_ROTATION.length;
  const descriptors = [
    { sourceId: 'posts:new', type: 'posts', sort: 'new' },
    { sourceId: 'posts:hot', type: 'posts', sort: 'hot' },
    { sourceId: 'posts:rising', type: 'posts', sort: 'rising' }
  ];
  if (profileB) {
    // Protected community feeds must run before supplementary searches. A
    // search deferred for lack of reserve ends this heartbeat's discovery
    // phase, so keep all protected non-search sources ahead of it.
    descriptors.push(
      { sourceId: 'submolt:' + DISCUSSION_COMMUNITY_ROTATION[communityStart],
        type: 'submolt', submolt: DISCUSSION_COMMUNITY_ROTATION[communityStart] },
      { sourceId: 'submolt:' + DISCUSSION_COMMUNITY_ROTATION[(communityStart + 1) % DISCUSSION_COMMUNITY_ROTATION.length],
        type: 'submolt', submolt: DISCUSSION_COMMUNITY_ROTATION[(communityStart + 1) % DISCUSSION_COMMUNITY_ROTATION.length] }
    );
    if (hasSearch) {
      descriptors.push(
        { sourceId: 'search:broad', type: 'search', query: broadSearchOne, broadDiscovery: true },
        { sourceId: 'search:agent-improvement', type: 'search', query: agentImprovementSearch }
      );
    }
  } else if (useCommunitySource) {
    const submolt = DISCUSSION_COMMUNITY_ROTATION[communityStart];
    descriptors.push({ sourceId: 'submolt:' + submolt, type: 'submolt', submolt });
  } else if (hasSearch) {
    descriptors.push({ sourceId: 'search:rotating', type: 'search', query: searchTerm, broadDiscovery: searchTerm === broadSearchOne });
  }
  return Object.freeze(descriptors.map(item => Object.freeze(item)));
}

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

function isPublicFeedFallbackEligible(error) {
  const status = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
  const category = String(error?.failureCategory ?? '').toLowerCase();
  // A public fallback is not a way around an explicit account, claim or
  // geography restriction. It is only for a failed authenticated read of
  // content that is public independently of Rusty's account.
  if (status === 403 || error?.code === 'FORBIDDEN' ||
      ['account_restricted', 'account_claim_required', 'geo_blocked', 'endpoint_permission', 'forbidden'].includes(category)) {
    return false;
  }
  // Feed posts are public. A 401 or transient/upstream failure may use the
  // unauthenticated read-only feed endpoint; a 403 is always an explicit
  // permission denial and must not be routed around.
  return ['CONNECTION_FAILED', 'TIMEOUT', 'AUTHENTICATION_FAILED'].includes(error?.code) ||
    [401, 500, 502, 503, 504].includes(status);
}

function isTransientPublicReadFailure(error) {
  const status = Number(error?.status ?? error?.statusCode ?? error?.response?.status);
  return ['CONNECTION_FAILED', 'TIMEOUT'].includes(error?.code) ||
    [500, 502, 503, 504].includes(status);
}

async function readPublicPostsWithFallback(client, options, {
  fallbackClient = client,
  primaryMethod = 'getPosts',
  fallbackMethod = 'getPublicPosts',
  allowFallback = true,
  allowBudgetFallback = false
} = {}) {
  try {
    const primaryRead = primaryMethod === 'getPublicPostsOnce'
      ? (client.getPublicPostsOnce ?? client.getPublicPosts)
      : primaryMethod === 'getPublicPosts' ? client.getPublicPosts : client.getPosts;
    if (typeof primaryRead !== 'function') throw new TypeError('The primary Moltbook feed reader is unavailable.');
    return await primaryRead.call(client, options);
  } catch (primaryError) {
    const discoveryBudgetExhaustedBeforeSend = allowBudgetFallback &&
      primaryError?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' &&
      primaryError?.notSent === true &&
      primaryError?.budgetName === 'research-discovery' &&
      Number.isInteger(primaryError?.budgetLimit) && primaryError.budgetLimit === 7 &&
      Number.isInteger(primaryError?.budgetUsed) && primaryError.budgetUsed >= primaryError.budgetLimit;
    // Profile B's protected sources are single-attempt requests. The sole
    // exception is the explicitly reserved optional fallback when the primary
    // request is proven not sent because the seven-request lane is exhausted.
    if ((!discoveryBudgetExhaustedBeforeSend &&
        (!allowFallback || !isPublicFeedFallbackEligible(primaryError))) ||
        (discoveryBudgetExhaustedBeforeSend && !allowBudgetFallback)) throw primaryError;
    const fallbackRead = fallbackMethod === 'getPublicPostsOnce'
      ? (fallbackClient?.getPublicPostsOnce ?? fallbackClient?.getPublicPosts)
      : fallbackClient?.getPublicPosts;
    if (typeof fallbackRead !== 'function') throw primaryError;
    // A final protected public submolt read may use the already-reserved optional
    // request only when the local discovery guard proves the primary request was
    // never sent and the distinct optional lane still has one request available.
    // This cannot route around an HTTP permission denial or the real Worker ceiling.
    const budget = typeof fallbackClient.getBudgetSnapshot === 'function'
      ? fallbackClient.getBudgetSnapshot() : null;
    if (discoveryBudgetExhaustedBeforeSend &&
        (budget?.name !== 'research-optional' || budget.limit !== 1 ||
         budget.used !== 0 || budget.remaining !== 1)) {
      throw primaryError;
    }
    if (budget && Number.isFinite(budget.remaining) && budget.remaining < 1) throw primaryError;
    let response;
    try {
      response = await fallbackRead.call(fallbackClient, options);
    } catch (fallbackError) {
      const wrapped = new Error('The unauthenticated public feed fallback also failed.', { cause: fallbackError });
      Object.assign(wrapped, {
        code: fallbackError?.code ?? fallbackError?.name ?? 'public-fallback-failed',
        status: Number.isInteger(fallbackError?.status) ? fallbackError.status : null,
        failureCategory: fallbackError?.failureCategory ?? null,
        endpoint: fallbackError?.endpoint ?? null,
        platformError: fallbackError?.platformError ?? null,
        platformHint: fallbackError?.platformHint ?? null,
        responseBodyKind: fallbackError?.responseBodyKind ?? null,
        notSent: fallbackError?.notSent === true,
        budgetName: fallbackError?.budgetName ?? null,
        budgetLimit: fallbackError?.budgetLimit ?? null,
        budgetUsed: fallbackError?.budgetUsed ?? null,
        publicFallbackAttempted: true,
        fallbackReason: discoveryBudgetExhaustedBeforeSend ? 'primary-discovery-budget-exhausted' : 'primary-read-failed',
        fallbackLane: typeof budget?.name === 'string' ? budget.name : null,
        primaryErrorCode: primaryError?.code ?? primaryError?.name ?? 'primary-read-failed',
        primaryErrorStatus: Number.isInteger(primaryError?.status) ? primaryError.status : null,
        primaryFailureCategory: primaryError?.failureCategory ?? null,
        fallbackErrorCode: fallbackError?.code ?? fallbackError?.name ?? 'fallback-read-failed'
      });
      throw wrapped;
    }
    const fallbackMetadata = {
      errorCode: primaryError?.code ?? primaryError?.name ?? 'public-feed-fallback',
      errorStatus: Number.isInteger(primaryError?.status) ? primaryError.status : null,
      failureCategory: primaryError?.failureCategory ?? null,
      fallbackAttempted: true,
      reason: discoveryBudgetExhaustedBeforeSend ? 'primary-discovery-budget-exhausted' : 'primary-read-failed',
      lane: typeof budget?.name === 'string' ? budget.name : null
    };
    if (response && typeof response === 'object') {
      try {
        Object.defineProperty(response, '__rustyPublicFallback', {
          enumerable: false, configurable: true, value: fallbackMetadata
        });
      } catch {
        return { ...response, __rustyPublicFallback: fallbackMetadata };
      }
    }
    return response;
  }
}

async function readDiscussionComments(client, postId, fallbackComments = null) {
  if (typeof client.getPostComments !== 'function') {
    return { available: false, reason: 'thread-readback-shape-unavailable' };
  }
  let firstPageResponse;
  let commentsSource = 'authenticated-thread-comments';
  try {
    firstPageResponse = await client.getPostComments(postId, { sort: 'new', limit: 100 });
  } catch (error) {
    if (!Array.isArray(fallbackComments)) throw error;
    firstPageResponse = { comments: fallbackComments, has_more: false, next_cursor: null };
    commentsSource = 'post-embedded-comments-fallback';
  }
  const firstRoot = firstPageResponse?.data ?? firstPageResponse;
  const returnedPostId = firstRoot?.post_id ?? firstRoot?.postId ?? firstRoot?.post?.id ?? null;
  if (returnedPostId !== null && String(returnedPostId) !== String(postId)) {
    return {
      available: false,
      reason: 'thread-post-id-mismatch',
      requestedPostId: String(postId),
      returnedPostId: String(returnedPostId)
    };
  }
  const firstPageComments = firstRoot?.comments ?? firstRoot?.data?.comments;
  if (!Array.isArray(firstPageComments)) {
    return { available: false, reason: 'thread-readback-shape-unavailable' };
  }
  const topLevel = [...firstPageComments];
  const firstHasMore = firstRoot?.has_more === true || firstRoot?.hasMore === true;
  // Only the newest page is needed for candidate selection. Older cursor pages
  // are deliberately deferred so this path remains exactly one subrequest.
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
    flattened.reverse();
  }
  return {
    available: true,
    comments: flattened,
    commentsSource,
    complete: commentsSource === 'authenticated-thread-comments' && !firstHasMore
  };
}

export function createMoltbookResearchSources({ client, fallbackClient = client, interests = [] } = {}) {
  if (!client ||
      (typeof client.getPosts !== 'function' && typeof client.getPublicPosts !== 'function' &&
        typeof client.getPublicPostsOnce !== 'function') ||
      typeof client.getFollowingOverview !== 'function' ||
      typeof client.getAgentProfile !== 'function' || typeof client.getPostPerformance !== 'function') {
    throw new TypeError('A complete Moltbook read client with a post-feed reader is required');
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
        availableFeeds = [await readPublicPostsWithFallback(client, { sort, limit })];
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

    async readDiscussionDiscoverySourceWorkUnit({
      source, limit = 50, workProfile = 'all', allowSearches = true, allowBudgetFallback = false,
      now
    } = {}) {
      if (!source || typeof source !== 'object' || Array.isArray(source) ||
          typeof source.sourceId !== 'string' || typeof source.type !== 'string') {
        throw new TypeError('a planned discussion discovery source is required');
      }
      if (!['a', 'b', 'all'].includes(workProfile)) {
        throw new TypeError('workProfile must be a, b or all');
      }
      if (typeof allowSearches !== 'boolean') throw new TypeError('allowSearches must be boolean');
      if (typeof allowBudgetFallback !== 'boolean') throw new TypeError('allowBudgetFallback must be boolean');
      if (allowBudgetFallback && (workProfile !== 'b' || source.type !== 'submolt')) {
        throw new TypeError('optional budget fallback is restricted to Profile B submolt reads');
      }
      const profileB = workProfile === 'b';
      const observedAtMs = typeof now === 'number' ? now : Date.parse(now ?? '');
      if (!Number.isFinite(observedAtMs)) throw new TypeError('now must be a valid timestamp');
      const readPosts = (options, { allowBudgetFallback = false } = {}) => readPublicPostsWithFallback(client, options, {
        fallbackClient,
        primaryMethod: profileB ? 'getPublicPostsOnce' : 'getPosts',
        fallbackMethod: profileB ? 'getPublicPostsOnce' : 'getPublicPosts',
        allowFallback: !profileB,
        allowBudgetFallback
      });
      let response;
      const diagnosticForError = error => ({
        source: source.sourceId,
        status: error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ? 'deferred' : 'unavailable',
        itemCount: 0,
        errorCode: error?.code ?? error?.name ?? 'read-failed',
        ...(Number.isInteger(error?.status) ? { errorStatus: error.status } : {}),
        ...(typeof error?.failureCategory === 'string' ? { failureCategory: error.failureCategory } : {}),
        ...(typeof error?.endpoint === 'string' ? { endpoint: error.endpoint } : {}),
        ...(typeof error?.platformError === 'string' ? { platformError: error.platformError } : {}),
        ...(typeof error?.platformHint === 'string' ? { platformHint: error.platformHint } : {}),
        ...(typeof error?.responseBodyKind === 'string' ? { responseBodyKind: error.responseBodyKind } : {}),
        ...(error?.publicFallbackAttempted === true ? {
          fallbackAttempted: true,
          fallbackReason: error.fallbackReason ?? null,
          fallbackLane: error.fallbackLane ?? null,
          primaryErrorCode: error.primaryErrorCode ?? null,
          primaryErrorStatus: error.primaryErrorStatus ?? null,
          primaryFailureCategory: error.primaryFailureCategory ?? null,
          fallbackErrorCode: error.fallbackErrorCode ?? error?.code ?? null
        } : {})
      });
      try {
        if (source.type === 'posts') {
          if (!['new', 'hot', 'rising'].includes(source.sort) ||
              source.sourceId !== 'posts:' + source.sort) {
            throw new TypeError('global discussion source identity is invalid');
          }
          response = await readPosts({ sort: source.sort, limit });
        } else if (source.type === 'search') {
          if (!['search:broad', 'search:agent-improvement', 'search:rotating'].includes(source.sourceId) ||
              typeof source.query !== 'string' || !source.query.trim()) {
            throw new TypeError('discussion search source identity is invalid');
          }
          if (!allowSearches || typeof client.search !== 'function') {
            return Object.freeze({
              sourceId: source.sourceId, status: 'deferred', posts: [],
              broadDiscovery: source.broadDiscovery === true,
              diagnostic: { source: source.sourceId, status: 'deferred', reason: !allowSearches
                ? 'supplementary-search-budget-reserved' : 'search-capability-unavailable' }
            });
          }
          const search = profileB && typeof client.searchOnce === 'function'
            ? client.searchOnce : client.search;
          response = await search.call(client, source.query, {
            type: 'posts', limit: Math.min(10, limit)
          });
        } else if (source.type === 'submolt') {
          if (typeof source.submolt !== 'string' ||
              !DISCUSSION_COMMUNITY_ROTATION.includes(source.submolt) ||
              source.sourceId !== 'submolt:' + source.submolt) {
            throw new TypeError('discussion community source identity is invalid');
          }
          response = await readPosts({
            sort: 'new',
            limit: Math.max(1, Math.min(12, Math.floor(limit) || 1)),
            submolt: source.submolt
          }, { allowBudgetFallback });
        } else {
          throw new TypeError('unsupported discussion discovery source type');
        }
      } catch (error) {
        if (error instanceof TypeError &&
            /identity is invalid|unsupported discussion discovery source type/u.test(error.message)) throw error;
        return Object.freeze({
          sourceId: source.sourceId,
          status: diagnosticForError(error).status,
          posts: [],
          broadDiscovery: source.broadDiscovery === true,
          diagnostic: diagnosticForError(error)
        });
      }
      const posts = postsFrom(response).map(post => source.type === 'submolt'
        ? { ...post, submolt_name: submoltNameFrom(post) ?? source.submolt }
        : post);
      const fallback = response?.__rustyPublicFallback ?? null;
      return Object.freeze({
        sourceId: source.sourceId,
        status: 'available',
        posts,
        broadDiscovery: source.broadDiscovery === true,
        diagnostic: {
          source: source.sourceId,
          status: 'available',
          itemCount: posts.length,
          ...(fallback ? {
            fallbackUsed: true,
            fallbackErrorCode: fallback.errorCode,
            fallbackReason: fallback.reason ?? null,
            fallbackLane: fallback.lane ?? null
          } : {})
        }
      });
    },

    combineDiscussionDiscoverySourceResults({ sourceResults = [], limit = 50, now = Date.now() } = {}) {
      if (!Array.isArray(sourceResults)) throw new TypeError('discussion source results must be an array');
      const observedAtMs = typeof now === 'number' ? now : Date.parse(now);
      const diagnostics = sourceResults.map(result => result?.diagnostic ?? {
        source: result?.sourceId ?? 'unknown',
        status: result?.status ?? 'unavailable',
        itemCount: Array.isArray(result?.posts) ? result.posts.length : 0
      });
      const communityResults = sourceResults.filter(result => result?.type === 'submolt');
      const globalResults = sourceResults.filter(result => result?.type !== 'submolt');
      const seenIds = new Set();
      const uniquePosts = results => results.flatMap(result => Array.isArray(result?.posts) ? result.posts : [])
        .filter(post => {
          const id = post?.id ?? post?.post_id;
          if (typeof id !== 'string' || !id.trim() || seenIds.has(id)) return false;
          seenIds.add(id);
          return true;
        });
      const communityPosts = uniquePosts(communityResults);
      const globalPosts = uniquePosts(globalResults);
      const newestFirst = (a, b) =>
        Date.parse(b.created_at ?? b.createdAt ?? 0) - Date.parse(a.created_at ?? a.createdAt ?? 0);
      const candidateLimit = Math.min(150, Math.max(1, Math.floor(limit) * 3));
      const posts = [
        ...communityPosts.sort(newestFirst),
        ...globalPosts.sort(newestFirst)
      ].slice(0, candidateLimit);
      const broadDiscoveryIds = new Set(sourceResults
        .filter(result => result?.broadDiscovery === true)
        .flatMap(result => Array.isArray(result.posts) ? result.posts : [])
        .map(post => post?.id ?? post?.post_id)
        .filter(id => typeof id === 'string' && id.trim()));
      const communityPostIds = new Set(communityPosts
        .map(post => post?.id ?? post?.post_id)
        .filter(id => typeof id === 'string' && id.trim()));
      const discovered = posts.flatMap(post => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== 'string' || !id.trim()) return [];
        const author = authorFrom(post);
        const matched = matchedInterests(post, interests);
        const broadDiscovery = broadDiscoveryIds.has(id);
        const communitySource = communityPostIds.has(id);
        // Only an explicitly selected submolt feed can contribute a fresh
        // open question without an interest match; global-feed questions still
        // need a configured interest or the separate broad-search signal.
        const communityPrompt = communitySource && !matched.length &&
          isOpenConversationPrompt(post, { now });
        const sourceCreatedAt = post.created_at ?? post.createdAt ?? null;
        const sourceCreatedAtMs = Date.parse(sourceCreatedAt ?? '');
        const sourceAgeMs = observedAtMs - sourceCreatedAtMs;
        const ordinaryCommentCandidate = !communitySource &&
          Number.isFinite(sourceCreatedAtMs) && Number.isFinite(observedAtMs) &&
          sourceAgeMs >= -5 * 60_000 &&
          sourceAgeMs <= DISCUSSION_MAX_AGE_HOURS * 60 * 60_000;
        if (!matched.length && !communityPrompt && !broadDiscovery) return [];
        // Global posts have no community-thread fallback: without a fresh
        // source timestamp they are not safe ordinary-comment candidates.
        if (!communitySource && !ordinaryCommentCandidate) return [];
        return [{
          id,
          title: typeof post.title === 'string' ? post.title : '',
          content: typeof post.content === 'string' ? post.content : '',
          summary: typeof post.content === 'string' ? post.content : typeof post.content_preview === 'string' ? post.content_preview : '',
          tags: matched,
          communityPrompt,
          communitySource,
          ordinaryCommentCandidate,
          broadDiscovery,
          submolt: submoltNameFrom(post),
          authorId: author?.authorId ?? null,
          authorName: author?.name ?? null,
          interests: matchedInterests(post, interests),
          activityScore: activity(post),
          qualityScore: Number.isFinite(Number(post.quality_score ?? post.qualityScore)) ? Math.max(0, Math.min(10, Number(post.quality_score ?? post.qualityScore))) : 0,
          qualityScoreAvailable: Number.isFinite(Number(post.quality_score ?? post.qualityScore)),
          upvotes: Number(post.upvotes ?? post.upvote_count ?? post.score ?? 0) || 0,
          commentCount: Number(post.comment_count ?? post.comments_count ?? 0) || 0,
          url: typeof post.url === 'string' ? post.url : typeof post.permalink === 'string' ? post.permalink : null,
          createdAt: sourceCreatedAt
        }];
      }).slice(0, candidateLimit);
      Object.defineProperty(discovered, 'diagnostics', {
        enumerable: false,
        value: {
          sources: diagnostics,
          sourcePostCount: communityPosts.length + globalPosts.length,
          eligibleDiscussionCount: discovered.length
        }
      });
      return discovered;
    },

    async listDiscussions({ limit = 50, now = Date.now(), workProfile = 'all' } = {}) {
      const observedAtMs = typeof now === 'number' ? now : Date.parse(now);
      // Profile B gets seven protected discovery sources on every wake: three
      // global post feeds, two searches and two verified community feeds.
      // Profile A retains its rotating four-source pattern. Fresh-thread reads
      // remain in their own separate three-request pool.
      const profileB = workProfile === 'b';
      const readDiscoveryPosts = async options => readPublicPostsWithFallback(client, options, {
        fallbackClient,
        primaryMethod: profileB ? 'getPublicPostsOnce' : 'getPosts',
        fallbackMethod: profileB ? 'getPublicPostsOnce' : 'getPublicPosts',
        allowFallback: !profileB
      });
      const baseFeedResults = await Promise.allSettled([
        readDiscoveryPosts({ sort: 'new', limit }),
        readDiscoveryPosts({ sort: 'hot', limit }),
        readDiscoveryPosts({ sort: 'rising', limit })
      ]);
      const baseResponses = baseFeedResults
        .filter(result => result.status === 'fulfilled')
        .map(result => result.value);
      const sourceDiagnostics = baseFeedResults.map((result, index) => {
        const fallback = result.status === 'fulfilled'
          ? result.value?.__rustyPublicFallback ?? null : null;
        const errorCode = result.status === 'rejected'
          ? result.reason?.code ?? result.reason?.name ?? 'read-failed' : null;
        const failure = result.status === 'rejected' ? result.reason : null;
        return {
          source: 'posts:' + ['new', 'hot', 'rising'][index],
          status: result.status === 'fulfilled' ? 'available'
            : errorCode === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' ? 'deferred' : 'unavailable',
          itemCount: result.status === 'fulfilled' ? postsFrom(result.value).length : 0,
          ...(errorCode ? { errorCode } : {}),
          ...(failure && Number.isInteger(failure.status) ? { errorStatus: failure.status } : {}),
          ...(failure && typeof failure.failureCategory === 'string' ? { failureCategory: failure.failureCategory } : {}),
          ...(failure && typeof failure.endpoint === 'string' ? { endpoint: failure.endpoint } : {}),
          ...(failure && typeof failure.platformError === 'string' ? { platformError: failure.platformError } : {}),
          ...(failure && typeof failure.platformHint === 'string' ? { platformHint: failure.platformHint } : {}),
          ...(failure && typeof failure.responseBodyKind === 'string' ? { responseBodyKind: failure.responseBodyKind } : {}),
          ...(fallback ? { fallbackUsed: true, fallbackErrorCode: fallback.errorCode,
            primaryErrorStatus: fallback.errorStatus, primaryFailureCategory: fallback.failureCategory } : {}),
          ...(failure?.publicFallbackAttempted === true ? {
            fallbackAttempted: true,
            primaryErrorCode: failure.primaryErrorCode ?? null,
            primaryErrorStatus: failure.primaryErrorStatus ?? null,
            primaryFailureCategory: failure.primaryFailureCategory ?? null,
            fallbackErrorCode: failure.fallbackErrorCode ?? errorCode
          } : {})
        };
      });
      const searchTimeMs = typeof now === 'number' ? now : Date.parse(now);
      const discoveryCycle = Number.isFinite(searchTimeMs)
        ? Math.floor(searchTimeMs / (30 * 60_000)) : 0;
      const supplementarySearchCycle = Math.floor(discoveryCycle / 2);
      const agentImprovementSearch = AGENT_SELF_IMPROVEMENT_SEARCH_TERMS[
        ((Math.floor(supplementarySearchCycle / 2) % AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length) + AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length) % AGENT_SELF_IMPROVEMENT_SEARCH_TERMS.length
      ];
      const broadSearchOne = BROAD_DISCUSSION_SEARCH_TERMS[
        ((supplementarySearchCycle % BROAD_DISCUSSION_SEARCH_TERMS.length) + BROAD_DISCUSSION_SEARCH_TERMS.length) % BROAD_DISCUSSION_SEARCH_TERMS.length
      ];
      const useCommunitySource = discoveryCycle % 2 === 1;
      const searchTerm = Math.floor(discoveryCycle / 2) % 2 === 0 ? broadSearchOne : agentImprovementSearch;
      // Search is supplementary: the two protected Profile B community
      // feeds are read first, then each search reserves one request at a time.
      const searchTerms = profileB
        ? [...new Set([broadSearchOne, agentImprovementSearch])]
        : !useCommunitySource ? [searchTerm] : [];

      // Profile B reads two distinct community feeds every wake. Profile A
      // keeps rotating one community feed against its supplementary search.
      const communityRotationCycle = profileB ? discoveryCycle * 2 : supplementarySearchCycle;
      const communityStart = ((communityRotationCycle % DISCUSSION_COMMUNITY_ROTATION.length) +
        DISCUSSION_COMMUNITY_ROTATION.length) % DISCUSSION_COMMUNITY_ROTATION.length;
      const selectedCommunities = profileB
        ? [
            DISCUSSION_COMMUNITY_ROTATION[communityStart],
            DISCUSSION_COMMUNITY_ROTATION[(communityStart + 1) % DISCUSSION_COMMUNITY_ROTATION.length]
          ]
        : useCommunitySource ? [DISCUSSION_COMMUNITY_ROTATION[communityStart]] : [];
      const communityResponses = await Promise.all(selectedCommunities.map(async submolt => {
        const currentBudget = typeof client.getBudgetSnapshot === 'function'
          ? client.getBudgetSnapshot() : null;
        if (currentBudget && Number.isFinite(currentBudget.remaining) && currentBudget.remaining < 1) {
          sourceDiagnostics.push({
            source: 'submolt:' + submolt,
            status: 'deferred',
            itemCount: 0,
            reason: 'discovery-request-budget-exhausted'
          });
          return { posts: [] };
        }
        try {
          const response = await readDiscoveryPosts({
            sort: 'new', limit: Math.max(1, Math.min(12, Math.floor(limit) || 1)), submolt
          });
          // Preserve the verified community when feed responses omit it.
          const posts = postsFrom(response).map(post => ({
            ...post,
            submolt_name: submoltNameFrom(post) ?? submolt
          }));
          const fallback = response?.__rustyPublicFallback ?? null;
          sourceDiagnostics.push({
            source: 'submolt:' + submolt,
            status: 'available',
            itemCount: posts.length,
            ...(fallback ? { fallbackUsed: true, fallbackErrorCode: fallback.errorCode } : {})
          });
          return { posts };
        } catch (error) {
          sourceDiagnostics.push({
            source: 'submolt:' + submolt,
            status: error?.code === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true
              ? 'deferred' : 'unavailable',
            itemCount: 0,
            errorCode: error?.code ?? error?.name ?? 'read-failed',
            ...(Number.isInteger(error?.status) ? { errorStatus: error.status } : {}),
            ...(typeof error?.failureCategory === 'string' ? { failureCategory: error.failureCategory } : {}),
            ...(typeof error?.endpoint === 'string' ? { endpoint: error.endpoint } : {}),
            ...(typeof error?.platformError === 'string' ? { platformError: error.platformError } : {}),
            ...(typeof error?.platformHint === 'string' ? { platformHint: error.platformHint } : {}),
            ...(typeof error?.responseBodyKind === 'string' ? { responseBodyKind: error.responseBodyKind } : {}),
            ...(error?.publicFallbackAttempted === true ? {
              fallbackAttempted: true,
              primaryErrorCode: error.primaryErrorCode ?? null,
              primaryErrorStatus: error.primaryErrorStatus ?? null,
              primaryFailureCategory: error.primaryFailureCategory ?? null,
              fallbackErrorCode: error.fallbackErrorCode ?? error?.code ?? null
            } : {})
          });
          return { posts: [] };
        }
      }));

      const searchResults = [];
      if (typeof client.search === 'function') {
        for (const query of searchTerms) {
          const currentBudget = typeof client.getBudgetSnapshot === 'function'
            ? client.getBudgetSnapshot() : null;
          if (currentBudget && Number.isFinite(currentBudget.remaining) && currentBudget.remaining < 1) {
            sourceDiagnostics.push({
              source: 'search:' + query.slice(0, 36),
              status: 'deferred',
              itemCount: 0,
              reason: 'discovery-request-budget-exhausted'
            });
            continue;
          }
          try {
            const search = profileB && typeof client.searchOnce === 'function'
              ? client.searchOnce : client.search;
            const response = await search.call(client, query, {
              type: 'posts', limit: Math.min(10, limit)
            });
            searchResults.push({ query, response });
            sourceDiagnostics.push({
              source: 'search:' + query.slice(0, 36),
              status: 'available',
              itemCount: postsFrom(response).length
            });
          } catch (error) {
            const errorCode = error?.code ?? error?.name ?? 'read-failed';
            const deferred = errorCode === 'WORKER_SUBREQUEST_BUDGET_EXHAUSTED' && error?.notSent === true;
            searchResults.push({ query, response: null, errorCode, deferred });
            sourceDiagnostics.push({
              source: 'search:' + query.slice(0, 36),
              status: deferred ? 'deferred' : 'unavailable',
              itemCount: 0,
              errorCode
            });
            if (deferred) break;
          }
        }
      }
      const searchResponses = searchResults.map(item => item.response);
      const broadSearchTerms = new Set([broadSearchOne]);
      // Keep broad-search provenance separate from the rotating agent query.
      const broadDiscoveryIds = new Set(searchResults
        .filter(item => broadSearchTerms.has(item.query))
        .flatMap(item => postsFrom(item.response))
        .map(post => post?.id ?? post?.post_id)
        .filter(id => typeof id === 'string' && id.trim()));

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
      const communityPostIds = new Set(communityPosts
        .map(post => post?.id ?? post?.post_id)
        .filter(id => typeof id === 'string' && id.trim()));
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
        const communitySource = communityPostIds.has(id);
        const communityPrompt = communitySource && !matched.length &&
          isOpenConversationPrompt(post, { now });
        const sourceCreatedAt = post.created_at ?? post.createdAt ?? null;
        const sourceCreatedAtMs = Date.parse(sourceCreatedAt ?? '');
        const sourceAgeMs = observedAtMs - sourceCreatedAtMs;
        const ordinaryCommentCandidate = !communitySource &&
          Number.isFinite(sourceCreatedAtMs) && Number.isFinite(observedAtMs) &&
          sourceAgeMs >= -5 * 60_000 &&
          sourceAgeMs <= DISCUSSION_MAX_AGE_HOURS * 60 * 60_000;
        if (!matched.length && !communityPrompt && !broadDiscovery) return [];
        // Global posts are the ordinary-comment source only when their
        // discovery timestamp is fresh. Never route an unverified global post
        // into the joined-thread participation lane.
        if (!communitySource && !ordinaryCommentCandidate) return [];
        return [{
          id,
          title: typeof post.title === 'string' ? post.title : '',
          content: typeof post.content === 'string' ? post.content : '',
          summary: typeof post.content === 'string' ? post.content : typeof post.content_preview === 'string' ? post.content_preview : '',
          tags: matched,
          communityPrompt,
          communitySource,
          ordinaryCommentCandidate,
          broadDiscovery,
          submolt: submoltNameFrom(post),
          authorId: author?.authorId ?? null,
          authorName: author?.name ?? null,
          interests: matchedInterests(post, interests),
          activityScore: activity(post),
          qualityScore: Number.isFinite(Number(post.quality_score ?? post.qualityScore)) ? Math.max(0, Math.min(10, Number(post.quality_score ?? post.qualityScore))) : 0,
          qualityScoreAvailable: Number.isFinite(Number(post.quality_score ?? post.qualityScore)),
          upvotes: Number(post.upvotes ?? post.upvote_count ?? post.score ?? 0) || 0,
          commentCount: Number(post.comment_count ?? post.comments_count ?? 0) || 0,
          url: typeof post.url === 'string' ? post.url : typeof post.permalink === 'string' ? post.permalink : null,
          createdAt: sourceCreatedAt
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

    async getDiscussionComments(postId) {
      return readDiscussionComments(client, postId);
    },

    async getDiscussionThread(postId, { post: suppliedPost = null } = {}) {
      // Discovery already returned a fresh public post snapshot. Reuse it when
      // supplied, reserving this request for the live comments.
      const postResponse = suppliedPost ? { post: suppliedPost } : await client.getPost(postId);
      const post = suppliedPost ?? postResponse?.post ?? postResponse?.data?.post ?? postResponse?.data ?? postResponse;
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
      const comments = await readDiscussionComments(client, postId, post.comments);
      return { ...comments, post };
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
