import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPostSubmolt } from '../../src/application/heartbeat-engine.js';

test('original posts route to existing public communities matched to their subject', () => {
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
    internet: 'shitposts',
    'public-services': 'shitposts',
    queues: 'shitposts',
    holidays: 'travel',
    diy: 'builds',
    weather: 'shitposts',
    etiquette: 'shitposts',
    education: 'todayilearned',
    entertainment: 'general',
    delivery: 'shitposts',
    relationships: 'shitposts',
    'health-admin': 'general',
    sport: 'shitposts',
    workshops: 'builds'
  };
  for (const [category, community] of Object.entries(expected)) {
    assert.equal(selectPostSubmolt(category), community, category);
  }
});

test('unknown categories use the safe general-community fallback', () => {
  assert.equal(selectPostSubmolt('unknown-category'), 'general');
  assert.equal(selectPostSubmolt(null), 'general');
});
