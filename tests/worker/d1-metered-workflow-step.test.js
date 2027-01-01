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

test('durable D1 step wrapper observes completed results on first execution and replay', async () => {
  const firstMeter = createD1UsageMeter();
  const firstAggregate = createD1UsageMeter();
  const first = storedStep();
  const firstObserved = [];
  const firstWrapped = createD1MeteredWorkflowStep(first, firstMeter, firstAggregate, {
    onStepResult(value, context) { firstObserved.push({ value, context }); }
  });
  const value = { envelope: { heartbeatId: 'heartbeat-1', publicWrites: 1 }, status: 'submitted' };
  await firstWrapped.do('public-submit', { retries: 0 }, async () => value);
  assert.deepEqual(firstObserved, [{ value, context: { stepName: 'public-submit', stepOrdinal: 1 } }]);

  const replayMeter = createD1UsageMeter();
  const replayAggregate = createD1UsageMeter();
  const replayObserved = [];
  const replay = storedStep(first.storedValue);
  const replayWrapped = createD1MeteredWorkflowStep(replay, replayMeter, replayAggregate, {
    onStepResult(result, context) { replayObserved.push({ value: result, context }); }
  });
  await replayWrapped.do('public-submit', { retries: 0 }, async () => {
    throw new Error('replay must not execute');
  });
  assert.deepEqual(replayObserved, [{ value, context: { stepName: 'public-submit', stepOrdinal: 1 } }]);
  assert.equal(replay.callbackCalls, 0);
});

