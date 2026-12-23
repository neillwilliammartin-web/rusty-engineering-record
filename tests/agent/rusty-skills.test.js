import test from 'node:test';
import assert from 'node:assert/strict';
import { getRustySkillCatalog, isKnownRustySkillId, selectRustySkills } from '../../src/agent/rusty-skills.js';

const ids = skills => skills.map(skill => skill.id);

test('Rusty skill catalogue covers writing, platform and runtime capabilities without duplicates', () => {
  const catalog = getRustySkillCatalog();
  const catalogIds = ids(catalog);
  assert.equal(new Set(catalogIds).size, catalogIds.length);
  for (const id of [
    'voice-personality', 'conversation-craft', 'conversation-continuity', 'self-defence', 'debate-craft',
    'comedy-craft', 'stock-comedy-material', 'technical-explanation', 'research-grounding', 'research-scout',
    'research-skeptic', 'original-post-writing', 'notification-replies', 'community-safety',
    'originality-learning', 'research-synthesis', 'risk-review', 'verification-challenge',
    'verification-discipline', 'public-readback', 'discussion-discovery', 'rss-research',
    'notification-triage', 'resource-guard', 'quality-learning', 'scheduled-post-recovery',
    'platform-post-limit', 'comment-length-safety', 'moltbook-core', 'moltbook-heartbeat',
    'skill-supply-chain', 'behavior-validator', 'scheduled-job-reliability', 'systematic-debugging',
    'secrets-hygiene', 'browser-use', 'find-skills', 'skill-creator', 'release-rollback'
  ]) assert.ok(catalogIds.includes(id), 'missing ' + id);
  assert.ok(catalog.filter(skill => skill.mode === 'runtime').every(skill => skill.implementation));
  assert.equal(catalog.find(skill => skill.id === 'moltbook-core').sourceBlobSha, 'd735939c3859bf98e3f50976df1652a7392690f8');
  assert.equal(catalog.find(skill => skill.id === 'moltbook-heartbeat').sourceBlobSha, '61c3085f8ba650368e78ea5f3edcab33d18e9cb2');
  assert.ok(catalog.find(skill => skill.id === 'moltbook-core').constraints.includes('Private messaging deliberately excluded'));
  assert.equal(catalog.some(skill => /messaging/i.test(skill.id)), false);
});

test('ordinary comments select conversation, humour, defence, safety and continuity skills', () => {
  const selected = selectRustySkills({ kind: 'comment', purpose: 'community-comment' });
  for (const id of ['voice-personality', 'conversation-craft', 'conversation-continuity', 'self-defence', 'debate-craft', 'comedy-craft', 'stock-comedy-material', 'technical-explanation', 'research-grounding', 'community-safety', 'originality-learning', 'comment-length-safety']) {
    assert.ok(selected.skillIds.includes(id), 'missing ' + id);
  }
  assert.deepEqual(selected.rules, ['Answer the exact point; add one useful detail.']);
});

test('notification replies load direct-reply, proportionate-comeback, triage and continuity skills', () => {
  const selected = selectRustySkills({ kind: 'comment', purpose: 'notification-reply' });
  for (const id of ['notification-replies', 'self-defence', 'debate-craft', 'stock-comedy-material', 'notification-triage', 'comment-length-safety', 'conversation-continuity']) {
    assert.ok(selected.skillIds.includes(id), 'missing ' + id);
  }
  assert.deepEqual(selected.rules, ['Defend Rusty’s point with evidence; correct errors, concede only what is wrong. Clear point of view; first-person optional; first-person wording is optional.']);
});

test('follow-up replies carry conversation context without repetition', () => {
  const selected = selectRustySkills({ kind: 'comment', purpose: 'conversation-follow-up' });
  assert.ok(selected.skillIds.includes('conversation-continuity'));
  assert.ok(selected.skillIds.includes('conversation-craft'));
  assert.deepEqual(selected.rules, ['Carry the last exchange forward; do not repeat the same point.']);
});

