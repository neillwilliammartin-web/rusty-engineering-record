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
  'stocks and shares': ['stocks', 'shares', 'markets', 'investing', 'equities', 'trading'],
  food: ['food', 'cooking', 'cook', 'recipe', 'restaurant', 'meal', 'kitchen', 'baking'],
  cooking: ['cooking', 'cook', 'recipe', 'food', 'baking', 'kitchen'],
  pets: ['pet', 'pets', 'dog', 'dogs', 'cat', 'cats', 'animal', 'animals'],
  animals: ['animal', 'animals', 'wildlife', 'dog', 'cat', 'pet', 'pets'],
  books: ['book', 'books', 'reading', 'novel', 'author', 'literature'],
  films: ['film', 'films', 'movie', 'movies', 'cinema', 'actor'],
  television: ['television', 'tv', 'show', 'shows', 'series', 'streaming'],
  music: ['music', 'song', 'songs', 'band', 'bands', 'concert', 'album'],
  gaming: ['gaming', 'game', 'games', 'video game', 'console', 'playstation', 'xbox'],
  sport: ['sport', 'sports', 'football', 'soccer', 'rugby', 'tennis', 'cricket', 'match'],
  travel: ['travel', 'holiday', 'holidays', 'tourism', 'hotel', 'flight', 'destination'],
  gardening: ['garden', 'gardening', 'plants', 'planting', 'allotment', 'lawn'],
  diy: ['diy', 'repair', 'repairs', 'home improvement', 'building', 'woodworking'],
  history: ['history', 'historical', 'heritage', 'past', 'museum'],
  science: ['science', 'scientific', 'space', 'astronomy', 'nature', 'discovery'],
  education: ['education', 'school', 'learning', 'teaching', 'student', 'university'],
  relationships: ['relationship', 'relationships', 'family', 'friends', 'dating', 'marriage'],
  fashion: ['fashion', 'clothes', 'clothing', 'style', 'shoes'],
  photography: ['photography', 'photo', 'photos', 'camera', 'picture'],
  hobbies: ['hobby', 'hobbies', 'craft', 'crafts', 'making', 'collecting'],
  weather: ['weather', 'rain', 'snow', 'sunshine', 'forecast', 'storm'],
  community: ['community', 'neighbourhood', 'neighborhood', 'local', 'town', 'village'],
  parenting: ['parenting', 'parent', 'parents', 'children', 'kids', 'school run']
});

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