test('pre-execution D1 budget holds are durable and replay without running the business callback', async () => {
  const reason = 'd1-governor-step-read-budget-exhausted';
  let beforeStepCalls = 0;
  let businessCallbackCalls = 0;
  const beforeStep = async ({ stepName, stepMeter }) => {
    beforeStepCalls += 1;
    stepMeter.recordResult(providerResult(7, 0));
    const error = Object.assign(new Error('reserved step budget exhausted'), { code: reason });
    Object.defineProperty(error, 'd1PreExecutionHold', {
      value: { version: 1, reason, stepName, stepClass: 'work-unit' }
    });
    throw error;
  };
  const firstMeter = createD1UsageMeter();
  const firstAggregate = createD1UsageMeter();
  const first = storedStep();
  const firstWrapped = createD1MeteredWorkflowStep(first, firstMeter, firstAggregate, { beforeStep });

  await assert.rejects(firstWrapped.do(
    'rusty-research:heartbeat-1:work-unit:research:job-1',
    { retries: 0 },
    async () => {
      businessCallbackCalls += 1;
      return { shouldNeverRun: true };
    }
  ), error => error.name === 'D1WorkflowStepBudgetHoldError' &&
    error.code === reason && error.d1PreExecutionHold?.stepClass === 'work-unit');
  assert.equal(businessCallbackCalls, 0);
  assert.equal(beforeStepCalls, 1);
  assert.equal(first.callbackCalls, 1, 'the durable wrapper stores a successful hold result');
  assert.equal(firstAggregate.snapshot().rowsRead, 7);
  assert.equal(first.storedValue.value.kind, 'rusty-d1-pre-execution-hold');
  assert.equal(first.storedValue.value.hold.reason, reason);

  const replayMeter = createD1UsageMeter();
  const replayAggregate = createD1UsageMeter();
  const replay = storedStep(first.storedValue);
  const replayWrapped = createD1MeteredWorkflowStep(replay, replayMeter, replayAggregate, {
    beforeStep: async () => { throw new Error('replayed hold must not re-run its guard'); }
  });
  await assert.rejects(replayWrapped.do(
    'rusty-research:heartbeat-1:work-unit:research:job-1',
    { retries: 0 },
    async () => {
      businessCallbackCalls += 1;
      throw new Error('replayed hold must not run business logic');
    }
  ), error => error.name === 'D1WorkflowStepBudgetHoldError' &&
    error.code === reason && error.d1PreExecutionHold?.stepName ===
      'rusty-research:heartbeat-1:work-unit:research:job-1');
  assert.equal(replay.callbackCalls, 0);
  assert.equal(businessCallbackCalls, 0);
  assert.equal(beforeStepCalls, 1);
  assert.equal(replayAggregate.snapshot().rowsRead, 7,
    'replay restores the exact guard-query usage without counting it twice');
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


test('durable D1 step preserves query-cost details and work-unit labels across replay', async () => {
  const cost = {
    queryId: 'research-discussion-discovery-context-with-candidates-read',
    rowsRead: 10,
    rowsWritten: 0,
    basis: 'four-bounded-history-windows'
  };
  const firstStepMeter = createD1UsageMeter({ maxRowsRead: 20, maxRowsWritten: 5 });
  const firstHeartbeatMeter = createD1UsageMeter();
  const first = storedStep();
  const firstWrapped = createD1MeteredWorkflowStep(first, firstStepMeter, firstHeartbeatMeter);
  const stepName = 'rusty-online-20261231031500000:03:discussion-discovery:discussion-source:abcdef12';

  await firstWrapped.do(stepName, { retries: 0 }, async () => {
    firstStepMeter.reserveCost(cost);
    firstStepMeter.recordResult(providerResult(7, 0), cost);
    return { saved: true };
  });

  const firstSummary = firstHeartbeatMeter.snapshot({ includeQueryCosts: true });
  assert.equal(firstSummary.queryCosts[0].phase, 'discussion-discovery');
  assert.equal(firstSummary.queryCosts[0].workUnitKind, 'discussion-source');
  assert.equal(firstSummary.queryCosts[0].actualRowsRead, 7);

  const replayStepMeter = createD1UsageMeter({ maxRowsRead: 20, maxRowsWritten: 5 });
  const replayHeartbeatMeter = createD1UsageMeter();
  const replay = storedStep(first.storedValue);
  const replayWrapped = createD1MeteredWorkflowStep(replay, replayStepMeter, replayHeartbeatMeter);
  let callbackCalled = false;
  await replayWrapped.do(stepName, { retries: 0 }, async () => {
    callbackCalled = true;
    throw new Error('stored Workflow step must not execute again');
  });

  const replaySummary = replayHeartbeatMeter.snapshot({ includeQueryCosts: true });
  assert.equal(callbackCalled, false);
  assert.equal(replaySummary.queryCosts[0].queryId, cost.queryId);
  assert.equal(replaySummary.queryCosts[0].phase, 'discussion-discovery');
  assert.equal(replaySummary.queryCosts[0].workUnitKind, 'discussion-source');
  assert.equal(replaySummary.queryCosts[0].reservedRowsRead, 10);
  assert.equal(replaySummary.queryCosts[0].actualRowsRead, 7);
  assert.equal(replaySummary.queryCostSummaryIncomplete, false);
});



function multiStepStore(initialResults = new Map()) {
  const results = new Map(initialResults);
  const calls = [];
  return {
    results,
    calls,
    async do(name, options, callback) {
      calls.push({ kind: 'do', name, options });
      if (results.has(name)) return results.get(name);
      const value = await callback();
      results.set(name, value);
      return value;
    },
    async sleep(name, duration) {
      calls.push({ kind: 'sleep', name, duration });
      if (results.has(name)) return results.get(name);
      const value = { slept: true };
      results.set(name, value);
      return value;
    }
  };
}

test('durable Workflow step ordinal counts new, replayed and pre-execution-held calls in invocation order', async () => {
  const firstMeter = createD1UsageMeter();
  const firstAggregate = createD1UsageMeter();
  const first = multiStepStore();
  const observed = [];
  const guarded = [];
  const wrapped = createD1MeteredWorkflowStep(first, firstMeter, firstAggregate, {
    beforeStep({ stepName, stepOrdinal }) {
      guarded.push({ stepName, stepOrdinal });
    },
    onStepResult(value, context) {
      observed.push({ value, ...context });
    }
  });

  await wrapped.do('first-step', { retries: 0 }, async () => ({ id: 1 }));
  await wrapped.do('second-step', { retries: 0 }, async () => ({ id: 2 }));
  assert.deepEqual(guarded, [
    { stepName: 'first-step', stepOrdinal: 1 },
    { stepName: 'second-step', stepOrdinal: 2 }
  ]);
  assert.deepEqual(observed.map(item => item.stepOrdinal), [1, 2]);

  // A fresh execution replays the first durable result. The second new step
  // must still receive ordinal 2, not ordinal 1.
  const replayStep = multiStepStore(new Map([['first-step', first.results.get('first-step')]]));
  const replayGuarded = [];
  const replayObserved = [];
  const replayWrapped = createD1MeteredWorkflowStep(
    replayStep, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal }) {
        replayGuarded.push({ stepName, stepOrdinal });
      },
      onStepResult(value, context) {
        replayObserved.push({ value, ...context });
      }
    }
  );
  await replayWrapped.do('first-step', { retries: 0 }, async () => {
    throw new Error('stored first step must not execute');
  });
  await replayWrapped.do('second-step', { retries: 0 }, async () => ({ id: 2 }));
  assert.deepEqual(replayGuarded, [{ stepName: 'second-step', stepOrdinal: 2 }]);
  assert.deepEqual(replayObserved.map(item => item.stepOrdinal), [1, 2]);
});