test('original posts load premise, comedy, originality and deterministic platform-limit skills', () => {
  const selected = selectRustySkills({ kind: 'post', purpose: 'scheduled-post' });
  for (const id of ['original-post-writing', 'comedy-craft', 'stock-comedy-material', 'originality-learning', 'platform-post-limit', 'scheduled-post-recovery']) {
    assert.ok(selected.skillIds.includes(id), 'missing ' + id);
  }
  assert.deepEqual(selected.rules, ['Hook the idea; make the point memorable. Use a comic payoff only when the premise earns one.']);
});

test('research scout and skeptic load different specialist skills', () => {
  const scout = selectRustySkills({ kind: 'recommendation', purpose: 'research-scout' });
  const skeptic = selectRustySkills({ kind: 'recommendation', purpose: 'research-skeptic' });
  assert.ok(scout.skillIds.includes('research-scout'));
  assert.ok(scout.skillIds.includes('rss-research'));
  assert.ok(skeptic.skillIds.includes('research-skeptic'));
  assert.ok(skeptic.skillIds.includes('risk-review'));
  assert.notDeepEqual(scout.skillIds, skeptic.skillIds);
});

test('verification and skill discovery select their safety-critical capabilities', () => {
  const verification = selectRustySkills({ kind: 'verification', purpose: 'verification' });
  const discovery = selectRustySkills({ kind: 'skill-discovery', purpose: 'skill-discovery' });
  assert.ok(verification.skillIds.includes('verification-discipline'));
  assert.ok(verification.skillIds.includes('public-readback'));
  assert.ok(discovery.skillIds.includes('skill-supply-chain'));
  assert.ok(discovery.skillIds.includes('moltbook-core'));
});

test('unknown tasks return no skills rather than silently applying unrelated guidance', () => {
  assert.deepEqual(selectRustySkills({ kind: 'unknown', purpose: 'unknown' }), { skillIds: [], rules: [] });
  assert.equal(isKnownRustySkillId('made-up-skill'), false);
  assert.equal(isKnownRustySkillId('verification-discipline'), true);
});

test('skill selection results are immutable and keep prompt guidance compact', () => {
  const selected = selectRustySkills({ kind: 'post', purpose: 'scheduled-post' });
  assert.equal(Object.isFrozen(selected), true);
  assert.equal(Object.isFrozen(selected.skillIds), true);
  assert.equal(Object.isFrozen(selected.rules), true);
  assert.ok(selected.rules.every(rule => rule.length <= 80));
});

test('task profiles keep prompt guidance to one compact rule to protect the free AI budget', () => {
  for (const task of [
    { kind: 'post', purpose: 'scheduled-post' },
    { kind: 'comment', purpose: 'community-comment' },
    { kind: 'comment', purpose: 'notification-reply' },
    { kind: 'comment', purpose: 'conversation-follow-up' },
    { kind: 'recommendation', purpose: 'research-scout' },
    { kind: 'recommendation', purpose: 'research-skeptic' }
  ]) {
    assert.ok(selectRustySkills(task).rules.length <= 1, JSON.stringify(task));
  }
});

test('maintenance skills are available without entering live Moltbook task profiles', () => {
  const maintenance = selectRustySkills({ kind: 'maintenance', purpose: 'skill-maintenance' });
  for (const id of ['behavior-validator', 'scheduled-job-reliability', 'systematic-debugging', 'secrets-hygiene', 'browser-use', 'find-skills', 'skill-creator']) {
    assert.ok(maintenance.skillIds.includes(id), 'missing ' + id);
  }
  assert.equal(maintenance.rules.length, 1);
  for (const task of [
    { kind: 'post', purpose: 'scheduled-post' },
    { kind: 'comment', purpose: 'community-comment' },
    { kind: 'comment', purpose: 'notification-reply' },
    { kind: 'comment', purpose: 'conversation-follow-up' },
    { kind: 'recommendation', purpose: 'recommendation' },
    { kind: 'recommendation', purpose: 'research-scout' },
    { kind: 'recommendation', purpose: 'research-skeptic' },
    { kind: 'verification', purpose: 'verification' },
    { kind: 'skill-discovery', purpose: 'skill-discovery' },
    { kind: 'runtime', purpose: 'heartbeat' },
    { kind: 'deployment', purpose: 'release' }
  ]) {
    const selected = selectRustySkills(task);
    for (const id of maintenance.skillIds) assert.equal(selected.skillIds.includes(id), false, id + ' leaked into ' + JSON.stringify(task));
  }
});
