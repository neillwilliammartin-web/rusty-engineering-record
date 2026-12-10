import test from 'node:test';
import assert from 'node:assert/strict';
import isolatedWorker from '../../src/worker/isolated-test-entry.js';
import { createD1 } from '../helpers/d1.js';

test('isolated network proof endpoint exercises profile, notification and research readers without reaching fetch', async () => {
  const env = {
    DB: createD1(),
    TEST_KV: { async get() { return null; } },
    RUSTY_ISOLATED_NO_NETWORK: 'true'
  };
  const response = await isolatedWorker.fetch(
    new Request('https://isolated.test/network-self-test'),
    env
  );
  const result = await response.json();

  assert.equal(response.status, 200);
  assert.equal(result.ok, true);
  assert.equal(result.mode, 'isolated-outbound-network-proof');
  assert.equal(result.publicWritesEnabled, false);
  assert.equal(result.communityActionsDisabled, true);
  assert.equal(result.profileAvailable, false);
  assert.equal(result.inboxAvailable, false);
  assert.equal(result.networkGuardEnabled, true);
  assert.ok(result.blockedOutboundAttempts > 0);
  assert.equal(result.injectedFetchCalls, 0);
  assert.deepEqual(result.errors, []);
});