test('durable pre-execution hold consumes its ordinal before the protected report step', async () => {
  const reason = 'd1-governor-step-read-budget-exhausted';
  const guardOrdinals = [];
  const first = multiStepStore();
  const wrapped = createD1MeteredWorkflowStep(
    first, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal }) {
        guardOrdinals.push({ stepName, stepOrdinal });
        if (stepName === 'held-work') {
          const error = Object.assign(new Error('held before business callback'), { code: reason });
          Object.defineProperty(error, 'd1PreExecutionHold', {
            value: { version: 1, reason, stepName, stepClass: 'work-unit' }
          });
          throw error;
        }
      }
    }
  );

  await assert.rejects(wrapped.do('held-work', { retries: 0 }, async () => {
    throw new Error('held business callback must not execute');
  }), error => error.name === 'D1WorkflowStepBudgetHoldError');

  await wrapped.do('protected-report', { retries: 0 }, async () => ({ saved: true }));
  assert.deepEqual(guardOrdinals, [
    { stepName: 'held-work', stepOrdinal: 1 },
    { stepName: 'protected-report', stepOrdinal: 2 }
  ]);
});


test('failed durable step attempts still consume an ordinal before later recovery work', async () => {
  const guardOrdinals = [];
  const step = multiStepStore();
  const wrapped = createD1MeteredWorkflowStep(
    step, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal }) {
        guardOrdinals.push({ stepName, stepOrdinal });
      }
    }
  );

  await assert.rejects(wrapped.do('failed-work', { retries: 0 }, async () => {
    throw new Error('expected durable step failure');
  }), /expected durable step failure/u);

  await wrapped.do('recovery-report', { retries: 0 }, async () => ({ saved: true }));
  assert.deepEqual(guardOrdinals, [
    { stepName: 'failed-work', stepOrdinal: 1 },
    { stepName: 'recovery-report', stepOrdinal: 2 }
  ]);
});


