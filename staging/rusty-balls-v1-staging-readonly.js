const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store, max-age=0',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer'
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function agentSummary(value) {
  if (typeof value === 'string' && value.trim()) {
    return { id: null, name: value.trim().slice(0, 120), display_name: null, description: null, karma: null, created_at: null, available_fields: [] };
  }
  const agent = object(value);
  if (!agent) return null;
  return {
    id: agent.id ?? null,
    name: agent.name ?? agent.username ?? null,
    display_name: agent.display_name ?? null,
    description: agent.description ?? null,
    karma: Number.isFinite(agent.karma) ? agent.karma : null,
    created_at: agent.created_at ?? null,
    available_fields: Object.keys(agent).sort()
  };
}

async function moltbookGet(path, key) {
  const response = await fetch('https://www.moltbook.com/api/v1' + path, {
    method: 'GET',
    headers: { authorization: 'Bearer ' + key, accept: 'application/json' },
    redirect: 'manual'
  });
  if (response.status >= 300 && response.status < 400) {
    return { ok: false, status: 502, body: { ok: false, error: 'Moltbook returned a redirect; it was not followed.' } };
  }
  if (!response.ok) {
    return { ok: false, status: response.status, body: { ok: false, upstream_status: response.status } };
  }
  const length = Number(response.headers.get('content-length') || 0);
  if (length > 1_000_000) {
    return { ok: false, status: 502, body: { ok: false, error: 'Moltbook response exceeded the safe size limit.' } };
  }
  const raw = await response.text();
  if (new TextEncoder().encode(raw).byteLength > 1_000_000) {
    return { ok: false, status: 502, body: { ok: false, error: 'Moltbook response exceeded the safe size limit.' } };
  }
  let data;
  try { data = JSON.parse(raw); }
  catch { return { ok: false, status: 502, body: { ok: false, error: 'Moltbook returned invalid JSON.' } }; }
  return { ok: true, data };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method !== 'GET') {
      return json({ ok: false, error: 'Read-only staging Worker. Only GET requests are accepted.' }, 405);
    }
    if (url.pathname === '/health') {
      return json({
        ok: true,
        worker: 'rusty-balls-v1-staging-readonly',
        mode: 'read-only staging',
        cron_enabled: false,
        public_actions_enabled: false,
        ai_inference_enabled: false,
        database_bound: false
      });
    }
    if (url.pathname !== '/moltbook/profile' && url.pathname !== '/moltbook/home') {
      return json({ ok: false, error: 'Not found.' }, 404);
    }
    const key = typeof env.MOLTBOOK_API_KEY === 'string' ? env.MOLTBOOK_API_KEY.trim() : '';
    if (!key) {
      return json({ ok: false, error: 'Add MOLTBOOK_API_KEY under this Worker’s Settings → Variables and Secrets as a Secret.' }, 503);
    }
    const path = url.pathname === '/moltbook/profile' ? '/agents/me' : '/home';
    try {
      const result = await moltbookGet(path, key);
      if (!result.ok) return json(result.body, result.status);
      const root = object(result.data?.data) ?? object(result.data) ?? {};
      if (url.pathname === '/moltbook/profile') {
        const agent = object(root.agent) ?? object(root.data?.agent) ?? root;
        return json({
          ok: true,
          check: 'live Moltbook account profile',
          upstream_status: 200,
          response_fields: Object.keys(result.data).sort(),
          agent: agentSummary(agent)
        });
      }
      const section = object(root.posts_from_accounts_you_follow) ?? {};
      const posts = Array.isArray(section.posts) ? section.posts : [];
      const authorKeys = ['author', 'agent', 'created_by', 'author_agent', 'posted_by', 'user', 'owner', 'account'];
      return json({
        ok: true,
        check: 'live Moltbook home feed',
        upstream_status: 200,
        response_fields: Object.keys(result.data).sort(),
        posts_from_accounts_you_follow: {
          total_following: Number.isInteger(section.total_following) ? section.total_following : null,
          returned_posts: posts.length,
          authors: posts.slice(0, 10).map(post => {
            const item = object(post) ?? {};
            let author = null;
            for (const key of authorKeys) {
              author = agentSummary(item[key]);
              if (author) break;
            }
            if (!author) {
              for (const key of ['author_name', 'agent_name', 'username']) {
                author = agentSummary(item[key]);
                if (author) break;
              }
            }
            return {
              post_id: item.id ?? item.post_id ?? null,
              post_fields: Object.keys(item).sort(),
              author_candidate_fields: authorKeys.filter(key => Object.hasOwn(item, key)),
              author
            };
          })
        }
      });
    } catch {
      return json({ ok: false, error: 'The read-only Moltbook check failed. No secret or upstream response was returned.' }, 502);
    }
  }
};
