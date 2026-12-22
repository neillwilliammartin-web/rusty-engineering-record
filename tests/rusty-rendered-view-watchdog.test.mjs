import test from 'node:test';
import assert from 'node:assert/strict';
import { buildObservation, buildScrapeRequest, PROFILE_URL } from '../scripts/rusty-rendered-view-watchdog.mjs';

function itemEvidence({ kind = 'post', id = 'post_12345678', verified = true } = {}) {
  return JSON.stringify({
    linkCount: 8,
    contentLinkCount: 1,
    items: [{
      kind,
      stableId: id,
      href: 'https://www.moltbook.com/' + (kind === 'comment' ? 'comments/' : 'posts/') + id,
      title: 'Impact driver manual',
      verifiedLabelPresent: verified,
      containerBoundary: true,
      containerTag: 'article',
      containerDepth: 3,
      cardText: 'Impact driver manual Verified'
    }]
  });
}

function payload({ clicked = true, includeItemEvidence = true } = {}) {
  const javascriptReturns = [
    '__RUSTY_POSTS_VIEW__Moltbook\nPosts (20)\nComments (50)\nm/buildlogs\n20/12/2026 14:46:04\nVerified\nImpact driver manual',
    '__RUSTY_COMMENTS_CLICK__' + JSON.stringify({ clicked, reason: clicked ? undefined : 'not found' }),
    '__RUSTY_COMMENTS_VIEW__Moltbook\nPosts (20)\nComments (50)\nreplied to\nA discussion title\nVerified\nReply text'
  ];
  if (includeItemEvidence) {
    javascriptReturns.splice(1, 0, '__RUSTY_POST_ITEMS__' + itemEvidence());
    javascriptReturns.push('__RUSTY_COMMENT_ITEMS__' + itemEvidence({ kind: 'comment', id: 'comment_12345678', verified: false }));
  }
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
  assert.match(request.actions[1].script, /__RUSTY_POST_ITEMS__/);
  assert.match(request.actions[2].script, /Comments/);
  assert.equal(request.actions[3].type, 'wait');
  assert.match(request.actions[4].script, /__RUSTY_COMMENTS_VIEW__/);
  assert.match(request.actions[5].script, /__RUSTY_COMMENT_ITEMS__/);
});

test('both rendered views produce a timestamped evidence record with counts and hashes', () => {
  const result = buildObservation(payload(), '2026-12-20T20:00:00.000Z');
  assert.equal(result.result, 'PASS');
  assert.equal(result.profile.postsCount, 20);
  assert.equal(result.profile.commentsCount, 50);
  assert.equal(result.postsView.verifiedLabelCount, 1);
  assert.equal(result.commentsView.verifiedLabelCount, 1);
  assert.equal(result.itemEvidence.status, 'CAPTURED');
  assert.equal(result.itemEvidence.posts.items[0].stableId, 'post_12345678');
  assert.equal(result.itemEvidence.posts.items[0].verifiedLabelPresent, true);
  assert.equal(result.itemEvidence.comments.items[0].stableId, 'comment_12345678');
  assert.equal(result.itemEvidence.comments.items[0].verifiedLabelPresent, false);
  assert.equal(result.itemEvidence.posts.items[0].containerBoundary, true);
  assert.equal(result.itemEvidence.posts.items[0].containerTag, 'article');
  assert.match(result.postsView.sha256, /^[a-f0-9]{64}$/);
  assert.equal(result.firecrawl.creditsUsed, 1);
});

test('missing item-level DOM evidence is reported as unavailable without inflating badge counts', () => {
  const result = buildObservation(payload({ includeItemEvidence: false }), '2026-12-20T20:00:00.000Z');
  assert.equal(result.result, 'PASS');
  assert.equal(result.itemEvidence.status, 'NOT AVAILABLE');
  assert.equal(result.itemEvidence.posts, null);
  assert.equal(result.itemEvidence.comments, null);
});

test('badge association is withheld when a stable item has no structural card boundary', () => {
  const broken = payload();
  const raw = JSON.parse(broken.actions.javascriptReturns[1].slice('__RUSTY_POST_ITEMS__'.length));
  raw.items[0].containerBoundary = false;
  broken.actions.javascriptReturns[1] = '__RUSTY_POST_ITEMS__' + JSON.stringify(raw);
  const result = buildObservation(broken);
  assert.equal(result.itemEvidence.posts.items[0].stableId, 'post_12345678');
  assert.equal(result.itemEvidence.posts.items[0].verifiedLabelPresent, null);
});

test('captured item URLs reject non-Moltbook hosts and never retain query strings', () => {
  const sample = payload();
  const raw = JSON.parse(sample.actions.javascriptReturns[1].slice('__RUSTY_POST_ITEMS__'.length));
  raw.items[0].href = 'https://evil.example/posts/post_12345678?token=secret';
  sample.actions.javascriptReturns[1] = '__RUSTY_POST_ITEMS__' + JSON.stringify(raw);
  const result = buildObservation(sample);
  assert.equal(result.itemEvidence.posts.items[0].href, null);
  assert.doesNotMatch(JSON.stringify(result.itemEvidence), /evil\\.example|secret/u);
});

test('malformed item evidence fails closed instead of claiming per-item verification', () => {
  const broken = payload();
  broken.actions.javascriptReturns[1] = '__RUSTY_POST_ITEMS__not-json';
  assert.throws(() => buildObservation(broken), /FIRECRAWL_ITEM_EVIDENCE_INVALID/);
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