test('Workflow step roles remain correct when earlier report steps are replayed', async () => {
  const first = multiStepStore();
  const firstRoles = [];
  const firstWrapped = createD1MeteredWorkflowStep(
    first, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal, stepRole }) {
        firstRoles.push({ stepName, stepOrdinal, stepRole });
      }
    }
  );
  const reportOne = 'rusty-online-20270101111500000:12:report:no-unit';
  const reportTwo = 'rusty-online-20270101111500000:13:report:no-unit';
  await firstWrapped.do(reportOne, { retries: 0 }, async () => ({ checkpoint: 1 }));
  await firstWrapped.do(reportTwo, { retries: 0 }, async () => ({ checkpoint: 2 }));
  assert.deepEqual(firstRoles.map(item => item.stepRole), [
    'report-or-completion',
    'final-report'
  ]);

  const replay = multiStepStore(new Map([[reportOne, first.results.get(reportOne)]]));
  const replayRoles = [];
  const replayWrapped = createD1MeteredWorkflowStep(
    replay, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal, stepRole }) {
        replayRoles.push({ stepName, stepOrdinal, stepRole });
      }
    }
  );
  await replayWrapped.do(reportOne, { retries: 0 }, async () => {
    throw new Error('stored report checkpoint must not execute');
  });
  await replayWrapped.do(reportTwo, { retries: 0 }, async () => ({ checkpoint: 2 }));
  assert.deepEqual(replayRoles, [{
    stepName: reportTwo,
    stepOrdinal: 2,
    stepRole: 'final-report'
  }]);
});


test('repeated calls with the same durable step name retain one ordinal', async () => {
  const step = multiStepStore();
  const guards = [];
  const observations = [];
  const wrapped = createD1MeteredWorkflowStep(
    step, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal }) {
        guards.push({ stepName, stepOrdinal });
      },
      onStepResult(value, context) {
        observations.push({ value, ...context });
      }
    }
  );

  await wrapped.do('same-durable-step', { retries: 0 }, async () => ({ saved: true }));
  await wrapped.do('same-durable-step', { retries: 0 }, async () => {
    throw new Error('same durable identity must replay');
  });
  await wrapped.do('next-durable-step', { retries: 0 }, async () => ({ next: true }));

  assert.deepEqual(guards, [
    { stepName: 'same-durable-step', stepOrdinal: 1 },
    { stepName: 'next-durable-step', stepOrdinal: 2 }
  ]);
  assert.deepEqual(observations.map(item => item.stepOrdinal), [1, 1, 2]);
});


test('D1 settlement catch-path reuses the original durable identity instead of a second retry', async () => {
  const step = multiStepStore();
  const guards = [];
  const observations = [];
  const wrapped = createD1MeteredWorkflowStep(
    step, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal, stepRole }) {
        guards.push({ stepName, stepOrdinal, stepRole });
      },
      onStepResult(value, context) {
        observations.push({ value, ...context });
      }
    }
  );
  const settlementName = 'rusty-d1-governor-settle-v1';
  const storedSettlement = { status: 'unknown', reason: 'settlement-not-confirmed' };
  let callbackCalls = 0;

  const first = await wrapped.do(settlementName, { retries: 0 }, async () => {
    callbackCalls += 1;
    return storedSettlement;
  });
  const catchPathReplay = await wrapped.do(settlementName, { retries: 0 }, async () => {
    callbackCalls += 1;
    return { status: 'settled' };
  });

  assert.deepEqual(first, storedSettlement);
  assert.deepEqual(catchPathReplay, storedSettlement,
    'the catch path must receive the original durable result, not a new settlement result');
  assert.equal(callbackCalls, 1,
    'reusing the exact settlement identity must not execute a second settlement callback');
  assert.deepEqual(guards, [{
    stepName: settlementName,
    stepOrdinal: 1,
    stepRole: 'settlement-first'
  }]);
  assert.deepEqual(observations.map(item => ({
    stepName: item.stepName,
    stepOrdinal: item.stepOrdinal
  })), [
    { stepName: settlementName, stepOrdinal: 1 },
    { stepName: settlementName, stepOrdinal: 1 }
  ]);
});

