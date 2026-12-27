import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isD1DailyRowReadLimitError,
  isD1DailyRowWriteLimitError,
  isD1DailyResourceLimitError,
  isD1InvocationQueryLimitError,
  isD1ResourceLimitError,
  getD1DailyResource,
  getD1Resource
} from '../../src/persistence/d1-resource-errors.js';

test('D1 daily row-read exhaustion is detected by its exact provider message', () => {
  const error = new Error("Your account has exceeded D1's free tier daily row read limit. Upgrade to a paid plan or wait until tomorrow.");
  assert.equal(isD1DailyRowReadLimitError(error), true);
  assert.equal(isD1DailyResourceLimitError(error), true);
  assert.equal(getD1DailyResource(error), 'read');
});

test('D1 daily row-write exhaustion has its own exact detection', () => {
  const error = new Error("Your account has exceeded D1's free tier daily row write limit. Upgrade to a paid plan or wait until tomorrow.");
  assert.equal(isD1DailyRowWriteLimitError(error), true);
  assert.equal(isD1DailyResourceLimitError(error), true);
  assert.equal(getD1DailyResource(error), 'write');
});

test('D1 daily limit messages are detected through nested causes', () => {
  const wrappedRead = new Error('repository operation failed', {
    cause: new Error('D1 adapter failed', {
      cause: "Your account has exceeded D1's free tier daily row read limit."
    })
  });
  const wrappedWrite = new Error('repository operation failed', {
    cause: new Error('D1 adapter failed', {
      cause: "Your account has exceeded D1's free tier daily row write limit."
    })
  });
  assert.equal(isD1DailyRowReadLimitError(wrappedRead), true);
  assert.equal(isD1DailyRowWriteLimitError(wrappedWrite), true);
});

test('D1 per-invocation query ceiling is treated as a resource limit by fail-closed paths', () => {
  const error = new Error('Too many API requests by single Worker invocation');
  assert.equal(isD1InvocationQueryLimitError(error), true);
  assert.equal(isD1ResourceLimitError(error), true);
  assert.equal(isD1DailyResourceLimitError(error), true, 'legacy fail-closed predicate must include the invocation ceiling');
  assert.equal(getD1Resource(error), 'query');
  assert.equal(getD1DailyResource(error), null, 'daily row allowance remains a separate category');
});

test('generic D1 error 7500 is not mistaken for daily allowance exhaustion', () => {
  assert.equal(isD1DailyRowReadLimitError({ code: 7500 }), false);
  assert.equal(isD1DailyRowWriteLimitError({ code: 7500 }), false);
  assert.equal(isD1DailyResourceLimitError({ code: 7500 }), false);
  assert.equal(isD1DailyResourceLimitError(new Error('D1_ERROR: Network connection lost.', { cause: { code: 7500 } })), false);
});

test('unrelated failures and circular cause chains are not mistaken for D1 exhaustion', () => {
  assert.equal(isD1DailyResourceLimitError(new Error('Moltbook connection failed')), false);
  const circular = new Error('ordinary storage error');
  circular.cause = circular;
  assert.equal(isD1DailyResourceLimitError(circular), false);
});
