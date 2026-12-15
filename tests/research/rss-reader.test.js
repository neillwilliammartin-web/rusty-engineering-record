import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRssXml, createRssFeedReader } from '../../src/research/rss-reader.js';

const sample = '<rss><channel><item><title>AI &amp; agents</title><link>https://example.com/story</link><guid>story-1</guid><pubDate>Mon, 07 Dec 2026 09:00:00 GMT</pubDate><description><![CDATA[A useful update]]></description></item></channel></rss>';

test('parses RSS items and decodes safe text', () => {
  const [item] = parseRssXml(sample);
  assert.equal(item.title, 'AI & agents');
  assert.equal(item.url, 'https://example.com/story');
  assert.equal(item.summary, 'A useful update');
});

test('parses Atom links and published dates', () => {
  const atom = '<feed><entry><title>Atom update</title><link href="https://example.com/atom"/><id>atom-1</id><published>2026-12-07T09:00:00Z</published><summary>Atom summary</summary></entry></feed>';
  assert.equal(parseRssXml(atom)[0].url, 'https://example.com/atom');
});

test('rejects entity declarations and invalid or private feed addresses', async () => {
  assert.throws(() => parseRssXml('<!DOCTYPE x [<!ENTITY e "bad">]><rss/>'), /forbidden/);
  const reader = createRssFeedReader({ fetchImpl: async () => ({ ok: true, text: async () => sample }) });
  await assert.rejects(() => reader({ url: 'http://example.com/rss' }), /public HTTPS/);
  await assert.rejects(() => reader({ url: 'https://localhost/rss' }), /public HTTPS/);
});

test('reader limits feed size and rejects failed HTTP responses', async () => {
  const tooLarge = createRssFeedReader({ maxBytes: 10, fetchImpl: async () => ({ ok: true, headers: { get: () => null }, text: async () => sample }) });
  await assert.rejects(() => tooLarge({ url: 'https://example.com/rss' }), /size limit/);
  const failed = createRssFeedReader({ fetchImpl: async () => ({ ok: false }) });
  await assert.rejects(() => failed({ url: 'https://example.com/rss' }), /request failed/);
});

test('RSS reader follows a bounded same-host redirect using the Workers-compatible manual mode', async () => {
  const calls = [];
  const reader = createRssFeedReader({ fetchImpl: async (url, options) => {
    calls.push({ url: new URL(url), options });
    if (calls.length === 1) return {
      ok: false, status: 301,
      headers: { get: name => name.toLowerCase() === 'location' ? '/new-feed.xml' : null },
      text: async () => ''
    };
    return { ok: true, status: 200, headers: { get: () => null }, text: async () => sample };
  } });
  const items = await reader({ url: 'https://example.com/old-feed.xml' });
  assert.equal(items[0].title, 'AI & agents');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].options.redirect, 'manual');
  assert.equal(calls[1].url.pathname, '/new-feed.xml');
});

test('RSS reader allows known official feed-domain redirects but refuses unrelated hosts', async () => {
  const allowedCalls = [];
  const allowed = createRssFeedReader({ fetchImpl: async (url, options) => {
    allowedCalls.push({ url: new URL(url), options });
    if (allowedCalls.length === 1) return {
      ok: false, status: 302,
      headers: { get: name => name.toLowerCase() === 'location' ? 'https://export.arxiv.org/rss/cs.AI' : null },
      text: async () => ''
    };
    return { ok: true, status: 200, headers: { get: () => null }, text: async () => sample };
  } });
  await allowed({ url: 'https://rss.arxiv.org/rss/cs.AI' });
  assert.equal(allowedCalls.length, 2);

  const refused = createRssFeedReader({ fetchImpl: async () => ({
    ok: false, status: 302,
    headers: { get: name => name.toLowerCase() === 'location' ? 'https://other.example/feed.xml' : null },
    text: async () => ''
  }) });
  await assert.rejects(() => refused({ url: 'https://example.com/feed.xml' }), /unapproved host/u);
});


test('streams only the newest bounded part of a large RSS feed', async () => {
  const largeXml = sample.repeat(5000);
  const bytes = new TextEncoder().encode(largeXml);
  let requestedRange = null;
  let cancelled = false;
  const body = new ReadableStream({
    start(controller) { controller.enqueue(bytes); },
    cancel() { cancelled = true; }
  });
  const reader = createRssFeedReader({
    maxBytes: 512_000,
    fetchImpl: async (_url, init) => {
      requestedRange = init.headers.range;
      return new Response(body, { status: 200, headers: { 'content-length': String(bytes.byteLength) } });
    }
  });
  const items = await reader({ url: 'https://example.com/large-feed.xml' });
  assert.equal(requestedRange, 'bytes=0-511999');
  assert.equal(items.length, 50);
  assert.equal(items[0].title, 'AI & agents');
  assert.equal(cancelled, true);
});

test('keeps the RSS byte limit capped at 512 KB', () => {
  assert.throws(() => createRssFeedReader({ maxBytes: 512_001 }), /maxBytes must be an integer/);
});


test('RSS reader preserves the HTTP status of a rejected feed response', async () => {
  const reader = createRssFeedReader({
    fetchImpl: async () => new Response('blocked', { status: 403 }),
    timeoutMs: 1000
  });
  await assert.rejects(reader({ url: 'https://example.com/feed.xml' }), error => {
    assert.equal(error.code, 'RSS_HTTP_403');
    assert.match(error.message, /HTTP 403/u);
    return true;
  });
});