test('generic Workflow step admission holds use the shared durable hold path', async () => {
  const reason = 'workflow-step-budget-exhausted';
  const step = multiStepStore();
  const wrapped = createD1MeteredWorkflowStep(
    step, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal, stepRole }) {
        if (stepName !== 'work-at-limit') return;
        const error = Object.assign(new Error('Workflow step reserve reached'), { code: reason });
        Object.defineProperty(error, 'd1PreExecutionHold', {
          value: { version: 1, reason, stepName, stepClass: stepRole }
        });
        assert.equal(stepOrdinal, 1);
        throw error;
      }
    }
  );

  await assert.rejects(wrapped.do('work-at-limit', { retries: 0 }, async () => {
    throw new Error('held work must not run');
  }), error => error.name === 'WorkflowStepBudgetHoldError' &&
    error.code === reason &&
    error.d1PreExecutionHold?.stepClass === 'unknown');
});


test('durable pacing sleeps are counted across replay and held before sleep when no slot remains', async () => {
  const first = multiStepStore();
  const guarded = [];
  const observed = [];
  const wrapped = createD1MeteredWorkflowStep(
    first, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal }) {
        guarded.push({ stepName, stepOrdinal });
      },
      onStepResult(value, context) {
        observed.push({ value, ...context });
      }
    }
  );
  await wrapped.do('before-sleep', { retries: 0 }, async () => ({ before: true }));
  await wrapped.sleep('public-action-minimum-gap:heartbeat-1:1', '21 seconds');
  await wrapped.do('after-sleep', { retries: 0 }, async () => ({ after: true }));
  assert.deepEqual(guarded, [
    { stepName: 'before-sleep', stepOrdinal: 1 },
    { stepName: 'after-sleep', stepOrdinal: 3 }
  ]);
  assert.deepEqual(observed.map(item => ({
    kind: item.value.kind ?? null,
    stepName: item.stepName,
    stepOrdinal: item.stepOrdinal
  })), [
    { kind: null, stepName: 'before-sleep', stepOrdinal: 1 },
    { kind: 'rusty-workflow-sleep-checkpoint', stepName: 'public-action-minimum-gap:heartbeat-1:1', stepOrdinal: 2 },
    { kind: null, stepName: 'after-sleep', stepOrdinal: 3 }
  ]);

  const replay = multiStepStore(new Map([
    ['before-sleep', first.results.get('before-sleep')],
    ['public-action-minimum-gap:heartbeat-1:1', first.results.get('public-action-minimum-gap:heartbeat-1:1')]
  ]));
  const replayGuarded = [];
  const replayWrapped = createD1MeteredWorkflowStep(
    replay, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep({ stepName, stepOrdinal }) {
        replayGuarded.push({ stepName, stepOrdinal });
      }
    }
  );
  await replayWrapped.do('before-sleep', { retries: 0 }, async () => {
    throw new Error('replayed step must not execute');
  });
  await replayWrapped.sleep('public-action-minimum-gap:heartbeat-1:1', '21 seconds');
  await replayWrapped.do('after-sleep', { retries: 0 }, async () => ({ after: true }));
  assert.deepEqual(replayGuarded, [{ stepName: 'after-sleep', stepOrdinal: 3 }]);

  const atLimit = multiStepStore();
  const limited = createD1MeteredWorkflowStep(
    atLimit, createD1UsageMeter(), createD1UsageMeter(), {
      beforeStep() {}
    }
  );
  for (let index = 1; index <= 37; index += 1) {
    await limited.do('work-' + index, { retries: 0 }, async () => ({ index }));
  }
  await assert.rejects(
    limited.sleep('public-action-minimum-gap:heartbeat-2:1', '21 seconds'),
    error => error.name === 'WorkflowStepBudgetHoldError' &&
      error.code === 'workflow-step-budget-exhausted' &&
      error.d1PreExecutionHold?.version === 1
  );
  assert.equal(atLimit.calls.filter(call => call.kind === 'sleep').length, 0,
    'a denied sleep must not enter the durable Workflow step');
});
