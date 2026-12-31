import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1UsageMeter } from '../../src/persistence/d1-usage-meter.js';
import { createD1MeteredWorkflowStep } from '../../src/worker/d1-metered-workflow-step.js';

function providerResult(rowsRead, rowsWritten = 0) {
  return { results: [], meta: { rows_read: rowsRead, rows_written: rowsWritten } };
}

function storedStep(initialValue = undefined) {
  let value = initialValue;
  let callbackCalls = 0;
  const calls = [];
  return {
    calls,
    get callbackCalls() { return callbackCalls; },
    get storedValue() { return value; },
    async do(...args) {
      calls.push(args.slice(0, -1));
      const callback = args.at(-1);
      if (typeof callback !== 'function') throw new TypeError('test step requires callback');
      if (value !== undefined) return value;
      callbackCalls += 1;
      value = await callback();
      return value;
    }
  };
}

test('durable D1 step wrapper preserves original result and aggregates first-execution usage', async () => {
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const step = storedStep();
  const wrapped = createD1MeteredWorkflowStep(step, stepMeter, heartbeatMeter);
  const options = { retries: 0, timeout: '30 seconds' };

  const result = await wrapped.do('read-context', options, async () => {
    stepMeter.recordResult(providerResult(21, 2));
    return { selected: 'candidate-1' };
  });

  assert.deepEqual(result, { selected: 'candidate-1' });
  assert.deepEqual(step.calls[0], ['read-context', options]);
  assert.equal(step.callbackCalls, 1);
  assert.deepEqual(heartbeatMeter.snapshot(), {
    version: 1,
    rowsRead: 21,
    rowsWritten: 2,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('durable D1 step wrapper restores stored usage on replay without rerunning the callback', async () => {
  const firstStepMeter = createD1UsageMeter();
  const firstHeartbeatMeter = createD1UsageMeter();
  const first = storedStep();
  const firstWrapped = createD1MeteredWorkflowStep(first, firstStepMeter, firstHeartbeatMeter);
  await firstWrapped.do('persisted-step', { retries: 0 }, async () => {
    firstStepMeter.recordResult(providerResult(14, 1));
    return { persisted: true };
  });

  const replayMeter = createD1UsageMeter();
  const replayHeartbeatMeter = createD1UsageMeter();
  const replay = storedStep(first.storedValue);
  const replayWrapped = createD1MeteredWorkflowStep(replay, replayMeter, replayHeartbeatMeter);
  let callbackCalled = false;
  const result = await replayWrapped.do('persisted-step', { retries: 0 }, async () => {
    callbackCalled = true;
    throw new Error('replayed step must not execute');
  });

  assert.deepEqual(result, { persisted: true });
  assert.equal(callbackCalled, false);
  assert.equal(replay.callbackCalls, 0);
  assert.equal(replayHeartbeatMeter.snapshot().rowsRead, 14);
  assert.equal(replayHeartbeatMeter.snapshot().rowsWritten, 1);
  assert.equal(replayHeartbeatMeter.snapshot().queryCount, 1);
  assert.equal(replayHeartbeatMeter.snapshot().status, 'complete');
});

test('durable D1 step wrapper preserves undefined callback results', async () => {
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const wrapped = createD1MeteredWorkflowStep(storedStep(), stepMeter, heartbeatMeter);

  const result = await wrapped.do('no-result', async () => undefined);

  assert.equal(result, undefined);
  assert.equal(heartbeatMeter.snapshot().status, 'complete');
  assert.equal(heartbeatMeter.snapshot().queryCount, 0);
});

test('durable D1 step wrapper aggregates partial measured usage when a callback fails', async () => {
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const wrapped = createD1MeteredWorkflowStep(storedStep(), stepMeter, heartbeatMeter);
  const failure = new Error('work step failed after one D1 read');

  await assert.rejects(wrapped.do('failing-step', { retries: 0 }, async () => {
    stepMeter.recordResult(providerResult(9, 0));
    throw failure;
  }), error => error === failure);

  assert.equal(heartbeatMeter.snapshot().rowsRead, 9);
  assert.equal(heartbeatMeter.snapshot().queryCount, 1);
  assert.equal(heartbeatMeter.snapshot().status, 'complete');
});

test('durable D1 step wrapper preserves unknown usage when a D1 operation fails', async () => {
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const wrapped = createD1MeteredWorkflowStep(storedStep(), stepMeter, heartbeatMeter);
  const failure = new Error('D1 read failed');

  await assert.rejects(wrapped.do('d1-failing-step', { retries: 0 }, async () => {
    stepMeter.recordUnknown();
    throw failure;
  }), error => error === failure);

  assert.equal(heartbeatMeter.snapshot().status, 'unknown');
  assert.equal(heartbeatMeter.snapshot().unknownMetadataCount, 1);
});

test('durable D1 step wrapper marks legacy replay values unknown without changing their result', async () => {
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const legacyResult = { completed: true };
  const replay = storedStep(legacyResult);
  const wrapped = createD1MeteredWorkflowStep(replay, stepMeter, heartbeatMeter);

  const result = await wrapped.do('legacy-step', { retries: 0 }, async () => {
    throw new Error('legacy replay must not execute');
  });

  assert.deepEqual(result, legacyResult);
  assert.equal(replay.callbackCalls, 0);
  assert.equal(heartbeatMeter.snapshot().status, 'unknown');
});

test('durable D1 step wrapper supports both Cloudflare step.do call signatures', async () => {
  const calls = [];
  const step = {
    async do(name, optionsOrCallback, maybeCallback) {
      const callback = typeof optionsOrCallback === 'function' ? optionsOrCallback : maybeCallback;
      calls.push({ name, options: typeof optionsOrCallback === 'function' ? null : optionsOrCallback });
      return callback();
    }
  };
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const wrapped = createD1MeteredWorkflowStep(step, stepMeter, heartbeatMeter);

  assert.equal(await wrapped.do('two-args', async () => 'two'), 'two');
  const options = { retries: 0, timeout: '10 seconds' };
  assert.equal(await wrapped.do('three-args', options, async () => 'three'), 'three');
  assert.deepEqual(calls, [
    { name: 'two-args', options: null },
    { name: 'three-args', options }
  ]);
});

test('durable D1 step wrapper calls Cloudflare RPC methods without Function.bind', async () => {
  const calls = [];
  const rpcDo = new Proxy(async function (...args) {
    calls.push(args.slice(0, -1));
    const callback = args.at(-1);
    return callback();
  }, {
    get(target, property, receiver) {
      if (property === 'bind') {
        throw new TypeError('The RPC receiver does not implement the method "bind".');
      }
      return Reflect.get(target, property, receiver);
    }
  });
  const step = { do: rpcDo };
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const wrapped = createD1MeteredWorkflowStep(step, stepMeter, heartbeatMeter);

  const result = await wrapped.do('rpc-step', { retries: 0 }, async () => {
    stepMeter.recordResult(providerResult(7, 1));
    return { rpc: true };
  });

  assert.deepEqual(result, { rpc: true });
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0], ['rpc-step', { retries: 0 }]);
  assert.deepEqual(heartbeatMeter.snapshot(), {
    version: 1,
    rowsRead: 7,
    rowsWritten: 1,
    queryCount: 1,
    unknownMetadataCount: 0,
    status: 'complete'
  });
});

test('durable D1 step wrapper forwards other RPC receiver methods without binding', async () => {
  const calls = [];
  const rpcMethod = new Proxy(async function (...args) {
    calls.push(args);
    return 'forwarded';
  }, {
    get(target, property, receiver) {
      if (property === 'bind') {
        throw new TypeError('The RPC receiver does not implement the method "bind".');
      }
      return Reflect.get(target, property, receiver);
    }
  });
  const step = {
    async do(_name, callback) { return callback(); },
    sleep: rpcMethod
  };
  const wrapped = createD1MeteredWorkflowStep(step, createD1UsageMeter(), createD1UsageMeter());

  assert.equal(await wrapped.sleep('pause', 'duration'), 'forwarded');
  assert.deepEqual(calls, [['pause', 'duration']]);
});


test('durable D1 step guard runs before the business callback and can defer it safely', async () => {
  const stepMeter = createD1UsageMeter();
  const heartbeatMeter = createD1UsageMeter();
  const step = storedStep();
  const guardError = new Error('D1 budget would be exceeded');
  let guardCalls = 0;
  let businessCallbackCalled = false;
  const wrapped = createD1MeteredWorkflowStep(step, stepMeter, heartbeatMeter, {
    beforeStep: ({ stepName, stepMeter }) => {
      guardCalls += 1;
      assert.equal(stepName, 'guarded-step');
      stepMeter.recordResult(providerResult(1, 0));
      throw guardError;
    }
  });

  await assert.rejects(wrapped.do('guarded-step', { retries: 0 }, async () => {
    businessCallbackCalled = true;
    stepMeter.recordResult(providerResult(100, 1));
  }), error => error === guardError);

  assert.equal(guardCalls, 1);
  assert.equal(businessCallbackCalled, false);
  assert.equal(heartbeatMeter.snapshot().rowsRead, 1);
  assert.equal(heartbeatMeter.snapshot().queryCount, 1);
  assert.equal(heartbeatMeter.snapshot().status, 'complete');
});

test('durable D1 step guard is not called for a stored Workflow replay', async () => {
  const firstMeter = createD1UsageMeter();
  const firstHeartbeat = createD1UsageMeter();
  const first = storedStep();
  const firstWrapped = createD1MeteredWorkflowStep(first, firstMeter, firstHeartbeat, {
    beforeStep: ({ stepMeter }) => stepMeter.recordResult(providerResult(1, 0))
  });
  await firstWrapped.do('guard-replay', { retries: 0 }, async () => {
    firstMeter.recordResult(providerResult(12, 1));
    return 'persisted';
  });

  let replayGuardCalls = 0;
  const replayMeter = createD1UsageMeter();
  const replayHeartbeat = createD1UsageMeter();
  const replay = storedStep(first.storedValue);
  const replayWrapped = createD1MeteredWorkflowStep(replay, replayMeter, replayHeartbeat, {
    beforeStep: () => { replayGuardCalls += 1; }
  });
  assert.equal(await replayWrapped.do('guard-replay', { retries: 0 }, async () => 'wrong'), 'persisted');
  assert.equal(replayGuardCalls, 0);
  assert.equal(replayHeartbeat.snapshot().rowsRead, 13);
});
