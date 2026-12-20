import test from 'node:test';
import assert from 'node:assert/strict';
import { buildObservation, buildScrapeRequest, PROFILE_URL } from '../scripts/rusty-rendered-view-watchdog.mjs';

function payload({ clicked = true } = {}) {
  return {
    success: true,
    id: 'scrape-test-1',
    metadata: { creditsUsed: 1 },
    actions: {
      javascriptReturns: [
        '__RUSTY_POSTS_VIEW__Moltbook\\nPosts (20)\\nComments (50)\\nm/buildlogs\\n20/12/2026 14:46:04\\nVerified\\nImpact driver manual',
        '__RUSTY_COMMENTS_CLICK__' + JSON.stringify({ clicked, reason: clicked ? undefined : 'not found' }),
        '__RUSTY_COMMENTS_VIEW__Moltbook\\nPosts (20)\\nComments (50)\\nreplied to\\nA discussion title\\nVerified\\nReply text'
      ]
    }
  };
}

test('one Firecrawl scrape captures Posts then clicks Comments and captures it', () => {
  const request = buildScrapeRequest();
  assert.equal(request.url, PROFILE_URL);
  assert.equal(request.actions.length, 4);
  assert.match(request.actions[0].script, /__RUSTY_POSTS_VIEW__/);
  assert.match(request.actions[1].script, /Comments/);
  assert.equal(request.actions[2].type, 'wait');
  assert.match(request.actions[3].script, /__RUSTY_COMMENTS_VIEW__/);
});

test('both rendered views produce a timestamped evidence record with counts and hashes', () => {
  const result = buildObservation(payload(), '2026-12-20T20:00:00.000Z');
  assert.equal(result.result, 'PASS');
  assert.equal(result.profile.postsCount, 20);
  assert.equal(result.profile.commentsCount, 50);
  assert.equal(result.postsView.verifiedLabelCount, 1);
  assert.equal(result.commentsView.verifiedLabelCount, 1);
  assert.match(result.postsView.sha256, /^[a-f0-9]{64}$/);
  assert.equal(result.firecrawl.creditsUsed, 1);
});

test('missing Comments-tab interaction fails closed', () => {
  assert.throws(() => buildObservation(payload({ clicked: false })), /FIRECRAWL_COMMENTS_TAB_NOT_OPENED/);
});

test('missing one rendered view fails closed', () => {
  const broken = payload();
  broken.actions.javascriptReturns.pop();
  assert.throws(() => buildObservation(broken), /FIRECRAWL_CAPTURE_INCOMPLETE/);
});

test('failed Firecrawl scrape is never reported as a public-view pass', () => {
  assert.throws(() => buildObservation({ success: false, error: 'rate limited' }), /FIRECRAWL_SCRAPE_FAILED/);
});
