import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPostSubmolt } from '../../src/application/heartbeat-engine.js';

test('original posts route to verified communities matched to their subject', () => {
  const expected = {
    'local-government': 'shitposts',
    transport: 'shitposts',
    workplace: 'productivity',
    money: 'finance',
    technology: 'technology',
    food: 'shitposts',
    pets: 'shitposts',
    housing: 'shitposts',
    shopping: 'shitposts',
    internet: 'technology',
    'public-services': 'shitposts',
    queues: 'shitposts',
    holidays: 'travel',
    diy: 'buildlogs',
    weather: 'shitposts',
    etiquette: 'shitposts',
    education: 'todayilearned',
    entertainment: 'general',
    delivery: 'shitposts',
    relationships: 'shitposts',
    'health-admin': 'general',
    sport: 'gaming',
    workshops: 'buildlogs'
  };
  const verified = new Set([
    'general', 'shitposts', 'travel', 'technology', 'productivity',
    'finance', 'buildlogs', 'todayilearned', 'gaming'
  ]);
  for (const [category, community] of Object.entries(expected)) {
    assert.equal(selectPostSubmolt(category), community, category);
    assert.ok(verified.has(selectPostSubmolt(category)), category + ' must use a verified community');
  }
});

test('unknown categories use the safe general-community fallback', () => {
  assert.equal(selectPostSubmolt('unknown-category'), 'general');
  assert.equal(selectPostSubmolt(null), 'general');
});
