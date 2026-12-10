import test from 'node:test';
import assert from 'node:assert/strict';
import { claimNextResearchTask, listResearchTasks, orderResearchTasks, transitionResearchTask, updateResearchTask } from '../../src/research/task-queue.js';

const task = (id, lane, priority, createdAt, status = 'queued') => ({
  id, kind: 'research-task', lane, priority, createdAt, status
});

test('research task queue keeps owner lanes separate and sorts priority then age', () => {
  const tasks = [
    task('later-low', 'owner_factory', 3, '2026-12-07T10:00:00Z'),
    task('stocks-high', 'owner_stocks_shares', 1, '2026-12-07T11:00:00Z'),
    task('factory-high-new', 'owner_factory', 1, '2026-12-07T12:00:00Z'),
    task('factory-high-old', 'owner_factory', 1, '2026-12-07T09:00:00Z'),
    task('rusty-self', 'rusty_self', 1, '2026-12-07T08:00:00Z')
  ];
  assert.deepEqual(orderResearchTasks(tasks).map(item => item.id), [
    'factory-high-old', 'stocks-high', 'factory-high-new', 'later-low'
  ]);
  assert.deepEqual(orderResearchTasks(tasks, { lane: 'owner_factory' }).map(item => item.id), [
    'factory-high-old', 'factory-high-new', 'later-low'
  ]);
});

test('research task lifecycle permits safe queue, work, hold and completion transitions', () => {
  const queued = task('factory-1', 'owner_factory', 2, '2026-12-07T09:00:00Z');
  const started = transitionResearchTask(queued, 'in_progress', { at: '2026-12-07T10:00:00Z' });
  assert.equal(started.status, 'in_progress');
  const held = transitionResearchTask(started, 'held', { at: '2026-12-07T10:05:00Z', note: 'Waiting for better source evidence' });
  assert.equal(held.statusNote, 'Waiting for better source evidence');
  const resumed = transitionResearchTask(held, 'queued', { at: '2026-12-07T11:00:00Z' });
  const working = transitionResearchTask(resumed, 'in_progress', { at: '2026-12-07T11:01:00Z' });
  const completed = transitionResearchTask(working, 'completed', { at: '2026-12-07T11:30:00Z' });
  assert.equal(completed.status, 'completed');
  assert.throws(() => transitionResearchTask(completed, 'queued', { at: '2026-12-07T12:00:00Z' }), /invalid-research-task-transition/);
  assert.throws(() => transitionResearchTask(queued, 'completed', { at: '2026-12-07T12:00:00Z' }), /invalid-research-task-transition/);
});

test('research task transitions reject Rusty-self and invalid timestamps', () => {
  assert.throws(() => transitionResearchTask(task('self', 'rusty_self', 1, '2026-12-07T09:00:00Z'), 'in_progress', { at: '2026-12-07T10:00:00Z' }), /owner research task/);
  assert.throws(() => transitionResearchTask(task('factory', 'owner_factory', 1, '2026-12-07T09:00:00Z'), 'in_progress', { at: 'bad-time' }), /valid transition time/);
});


test('research task helpers list and save lifecycle changes through the repository', async () => {
  const records = [task('factory-queue', 'owner_factory', 2, '2026-12-07T09:00:00Z')];
  const repository = {
    async listResearchRecords({ kind }) { return records.filter(record => record.kind === kind); },
    async saveResearchRecord(record) {
      const index = records.findIndex(item => item.id === record.id);
      if (index < 0) records.push(record); else records[index] = record;
      return record;
    }
  };
  assert.deepEqual((await listResearchTasks(repository)).map(item => item.id), ['factory-queue']);
  const started = await updateResearchTask(repository, 'factory-queue', 'in_progress', { at: '2026-12-07T10:00:00Z' });
  assert.equal(started.status, 'in_progress');
  assert.deepEqual(await listResearchTasks(repository), []);
  const completed = await updateResearchTask(repository, 'factory-queue', 'completed', { at: '2026-12-07T10:30:00Z' });
  assert.equal(completed.status, 'completed');
  await assert.rejects(updateResearchTask(null, 'factory-queue', 'queued'), /research repository/);
});


function atomicTaskRepo(initial) {
  const records = new Map(initial.map(item => [item.id, structuredClone(item)]));
  return {
    async listResearchRecords({ kind } = {}) {
      return [...records.values()].filter(item => !kind || item.kind === kind).map(item => structuredClone(item));
    },
    async claimResearchRecord(id, expectedUpdatedAt, claimedRecord) {
      const current = records.get(id);
      if (!current || current.kind !== 'research-task' || current.updatedAt !== expectedUpdatedAt) return null;
      const saved = { ...structuredClone(claimedRecord), updatedAt: claimedRecord.updatedAt };
      records.set(id, saved);
      return structuredClone(saved);
    },
    async updateClaimedResearchRecord(id, token, updatedRecord) {
      const current = records.get(id);
      if (!current || current.status !== 'in_progress' || current.claimToken !== token
          || Date.parse(current.claimExpiresAt) <= Date.parse(updatedRecord.updatedAt)) return null;
      records.set(id, structuredClone(updatedRecord));
      return structuredClone(updatedRecord);
    },
    get(id) { return structuredClone(records.get(id)); }
  };
}

