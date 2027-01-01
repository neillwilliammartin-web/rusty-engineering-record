import test from 'node:test';
import assert from 'node:assert/strict';
import * as fakes from '../helpers/fakes.js';

test('fake clock can be advanced and set deterministically', () => {
  assert.equal(typeof fakes.createFakeClock, 'function');
  const clock = fakes.createFakeClock('2026-12-07T00:00:00.000Z');
  clock.advanceBy(60_000);
  assert.equal(clock.now(), '2026-12-07T00:01:00.000Z');
  clock.set('2026-12-08T12:00:00.000Z');
  assert.equal(clock.now(), '2026-12-08T12:00:00.000Z');
});

test('fake platform records writes and local public readback without network access', async () => {
  assert.equal(typeof fakes.createFakePlatform, 'function');
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('network access attempted'); };
  try {
    const platform = fakes.createFakePlatform();
    const action = { id: 'post-1', text: 'test' };
    assert.deepEqual(await platform.submit(action), {
      accepted: true, actionId: 'post-1', remoteId: 'remote-post-1', verificationRequired: true,
      verificationStatus: 'verified', verified: true, published: true
    });
    assert.deepEqual(await platform.readPublic('post-1'), { available: true, authoritative: true, visible: false, verified: false, verificationStatus: 'unknown', actionId: 'post-1' });
    platform.readbacks.push('post-1');
    assert.deepEqual(await platform.readPublic('post-1'), { available: true, authoritative: true, visible: true, verified: true, verificationStatus: 'verified', actionId: 'post-1', remoteId: 'remote-post-1' });
    assert.deepEqual(platform.writes, [action]);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fake AI and storage keep all records locally', async () => {
  assert.equal(typeof fakes.createFakeAI, 'function');
  assert.equal(typeof fakes.createFakeStorage, 'function');
  const originalFetch = globalThis.fetch;
  globalThis.fetch = () => { throw new Error('network access attempted'); };
  try {
    const ai = fakes.createFakeAI({ response: 'fresh', neuronsPerCall: 7 });
    assert.deepEqual(await ai.complete({ prompt: 'hello' }), { text: 'fresh', neurons: 7 });
    assert.equal(ai.usage, 7);
    const storage = fakes.createFakeStorage();
    await storage.saveIntent({ id: 'action-1' });
    await storage.updateJob({ id: 'job-1' });
    await storage.recordOutcome({ id: 'action-1', state: 'visible' });
    assert.equal(storage.intents.length, 1);
    assert.equal(storage.jobs.length, 1);
    assert.equal(storage.outcomes.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
