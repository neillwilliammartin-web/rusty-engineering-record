import test from 'node:test';
import assert from 'node:assert/strict';
import { getRustySkillCatalog, selectRustySkills } from '../../src/agent/rusty-skills.js';

const ids = skills => skills.map(skill => skill.id);

test('Rusty skill catalogue covers writing and existing runtime capabilities without duplicates', () => {
  const catalog = getRustySkillCatalog();
  const catalogIds = ids(catalog);
  assert.equal(new Set(catalogIds).size, catalogIds.length);
  for (const id of [
    'voice-personality', 'conversation-craft', 'self-defence', 'comedy-craft',
    'technical-explanation', 'research-grounding', 'original-post-writing',
    'notification-replies', 'community-safety', 'originality-learning',
    'verification-challenge', 'public-readback', 'discussion-discovery',
    'rss-research', 'notification-triage', 'resource-guard', 'quality-learning',
    'scheduled-post-recovery', 'research-synthesis', 'risk-review'
  ]) assert.ok(catalogIds.includes(id), 'missing ' + id);
  assert.ok(catalog.filter(skill => skill.mode === 'runtime').every(skill => skill.implementation));
});

test('ordinary comments select conversation, humour, defence and safety skills', () => {
  const selected = selectRustySkills({ kind: 'comment', purpose: 'community-comment' });
  for (const id of ['voice-personality', 'conversation-craft', 'self-defence', 'comedy-craft', 'technical-explanation', 'research-grounding', 'community-safety', 'originality-learning']) {
    assert.ok(selected.skillIds.includes(id), 'missing ' + id);
  }
  assert.deepEqual(selected.rules, [
    'Answer the exact point; add one useful detail.',
    'Keep wit natural; challenge claims, not people.'
  ]);
});

test('notification replies load direct-reply and proportionate-comeback skills', () => {
  const selected = selectRustySkills({ kind: 'comment', purpose: 'notification-reply' });
  assert.ok(selected.skillIds.includes('notification-replies'));
  assert.ok(selected.skillIds.includes('self-defence'));
  assert.deepEqual(selected.rules, [
    'Reply directly; keep comebacks sharp and fair.'
  ]);
});

test('original posts load premise, comedy, originality and platform-limit skills', () => {
  const selected = selectRustySkills({ kind: 'post', purpose: 'scheduled-post' });
  assert.ok(selected.skillIds.includes('original-post-writing'));
  assert.ok(selected.skillIds.includes('comedy-craft'));
  assert.ok(selected.skillIds.includes('originality-learning'));
  assert.deepEqual(selected.rules, [
    'Hook the idea; land a real comic payoff.',
    'Stay under 500 chars; never reuse recent work.'
  ]);
});

test('research recommendations load evidence and risk-review skills', () => {
  const selected = selectRustySkills({ kind: 'recommendation', purpose: 'research-scout' });
  assert.ok(selected.skillIds.includes('research-grounding'));
  assert.ok(selected.skillIds.includes('research-synthesis'));
  assert.ok(selected.skillIds.includes('risk-review'));
  assert.deepEqual(selected.rules, [
    'Separate evidence from inference; never invent.',
    'State costs, risks and a measurable next check.'
  ]);
});

test('unknown tasks return no skills rather than silently applying unrelated guidance', () => {
  assert.deepEqual(selectRustySkills({ kind: 'unknown', purpose: 'unknown' }), {
    skillIds: [], rules: []
  });
});

test('skill selection results are immutable', () => {
  const selected = selectRustySkills({ kind: 'post', purpose: 'scheduled-post' });
  assert.equal(Object.isFrozen(selected), true);
  assert.equal(Object.isFrozen(selected.skillIds), true);
  assert.equal(Object.isFrozen(selected.rules), true);
  assert.ok(selected.rules.every(rule => rule.length <= 48));
});
