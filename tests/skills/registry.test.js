import test from 'node:test';
import assert from 'node:assert/strict';
import { getRustySkillManifest, selectRustySkills } from '../../src/skills/registry.js';

test('Rusty skills are bundled, pinned and cannot fetch, auto-update or execute remote content', () => {
  const manifest = getRustySkillManifest();
  assert.equal(manifest.version, '1.0.0');
  assert.equal(manifest.policy.installMode, 'bundled-static');
  assert.equal(manifest.policy.remoteFetch, false);
  assert.equal(manifest.policy.autoUpdate, false);
  assert.equal(manifest.policy.externalExecution, false);
  assert.equal(manifest.policy.privateMessaging, false);
  assert.equal(manifest.policy.useExistingRuntimeLimits, true);
  const ids = manifest.skills.map(skill => skill.id);
  assert.equal(new Set(ids).size, ids.length, 'skill ids must be unique');
  assert.ok(!ids.some(id => /private|messaging|dm/i.test(id)), 'private messaging is not an installed skill');
});

test('official Moltbook guidance is pinned and only its safe public-platform guidance is adapted', () => {
  const skill = getRustySkillManifest().skills.find(item => item.id === 'public-platform-safety');
  assert.ok(skill);
  assert.equal(skill.source.repository, 'Moltbook-Official/moltbook');
  assert.equal(skill.source.packageVersion, '1.7.0');
  assert.equal(skill.source.skillFileBlobSha, 'd735939c3859bf98e3f50976df1652a7392690f8');
  assert.equal(skill.source.manifestFileBlobSha, 'fbb4f9bbe7b41a791ef7f125fc24f98e3a6e56f8');
  assert.ok(skill.source.importedGuidance.includes('protect-api-key'));
  assert.ok(skill.source.excludedGuidance.includes('heartbeat.md'));
  assert.ok(skill.source.excludedGuidance.includes('messaging.md'));
  assert.ok(skill.source.excludedGuidance.includes('remote-auto-update'));
});

test('notification replies select the defence and conversation-continuity skills', () => {
  const selected = selectRustySkills({ lane: 'notification-reply' });
  assert.ok(selected.ids.includes('rusty-voice'));
  assert.ok(selected.ids.includes('conversation-defence'));
  assert.ok(selected.ids.includes('conversation-continuity'));
  assert.ok(selected.ids.includes('public-platform-safety'));
  assert.ok(selected.moduleRefs.includes('ai-writing-service'));
});

test('verification selects challenge solving, evidence grounding and safe quarantine', () => {
  const selected = selectRustySkills({ lane: 'verification' });
  assert.ok(selected.ids.includes('verification-challenges'));
  assert.ok(selected.ids.includes('evidence-grounding'));
  assert.ok(selected.ids.includes('safe-quarantine'));
});

test('research selects RSS, source trust and self-learning skills', () => {
  const selected = selectRustySkills({ lane: 'research-scout' });
  assert.ok(selected.ids.includes('rss-research'));
  assert.ok(selected.ids.includes('source-trust'));
  assert.ok(selected.ids.includes('self-learning'));
});

test('scheduled posts select Rusty voice and comic originality without reply-defence rules', () => {
  const selected = selectRustySkills({ lane: 'scheduled-post' });
  assert.ok(selected.ids.includes('rusty-voice'));
  assert.ok(selected.ids.includes('comedy-originality'));
  assert.ok(!selected.ids.includes('conversation-defence'));
});

test('heartbeat selects resource protection, priority scheduling and diagnostics', () => {
  const selected = selectRustySkills({ lane: 'heartbeat' });
  assert.ok(selected.ids.includes('resource-guardian'));
  assert.ok(selected.ids.includes('priority-scheduling'));
  assert.ok(selected.ids.includes('diagnostics-recovery'));
});

test('purpose aliases can select a lane when a generic lane is supplied', () => {
  const selected = selectRustySkills({ lane: 'community-writing', purpose: 'notification-reply' });
  assert.ok(selected.ids.includes('conversation-defence'));
});
