import test from 'node:test';
import assert from 'node:assert/strict';
import * as priority from '../../src/application/priority.js';

test('sorts the seven work priorities and preserves order for ties', () => {
  assert.equal(typeof priority.sortWorkByPriority, 'function');
  const jobs = [
    { id: 'n', priority: 3 }, { id: 'c1', priority: 2 },
    { id: 'p', priority: 1 }, { id: 'c2', priority: 2 },
    { id: 'd', priority: 4 }, { id: 'v', priority: 5 },
    { id: 'r', priority: 6 }, { id: 'pr', priority: 7 }
  ];
  assert.deepEqual(priority.sortWorkByPriority(jobs).map((job) => job.id), ['p', 'c1', 'c2', 'n', 'd', 'v', 'r', 'pr']);
  assert.throws(() => priority.sortWorkByPriority(null), /array/i);
  assert.throws(() => priority.sortWorkByPriority([{ id: 'bad', priority: 9 }]), /priority/i);
});
