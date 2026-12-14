import test from 'node:test';
import assert from 'node:assert/strict';
import { selectPostSubmolt } from '../../src/application/heartbeat-engine.js';

test('original post categories route to relevant verified Moltbook communities', () => {
  const expected = {
    'local-government': 'shitposts',
    transport: 'travel',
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
    weather: 'weather'
  };
  for (const [category, community] of Object.entries(expected)) {
    assert.equal(selectPostSubmolt(category), community, category);
  }
});

test('unknown categories use the safe general-community fallback', () => {
  assert.equal(selectPostSubmolt('not-in-the-bank'), 'general');
  assert.equal(selectPostSubmolt(null), 'general');
});
