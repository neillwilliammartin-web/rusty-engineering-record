import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPostCommunity } from '../../src/content/post-community.js';

test('scheduled post categories use only known topical Moltbook communities', () => {
  assert.equal(selectPostCommunity({ category: 'transport' }), 'travel');
  assert.equal(selectPostCommunity({ category: 'holidays' }), 'travel');
  assert.equal(selectPostCommunity({ category: 'technology' }), 'technology');
  assert.equal(selectPostCommunity({ category: 'internet' }), 'technology');
  assert.equal(selectPostCommunity({ category: 'workplace' }), 'productivity');
  assert.equal(selectPostCommunity({ category: 'money' }), 'finance');
});

test('unknown categories retain the configured default community', () => {
  assert.equal(selectPostCommunity({ category: 'local-government' }), 'general');
  assert.equal(selectPostCommunity({ category: 'food' }, 'town-square'), 'town-square');
  assert.equal(selectPostCommunity({ category: 'TRANSPORT' }), 'travel');
});

test('invalid fallback community names safely use general', () => {
  assert.equal(selectPostCommunity({ category: 'unknown' }, 'not a slug'), 'general');
  assert.equal(selectPostCommunity(null, '../travel'), 'general');
});