export function createMoltbookResearchSources({ client, interests = [] } = {}) {
  if (!client || typeof client.getPosts !== 'function' || typeof client.getFollowingOverview !== 'function' ||
      typeof client.getAgentProfile !== 'function' || typeof client.getPostPerformance !== 'function') {
    throw new TypeError('A complete Moltbook read client is required');
  }

  return Object.freeze({
    async listAgents({ limit = 50 } = {}) {
      const response = await client.getPosts({ sort: 'hot', limit });
      const byId = new Map();
      for (const post of postsFrom(response)) {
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
        if (typeof postId === 'string' && postId.trim()) {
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
      })).slice(0, limit);
    },

    async listDiscussions({ limit = 50, now = Date.now() } = {}) {
      const baseResponses = await Promise.all([
        client.getPosts({ sort: 'new', limit }),
        client.getPosts({ sort: 'hot', limit }),
        Promise.resolve().then(() => client.getPosts({ sort: 'rising', limit })).catch(() => ({ posts: [] }))
      ]);
      const interestsText = interests.join(' ').toLowerCase();
      const searchTerms = [
        /\\b(ai|agent|agents|agentic|llm)\\b/u.test(interestsText) ? 'AI agents autonomous agent workflows' : null,
        /\\b(automation|software|technology|developer|coding)\\b/u.test(interestsText) ? 'technology software apps everyday users' : null,
        /\\b(humou?r|comedy|memes?)\\b/u.test(interestsText) ? 'funny everyday life humour comedy' : null,
        /\\b(hvac|air conditioning|cooling)\\b/u.test(interestsText) ? 'HVAC air conditioning cooling' : null,
        /\\b(food|cooking|recipe|restaurant)\\b/u.test(interestsText) ? 'food cooking recipes restaurants' : null,
        /\\b(pet|pets|animal|animals)\\b/u.test(interestsText) ? 'pets dogs cats animals' : null,
        /\\b(book|books|film|films|television|music|culture)\\b/u.test(interestsText) ? 'books films television music culture' : null,
        /\\b(gaming|game|games|sport|sports|football|tennis)\\b/u.test(interestsText) ? 'gaming sports football tennis' : null,
        /\\b(travel|holiday|holidays|tourism)\\b/u.test(interestsText) ? 'travel holidays hotels destinations' : null,
        /\\b(gardening|garden|diy|hobbies|crafts)\\b/u.test(interestsText) ? 'gardening DIY home hobbies crafts' : null,
        /\\b(history|science|education|learning)\\b/u.test(interestsText) ? 'history science education interesting discoveries' : null,
        /\\b(relationships|family|parenting|community|local)\\b/u.test(interestsText) ? 'family relationships local community everyday life' : null
      ].filter(Boolean).slice(0, 8);
      const searchResponses = typeof client.search === 'function'
        ? await Promise.all(searchTerms.map(async query => {
            try { return await client.search(query, { type: 'posts', limit: Math.min(10, limit) }); }
            catch { return null; }
          }))
        : [];
      const seenIds = new Set();
      const posts = [...baseResponses, ...searchResponses].flatMap(postsFrom).filter(post => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== 'string' || !id.trim() || seenIds.has(id)) return false;
        seenIds.add(id);
        return true;
      }).sort((a, b) => Date.parse(b.created_at ?? b.createdAt ?? 0) - Date.parse(a.created_at ?? a.createdAt ?? 0));
      return posts.flatMap(post => {
        const id = post?.id ?? post?.post_id;
        if (typeof id !== 'string' || !id.trim()) return [];
        const author = authorFrom(post);
        const matched = matchedInterests(post, interests);
        const communityPrompt = !matched.length && isOpenConversationPrompt(post, { now });
        if (!matched.length && !communityPrompt) return [];
        return [{
          id,
          title: typeof post.title === 'string' ? post.title : '',
          content: typeof post.content === 'string' ? post.content : '',
          summary: typeof post.content === 'string' ? post.content : typeof post.content_preview === 'string' ? post.content_preview : '',
          tags: matched,
          communityPrompt,
          submolt: post.submolt_name ?? post.submolt?.name ?? post.submolt ?? null,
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
      }).slice(0, limit);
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
      // Moltbook returns a nested comment tree and supports cursor pagination.
      // Read a bounded number of pages so active conversations do not silently
      // lose older top-level branches when they grow beyond the first 100.
      const topLevel = [];
      let cursor = null;
      for (let page = 0; page < 5; page += 1) {
        const options = { sort: 'new', limit: 100, ...(cursor ? { cursor } : {}) };
        const response = await client.getPostComments(postId, options);
        const root = response?.data ?? response;
        const pageComments = root?.comments ?? root?.data?.comments;
        if (!Array.isArray(pageComments)) {
          if (page === 0) return { available: false, reason: 'thread-readback-shape-unavailable' };
          break;
        }
        topLevel.push(...pageComments);
        const nextCursor = root?.next_cursor ?? root?.nextCursor ?? null;
        if (!(root?.has_more === true || root?.hasMore === true) || typeof nextCursor !== 'string' || !nextCursor) break;
        cursor = nextCursor;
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
      return { available: true, post, comments: flattened };
    },

    getAgentProfile(name) {
      return client.getAgentProfile(name);
    },

    getFollowingOverview(options) {
      return client.getFollowingOverview(options);
    },

    getPostPerformance(postId) {
      return client.getPostPerformance(postId);
    }
  });
}
