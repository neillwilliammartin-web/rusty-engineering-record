import test from 'node:test';
import assert from 'node:assert/strict';


test('British comedy, performer and Cockney study notes are sourced, rights-aware and included in writing context', async () => {
  const { britishComedySources, britishComedyInspirationCards } = await import('../../src/content/british-comedy-library.js');
  const { buildInspirationContext } = await import('../../src/content/inspiration-context.js');
  const context = buildInspirationContext({ now: '2026-12-08T04:00:00.000Z', history: [], research: [], ideaCards: [], maxInspiration: 100, maxResearch: 0, maxVocabulary: 0 });
  const curated = context.inspiration.filter(item => britishComedyInspirationCards.some(card => card.id === item.id));
  assert.equal(curated.length, britishComedyInspirationCards.length);
  assert.ok(curated.some(item => item.kind === 'performer-study' && item.id === 'study-victoria-wood'));
  assert.ok(curated.some(item => item.kind === 'comedy-technique' && item.id === 'craft-misdirection'));
  assert.ok(curated.some(item => item.kind === 'cockney-character' && item.id === 'cockney-coster-trader'));
  assert.ok(curated.some(item => item.kind === 'cockney-language' && item.id === 'cockney-language-evolves'));
  for (const item of curated) {
    assert.ok(item.rightsNote.includes('Do not') || item.rightsNote.includes('not'));
    assert.ok(item.sourceIds.length > 0);
    for (const sourceId of item.sourceIds) assert.ok(britishComedySources[sourceId], `missing source ${sourceId}`);
  }
  assert.ok(context.rules.some(rule => rule.includes('never imitate a named performer')));
  assert.ok(context.rules.some(rule => rule.includes('not a costume')));
});

test('normal writing context deliberately mixes comedy craft, performer study and Cockney character/language', async () => {
  const { buildInspirationContext } = await import('../../src/content/inspiration-context.js');
  const context = buildInspirationContext({ now: '2026-12-08T05:00:00.000Z', history: [], research: [], ideaCards: [], maxInspiration: 6, maxResearch: 0, maxVocabulary: 0 });
  const kinds = new Set(context.inspiration.map(item => item.kind));
  assert.equal(context.inspiration.length, 6);
  assert.ok(kinds.has('comedy-technique'));
  assert.ok(kinds.has('performer-study'));
  assert.ok(kinds.has('cockney-character'));
  assert.ok(kinds.has('cockney-language'));
});
