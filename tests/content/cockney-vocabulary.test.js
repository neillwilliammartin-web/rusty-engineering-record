import test from 'node:test';
import assert from 'node:assert/strict';
import { cockneyVocabulary, cockneyVocabularySources, getCockneyVocabulary } from '../../src/content/cockney-vocabulary.js';
import { buildInspirationContext } from '../../src/content/inspiration-context.js';

test('Cockney language bank is substantial, unique and categorised', () => {
  assert.ok(cockneyVocabulary.length >= 150);
  assert.equal(new Set(cockneyVocabulary.map(entry => entry[0])).size, cockneyVocabulary.length);
  assert.ok(cockneyVocabulary.every(entry => entry.length === 5 && entry.every(Boolean)));
  assert.ok(cockneyVocabulary.some(entry => entry[3] === 'rhyming-slang'));
  assert.ok(cockneyVocabulary.some(entry => entry[3] === 'everyday'));
  assert.ok(cockneyVocabulary.some(entry => entry[3] === 'original-turn'));
});

test('vocabulary selection is stable for a seed and avoids excluded phrases', () => {
  const first = getCockneyVocabulary({ limit: 20, seed: 'same-day' });
  const second = getCockneyVocabulary({ limit: 20, seed: 'same-day' });
  assert.deepEqual(first, second);
  const excluded = getCockneyVocabulary({ limit: 200, seed: 'same-day', exclude: [first[0].phrase] });
  assert.ok(!excluded.some(entry => entry.phrase === first[0].phrase));
});

test('small vocabulary selections match the full deterministic ranking', () => {
  const reference = ({ limit, exclude = [], seed }) => {
    const excluded = new Set(exclude);
    let n = 2166136261;
    for (const char of String(seed)) n = Math.imul(n ^ char.charCodeAt(0), 16777619);
    return cockneyVocabulary
      .map((entry, index) => ({ entry, index, rank: Math.imul((index + 1) ^ n, 2654435761) >>> 0 }))
      .filter(({ entry }) => !excluded.has(entry[0]))
      .sort((a, b) => a.rank - b.rank || a.index - b.index)
      .slice(0, limit)
      .map(({ entry }) => ({ phrase: entry[0], meaning: entry[1], example: entry[2], category: entry[3], register: entry[4] }));
  };
  for (const limit of [1, 3, 4, 12, 20, 23, 24, 36]) {
    const options = { limit, seed: 'cpu-budget-regression', exclude: ['mate', 'geezer'] };
    assert.deepEqual(getCockneyVocabulary(options), reference(options));
  }
});

test('the creative context includes optional vocabulary and anti-caricature guidance', () => {
  const context = buildInspirationContext({ now: '2026-12-08T02:00:00Z', maxVocabulary: 12 });
  assert.equal(context.cockneyVocabulary.length, 12);
  assert.ok(context.rules.some(rule => rule.includes('never stack slang')));
});

test('source notes distinguish traditional Cockney from wider modern London usage', () => {
  assert.ok(cockneyVocabularySources.length >= 3);
  assert.ok(cockneyVocabulary.some(entry => entry[4] === 'modern-london-not-exclusive'));
  assert.ok(cockneyVocabulary.some(entry => entry[4] === 'regional-not-Cockney'));
});
