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
    food: 'food',
    pets: 'pets',
    housing: 'general',
    shopping: 'shopping',
    internet: 'technology',
    'public-services': 'shitposts',
    queues: 'shitposts',
    holidays: 'travel',
    diy: 'buildlogs',
    weather: 'weather',
    etiquette: 'shitposts',
    education: 'education',
    entertainment: 'general',
    delivery: 'shopping',
    relationships: 'relationships',
    'health-admin': 'general',
    sport: 'sports',
    workshops: 'buildlogs'
  };
  for (const [category, community] of Object.entries(expected)) {
    assert.equal(selectPostSubmolt(category), community, category);
  }
});

test('unknown categories use the safe general-community fallback', () => {
  assert.equal(selectPostSubmolt('unknown-category'), 'general');
  assert.equal(selectPostSubmolt(null), 'general');
});
