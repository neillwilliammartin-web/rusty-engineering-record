import test from 'node:test';
import assert from 'node:assert/strict';
import { isD1DailyRowReadLimitError } from '../../src/persistence/d1-resource-errors.js';

test('D1 daily row-read exhaustion is detected by code or exact provider message', () => {
  assert.equal(isD1DailyRowReadLimitError({ code: 7500 }), true);
  assert.equal(isD1DailyRowReadLimitError(new Error("Your account has exceeded D1's free tier daily row read limit.")), true);
});

test('D1 daily row-read exhaustion is detected through nested causes', () => {
  const wrapped = new Error('repository operation failed', {
    cause: new Error('D1 adapter failed', { cause: { code: 7500 } })
  });
  assert.equal(isD1DailyRowReadLimitError(wrapped), true);
  assert.equal(isD1DailyRowReadLimitError(new Error('wrapper', {
    cause: "Your account has exceeded D1's free tier daily row read limit."
  })), true);
});

test('unrelated failures and circular cause chains are not mistaken for D1 exhaustion', () => {
  assert.equal(isD1DailyRowReadLimitError(new Error('Moltbook connection failed')), false);
  const circular = new Error('ordinary storage error');
  circular.cause = circular;
  assert.equal(isD1DailyRowReadLimitError(circular), false);
});
