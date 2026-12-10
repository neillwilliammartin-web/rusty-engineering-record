import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../../staging/rusty-balls-v1-staging-readonly.js';

const request = (path, method = 'GET') => new Request('https://staging.invalid' + path, { method });
const jsonResponse = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });

async function withFetch(mock, run) {
  const original = globalThis.fetch;
  globalThis.fetch = mock;
  try { await run(); } finally { globalThis.fetch = original; }
}

test('health route declares all live capabilities disabled and makes no network call', async () => {
  await withFetch(() => { throw new Error('network must not be used'); }, async () => {
    const response = await worker.fetch(request('/health'), {});
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.cron_enabled, false);
    assert.equal(body.public_actions_enabled, false);
    assert.equal(body.ai_inference_enabled, false);
    assert.equal(body.database_bound, false);
  });
});

test('all non-GET requests are rejected before any network call', async () => {
  await withFetch(() => { throw new Error('network must not be used'); }, async () => {
    const response = await worker.fetch(request('/moltbook/profile', 'POST'), { MOLTBOOK_API_KEY: 'secret' });
    assert.equal(response.status, 405);
  });
});

test('unknown routes are rejected', async () => {
  const response = await worker.fetch(request('/anything'), {});
  assert.equal(response.status, 404);
});

test('profile route fails closed when the Moltbook secret is absent', async () => {
  await withFetch(() => { throw new Error('network must not be used'); }, async () => {
    const response = await worker.fetch(request('/moltbook/profile'), {});
    assert.equal(response.status, 503);
    assert.match((await response.json()).error, /MOLTBOOK_API_KEY/u);
  });
});

test('profile route makes one authenticated GET and returns a redacted profile summary', async () => {
  const calls = [];
  await withFetch(async (url, options) => {
    calls.push({ url: new URL(url), options });
    return jsonResponse({ success: true, data: { agent: { id: 'agent-1', name: 'Rusty', karma: 12, secret_field: 'do-not-return' } } });
  }, async () => {
    const response = await worker.fetch(request('/moltbook/profile'), { MOLTBOOK_API_KEY: 'never-echo-this' });
    const text = await response.text();
    const body = JSON.parse(text);
    assert.equal(response.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url.origin, 'https://www.moltbook.com');
    assert.equal(calls[0].url.pathname, '/api/v1/agents/me');
    assert.equal(calls[0].options.method, 'GET');
    assert.equal(calls[0].options.headers.authorization, 'Bearer never-echo-this');
    assert.equal(calls[0].options.redirect, 'manual');
    assert.equal(body.agent.name, 'Rusty');
    assert.ok(!text.includes('never-echo-this'));
    assert.ok(!text.includes('do-not-return'));
  });
});

test('redirects are rejected and never followed with the account key', async () => {
  let calls = 0;
  await withFetch(async () => {
    calls += 1;
    return new Response(null, { status: 302, headers: { location: 'https://attacker.invalid/collect' } });
  }, async () => {
    const response = await worker.fetch(request('/moltbook/profile'), { MOLTBOOK_API_KEY: 'secret' });
    assert.equal(response.status, 502);
    assert.equal(calls, 1);
  });
});

test('home route returns bounded author details without returning raw upstream data', async () => {
  await withFetch(async () => jsonResponse({ data: { posts_from_accounts_you_follow: {
    total_following: 7,
    posts: [{ id: 'post-1', author: { id: 'author-1', name: 'Neighbour', private_value: 'omit' } }]
  } } }), async () => {
    const response = await worker.fetch(request('/moltbook/home'), { MOLTBOOK_API_KEY: 'secret' });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.posts_from_accounts_you_follow.total_following, 7);
    assert.equal(body.posts_from_accounts_you_follow.authors[0].author.name, 'Neighbour');
    assert.ok(!JSON.stringify(body).includes('omit'));
  });
});


test('home route recognises alternate author fields and returns safe shape diagnostics', async () => {
  await withFetch(async () => jsonResponse({ data: { posts_from_accounts_you_follow: {
    total_following: 2,
    posts: [
      { id: 'post-user', user: { id: 'u-1', username: 'UserOne', secret: 'never-expose-value' }, content: 'omit this content' },
      { id: 'post-name', author_name: 'PlainName', title: 'omit this title' }
    ]
  } } }), async () => {
    const response = await worker.fetch(request('/moltbook/home'), { MOLTBOOK_API_KEY: 'secret' });
    const body = await response.json();
    const authors = body.posts_from_accounts_you_follow.authors;
    assert.equal(authors[0].author.name, 'UserOne');
    assert.deepEqual(authors[0].author_candidate_fields, ['user']);
    assert.ok(authors[0].post_fields.includes('content'));
    assert.equal(authors[1].author.name, 'PlainName');
    const output = JSON.stringify(body);
    assert.ok(!output.includes('omit this content'));
    assert.ok(!output.includes('omit this title'));
    assert.ok(!output.includes('never-expose-value'));
  });
});
