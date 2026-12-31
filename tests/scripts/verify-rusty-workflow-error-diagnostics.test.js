import test from 'node:test';
import assert from 'node:assert/strict';

import { summariseErroredWorkflowInstance } from '../../scripts/verify-rusty-d1-free-reserve.mjs';

test('summarises the exact unknown Workflow heartbeat and bounded error detail', () => {
  const summary = summariseErroredWorkflowInstance(
    { id: 'rusty-online-20261231041500000', status: 'errored' },
    { result: {
      id: 'rusty-online-20261231041500000',
      versionId: 'worker-version-123',
      params: { heartbeatId: 'rusty-online-20261231041500000', scheduledAt: '2026-12-31T04:15:00.000Z', workProfile: 'b' },
      error: { name: 'TypeError', message: 'first line\nBearer abcdefghijklmnopqrstuvwxyz0123456789ABCDEFGH api_key=short-secret token=short-token https://example.test/private' }
    } }
  );

  assert.equal(summary.instanceId, 'rusty-online-20261231041500000');
  assert.equal(summary.heartbeatId, 'rusty-online-20261231041500000');
  assert.equal(summary.status, 'errored');
  assert.equal(summary.versionId, 'worker-version-123');
  assert.equal(summary.scheduledAt, '2026-12-31T04:15:00.000Z');
  assert.equal(summary.workProfile, 'b');
  assert.equal(summary.errorName, 'TypeError');
  assert.doesNotMatch(summary.errorMessage, /short-secret|short-token/);
  assert.doesNotMatch(summary.errorMessage, /abcdefghijklmnopqrstuvwxyz/);
  assert.doesNotMatch(summary.errorMessage, /https:\/\/example\.test/);
  assert.ok(summary.errorMessage.length <= 240);
});

test('keeps an incomplete detail read identifiable without inventing an error cause', () => {
  const summary = summariseErroredWorkflowInstance(
    { id: 'rusty-online-20261231044500000', status: 'errored' },
    null
  );

  assert.equal(summary.instanceId, 'rusty-online-20261231044500000');
  assert.equal(summary.heartbeatId, 'rusty-online-20261231044500000');
  assert.equal(summary.status, 'errored');
  assert.equal(summary.errorName, null);
  assert.equal(summary.errorMessage, null);
});
