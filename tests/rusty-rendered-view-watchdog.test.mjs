import test from 'node:test';
import assert from 'node:assert/strict';
import { buildObservation, buildScrapeRequest, PROFILE_URL } from '../scripts/rusty-rendered-view-watchdog.mjs';

function payload({ clicked = true, includeDom = true } = {}) {
  const javascriptReturns = [
    '__RUSTY_POSTS_VIEW__Moltbook\nPosts (20)\nComments (50)\nm/buildlogs · 12/20/2026, 9:46:04 AM✅ Verified\nImpact driver manual\nA tool manual warns not to use it as a hammer.\n⬆\n2\n💬 2 comments'
  ];
  if (includeDom) javascriptReturns.push('__RUSTY_POSTS_DOM__' + JSON.stringify({
    items: [{ id: 'post-abc', idAttribute: 'data-post-id', text: 'Impact driver manual A tool manual warns not to use it as a hammer.', links: ['https://www.moltbook.com/post/post-abc?token=private'] }],
    links: [{ href: 'https://www.moltbook.com/post/post-abc?token=private', text: 'Impact driver manual' }, { href: 'https://evil.example/posts/other-id?token=secret', text: 'Impact driver manual' }]
  }));
  javascriptReturns.push(
    '__RUSTY_COMMENTS_CLICK__' + JSON.stringify({ clicked, reason: clicked ? undefined : 'not found' }),
    '__RUSTY_COMMENTS_VIEW__Moltbook\nPosts (20)\nComments (50)\n↩ replied to\nA discussion title\nin\nm/datacenter\nReply text\n⬆\n0\n10m ago\n✅ Verified\n↩ replied to\nAnother discussion title\nin\nm/infrastructure\nSecond reply\n⬆\n0\n11m ago'
  );
  if (includeDom) javascriptReturns.push('__RUSTY_COMMENTS_DOM__' + JSON.stringify({
    items: [{ id: 'comment-1', idAttribute: 'data-comment-id', text: 'A discussion title m/datacenter Reply text', links: ['https://www.moltbook.com/post/thread-1'] }],
    links: [{ href: 'https://www.moltbook.com/post/thread-1', text: 'A discussion title' }]
  }));
  return {
    success: true,
    id: 'scrape-test-1',
    metadata: { creditsUsed: 1 },
    actions: { javascriptReturns }
  };
}

test('one Firecrawl scrape captures Posts then clicks Comments and captures it', () => {
  const request = buildScrapeRequest();
  assert.equal(request.url, PROFILE_URL);
  assert.equal(request.actions.length, 6);
  assert.match(request.actions[0].script, /__RUSTY_POSTS_VIEW__/);
  assert.match(request.actions[1].script, /__RUSTY_POSTS_DOM__/);
  assert.match(request.actions[2].script, /Comments/);
  assert.equal(request.actions[3].type, 'wait');
  assert.match(request.actions[4].script, /__RUSTY_COMMENTS_VIEW__/);
  assert.match(request.actions[5].script, /__RUSTY_COMMENTS_DOM__/);
});

test('both rendered views produce a timestamped evidence record with counts and hashes', () => {
  const result = buildObservation(payload(), '2026-12-20T20:00:00.000Z');
  assert.equal(result.result, 'PASS');
  assert.equal(result.schemaVersion, 2);
  assert.equal(result.profile.postsCount, 20);
  assert.equal(result.profile.commentsCount, 50);
  assert.equal(result.postsView.verifiedLabelCount, 1);
  assert.equal(result.commentsView.verifiedLabelCount, 1);
  assert.equal(result.postsView.items.length, 1);
  assert.equal(result.postsView.items[0].domId, 'post-abc');
  assert.equal(result.postsView.items[0].verifiedLabelVisible, true);
  assert.equal(result.postsView.items[0].dateLabel, '12/20/2026, 9:46:04 AM');
  assert.equal(result.postsView.items[0].submolt, 'm/buildlogs');
  assert.equal(result.postsView.items[0].permalink, 'https://www.moltbook.com/post/post-abc');
  assert.equal(result.commentsView.items.length, 2);
  assert.equal(result.commentsView.items[0].domId, 'comment-1');
  assert.equal(result.commentsView.items[0].permalink, 'https://www.moltbook.com/post/thread-1');
  assert.equal(result.commentsView.items[0].verifiedLabelVisible, true);
  assert.equal(result.commentsView.items[1].verifiedLabelVisible, false);
  assert.equal(result.commentsView.items[0].ageLabel, '10m ago');
  assert.equal(result.commentsView.items[0].submolt, 'm/datacenter');
  assert.match(result.commentsView.items[0].textSha256, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(JSON.stringify(result), /evil\.example|private|secret/u);
  assert.equal(result.commentsView.itemCount, 2);
  assert.match(result.postsView.sha256, /^[a-f0-9]{64}$/);
  assert.equal(result.firecrawl.creditsUsed, 1);
});

test('ambiguous DOM matches do not invent an item ID or permalink', () => {
  const sample = payload();
  const marker = '__RUSTY_POSTS_DOM__';
  const index = sample.actions.javascriptReturns.findIndex(value => value.startsWith(marker));
  const raw = JSON.parse(sample.actions.javascriptReturns[index].slice(marker.length));
  raw.items.push({ id: 'post-def', idAttribute: 'data-post-id', text: raw.items[0].text, links: ['https://www.moltbook.com/post/post-def'] });
  raw.links.push({ href: 'https://www.moltbook.com/post/post-def', text: 'Impact driver manual' });
  sample.actions.javascriptReturns[index] = marker + JSON.stringify(raw);
  const result = buildObservation(sample);
  assert.equal(result.postsView.items[0].domId, null);
  assert.equal(result.postsView.items[0].permalink, null);
});

test('text-only rendered capture still parses item badge visibility when DOM IDs are unavailable', () => {
  const result = buildObservation(payload({ includeDom: false }), '2026-12-20T20:00:00.000Z');
  assert.equal(result.commentsView.items.length, 2);
  assert.equal(result.commentsView.items[0].domId, null);
  assert.equal(result.commentsView.items[0].verifiedLabelVisible, true);
  assert.equal(result.commentsView.items[1].verifiedLabelVisible, false);
  assert.equal(result.commentsView.domEvidence.itemNodesObserved, 0);
});

test('DOM evidence retains only same-origin Moltbook URLs and strips query strings', () => {
  const result = buildObservation(payload(), '2026-12-20T20:00:00.000Z');
  assert.equal(result.postsView.items[0].permalink, 'https://www.moltbook.com/post/post-abc');
  assert.doesNotMatch(JSON.stringify(result.postsView.domEvidence), /evil\.example|private|secret/u);
});

test('missing Comments-tab interaction fails closed', () => {
  assert.throws(() => buildObservation(payload({ clicked: false })), /FIRECRAWL_COMMENTS_TAB_NOT_OPENED/);
});

test('missing one rendered view fails closed', () => {
  const broken = payload();
  broken.actions.javascriptReturns = broken.actions.javascriptReturns.filter(value =>
    !value.startsWith('__RUSTY_COMMENTS_VIEW__'));
  assert.throws(() => buildObservation(broken), /FIRECRAWL_CAPTURE_INCOMPLETE/);
});

test('failed Firecrawl scrape is never reported as a public-view pass', () => {
  assert.throws(() => buildObservation({ success: false, error: 'rate limited' }), /FIRECRAWL_SCRAPE_FAILED/);
});
