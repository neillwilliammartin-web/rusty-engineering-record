import test from 'node:test';
import assert from 'node:assert/strict';
import { saveResearchRecordWithTransientRetry } from '../../src/persistence/research-record-retry.js';

test('research learning save retries one transient failure with the identical idempotency record', async () => {
  const calls = [];
  const record = { id: 'writing-quality-example:stable-id', kind: 'writing-quality-example', status: 'approved' };
  const repository = {
    async saveResearchRecord(value) {
      calls.push(value);
      if (calls.length === 1) {
        throw Object.assign(new Error('temporary storage network timeout'), { code: 'ETIMEDOUT' });
      }
      return value;
    }
  };
  assert.equal(await saveResearchRecordWithTransientRetry(repository, record), true);
  assert.equal(calls.length, 2);
  assert.strictEqual(calls[0], record);
  assert.strictEqual(calls[1], record);
  assert.equal(calls[0].id, calls[1].id);
});

test('research learning save does not retry a confirmed D1 daily row-read exhaustion', async () => {
  let calls = 0;
  const repository = {
    async saveResearchRecord() {
      calls += 1;
      throw Object.assign(new Error("D1_ERROR: Your account has exceeded D1's free tier daily row read limit"), { code: 7500 });
    }
  };
  await assert.rejects(
    () => saveResearchRecordWithTransientRetry(repository, { id: 'quota-stop' }),
    error => Number(error.code) === 7500
  );
  assert.equal(calls, 1);
});

test('research learning save does not retry permanent/schema failures', async () => {
  let calls = 0;
  const repository = {
    async saveResearchRecord() {
      calls += 1;
      throw Object.assign(new Error('constraint failed'), { status: 400 });
    }
  };
  assert.equal(await saveResearchRecordWithTransientRetry(repository, { id: 'permanent-stop' }), false);
  assert.equal(calls, 1);
});

test('research learning save makes only one additional attempt', async () => {
  let calls = 0;
  const repository = {
    async saveResearchRecord() {
      calls += 1;
      throw Object.assign(new Error('temporary connection reset'), { code: 'ECONNRESET' });
    }
  };
  assert.equal(await saveResearchRecordWithTransientRetry(repository, { id: 'two-attempts-only' }), false);
  assert.equal(calls, 2);
});

test('research learning save reports unavailable storage without pretending success', async () => {
  assert.equal(await saveResearchRecordWithTransientRetry(null, { id: 'missing-store' }), false);
});