test('two workers racing for one task can produce only one valid claim', async () => {
  const queued = { ...task('shared-task', 'owner_factory', 1, '2026-12-07T08:00:00Z'), updatedAt: '2026-12-07T08:00:00Z' };
  const repo = atomicTaskRepo([queued]);
  const [first, second] = await Promise.all([
    claimNextResearchTask(repo, { workerId: 'worker-a', at: '2026-12-07T10:00:00Z', token: 'lease-a' }),
    claimNextResearchTask(repo, { workerId: 'worker-b', at: '2026-12-07T10:00:00Z', token: 'lease-b' })
  ]);
  assert.equal([first, second].filter(Boolean).length, 1);
  assert.equal(repo.get('shared-task').status, 'in_progress');
  assert.ok(['worker-a', 'worker-b'].includes(repo.get('shared-task').claimedBy));
  assert.equal(repo.get('shared-task').claimAttempts, 1);
});

test('an active claim cannot be stolen, but an expired claim can be recovered', async () => {
  const active = {
    ...task('leased-task', 'owner_factory', 1, '2026-12-07T08:00:00Z', 'in_progress'),
    updatedAt: '2026-12-07T09:00:00Z',
    claimedBy: 'worker-a',
    claimToken: 'lease-a',
    claimExpiresAt: '2026-12-07T10:10:00Z',
    claimAttempts: 1
  };
  const repo = atomicTaskRepo([active]);
  assert.equal(await claimNextResearchTask(repo, {
    workerId: 'worker-b', at: '2026-12-07T10:00:00Z', token: 'lease-b'
  }), null);
  const recovered = await claimNextResearchTask(repo, {
    workerId: 'worker-b', at: '2026-12-07T10:11:00Z', token: 'lease-b'
  });
  assert.equal(recovered.claimedBy, 'worker-b');
  assert.equal(recovered.claimAttempts, 2);
  assert.equal(recovered.claimToken, 'lease-b');
});

test('task claiming refuses repositories without an atomic claim operation', async () => {
  await assert.rejects(
    claimNextResearchTask({ listResearchRecords: async () => [] }, {
      workerId: 'worker-a', at: '2026-12-07T10:00:00Z'
    }),
    /atomic research-task claiming/
  );
});


test('an expired worker cannot complete a task after another worker has reclaimed it', async () => {
  const queued = { ...task('fenced-task', 'owner_factory', 1, '2026-12-07T08:00:00Z'), updatedAt: '2026-12-07T08:00:00Z' };
  const repo = atomicTaskRepo([queued]);
  await claimNextResearchTask(repo, {
    workerId: 'worker-a', at: '2026-12-07T10:00:00Z', leaseMs: 1000, token: 'old-token'
  });
  const replacement = await claimNextResearchTask(repo, {
    workerId: 'worker-b', at: '2026-12-07T10:00:02Z', token: 'new-token'
  });
  assert.equal(replacement.claimedBy, 'worker-b');
  await assert.rejects(
    updateResearchTask(repo, 'fenced-task', 'completed', {
      at: '2026-12-07T10:00:03Z', claimToken: 'old-token'
    }),
    /research-task-claim-lost/
  );
  const completed = await updateResearchTask(repo, 'fenced-task', 'completed', {
    at: '2026-12-07T10:00:04Z', claimToken: 'new-token'
  });
  assert.equal(completed.status, 'completed');
  assert.equal(completed.claimToken, null);
});


test('a worker cannot complete a task after its claim expires, even before takeover', async () => {
  const queued = { ...task('expired-task', 'owner_factory', 1, '2026-12-07T08:00:00Z'), updatedAt: '2026-12-07T08:00:00Z' };
  const repo = atomicTaskRepo([queued]);
  const claim = await claimNextResearchTask(repo, {
    workerId: 'worker-a', at: '2026-12-07T10:00:00Z', leaseMs: 1000, token: 'short-lease'
  });
  assert.equal(claim.claimedBy, 'worker-a');
  await assert.rejects(
    updateResearchTask(repo, 'expired-task', 'completed', {
      at: '2026-12-07T10:00:01Z', claimToken: 'short-lease'
    }),
    /research-task-claim-lost/
  );
});
