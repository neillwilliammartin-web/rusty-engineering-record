import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RESEARCH_FEEDS, createDefaultResearchSettings } from '../../src/research/default-feeds.js';

test('default research feeds use unique public HTTPS URLs and supported research lanes', () => {
  assert.equal(DEFAULT_RESEARCH_FEEDS.length, 11);
  assert.equal(new Set(DEFAULT_RESEARCH_FEEDS.map(feed => feed.id)).size, 11);
  assert.equal(new Set(DEFAULT_RESEARCH_FEEDS.map(feed => feed.url)).size, 11);
  assert.ok(DEFAULT_RESEARCH_FEEDS.some(feed => feed.id === 'openai-news' && feed.lane === 'owner_factory'));
  assert.ok(DEFAULT_RESEARCH_FEEDS.some(feed => feed.id === 'cloudflare-changelog' && feed.lane === 'owner_factory'));
  assert.ok(DEFAULT_RESEARCH_FEEDS.some(feed => feed.id === 'technology-review-ai'));
  assert.ok(DEFAULT_RESEARCH_FEEDS.some(feed => feed.id === 'the-verge-ai'));
  assert.ok(DEFAULT_RESEARCH_FEEDS.every(feed => !feed.id.startsWith('reddit-')));
  for (const feed of DEFAULT_RESEARCH_FEEDS) {
    const url = new URL(feed.url);
    assert.equal(url.protocol, 'https:');
    assert.ok(url.hostname);
    assert.ok(['rusty_self', 'owner_factory', 'owner_stocks_shares'].includes(feed.lane));
    assert.ok(feed.purpose.length > 20);
  }
});

test('default settings include curated feeds but allow an explicit feed override', () => {
  assert.equal(createDefaultResearchSettings().feeds, DEFAULT_RESEARCH_FEEDS);
  const custom = [{ id: 'custom', url: 'https://example.org/feed.xml', lane: 'owner_other' }];
  assert.equal(createDefaultResearchSettings({ feeds: custom }).feeds, custom);
  assert.equal(createDefaultResearchSettings({ interests: ['agents'] }).interests[0], 'agents');
});
