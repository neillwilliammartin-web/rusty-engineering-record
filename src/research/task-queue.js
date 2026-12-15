import { randomUUID } from 'node:crypto';

const OWNER_LANES = new Set(['owner_factory', 'owner_stocks_shares', 'owner_other']);
const TRANSITIONS = Object.freeze({
  queued: new Set(['in_progress', 'held']),
  in_progress: new Set(['completed', 'held']),
  held: new Set(['queued']),
  completed: new Set()
});

export function orderResearchTasks(tasks, { lane, status = 'queued', limit = 100 } = {}) {
  const bounded = Math.max(0, Math.min(500, Math.floor(limit)));
  return (Array.isArray(tasks) ? tasks : [])
    .filter(task => task?.kind === 'research-task' && OWNER_LANES.has(task.lane))
    .filter(task => !lane || task.lane === lane)
    .filter(task => !status || task.status === status)
    .sort((a, b) => (a.priority ?? 3) - (b.priority ?? 3)
      || Date.parse(a.createdAt) - Date.parse(b.createdAt)
      || String(a.id).localeCompare(String(b.id)))
    .slice(0, bounded);
}

export function transitionResearchTask(task, nextStatus, { at, note = '' } = {}) {
  if (!task || task.kind !== 'research-task' || !OWNER_LANES.has(task.lane)) {
    throw new TypeError('an owner research task is required');
  }
  if (!Number.isFinite(Date.parse(at))) throw new TypeError('valid transition time is required');
  if (!TRANSITIONS[task.status]?.has(nextStatus)) throw new Error('invalid-research-task-transition');
  return {
    ...task,
    status: nextStatus,
    updatedAt: new Date(at).toISOString(),
    ...(nextStatus === 'in_progress' ? {} : { claimedBy: null, claimToken: null, claimExpiresAt: null }),
    ...(note.trim() ? { statusNote: note.trim().slice(0, 500) } : {})
  };
}

export async function listResearchTasks(repository, options = {}) {
  if (!repository || typeof repository.listResearchRecords !== 'function') {
    throw new TypeError('research repository is required');
  }
  const records = await repository.listResearchRecords({ kind: 'research-task', limit: 2000 });
  return orderResearchTasks(records, options);
}

export async function updateResearchTask(repository, id, nextStatus, options = {}) {
  if (!repository || typeof repository.listResearchRecords !== 'function'
      || (typeof repository.saveResearchRecord !== 'function'
        && typeof repository.updateClaimedResearchRecord !== 'function')) {
    throw new TypeError('research repository must support listing and saving records');
  }
  const records = await repository.listResearchRecords({ kind: 'research-task', limit: 2000 });
  const current = records.find(task => task.id === id);
  if (!current) throw new Error('research-task-not-found');
  if (current.claimToken) {
    if (options.claimToken !== current.claimToken) throw new Error('research-task-claim-lost');
    if (typeof repository.updateClaimedResearchRecord !== 'function') {
      throw new TypeError('repository must support fenced research-task updates');
    }
    const updated = transitionResearchTask(current, nextStatus, options);
    const saved = await repository.updateClaimedResearchRecord(id, current.claimToken, updated);
    if (!saved) throw new Error('research-task-claim-lost');
    return saved;
  }
  const updated = transitionResearchTask(current, nextStatus, options);
  return repository.saveResearchRecord(updated);
}


// Claims use a repository-level compare-and-swap. Listing is only a hint: the
// atomic repository update decides which worker actually owns the task.
export async function claimNextResearchTask(repository, {
  workerId, at, leaseMs = 5 * 60_000, lane, token = randomUUID()
} = {}) {
  if (!repository || typeof repository.listResearchRecords !== 'function'
      || typeof repository.claimResearchRecord !== 'function') {
    throw new TypeError('repository must support atomic research-task claiming');
  }
  if (typeof workerId !== 'string' || !workerId.trim() || workerId.length > 120) {
    throw new TypeError('valid workerId is required');
  }
  const now = Date.parse(at);
  if (!Number.isFinite(now)) throw new TypeError('valid claim time is required');
  if (!Number.isSafeInteger(leaseMs) || leaseMs < 1000 || leaseMs > 24 * 60 * 60_000) {
    throw new RangeError('claim lease must be between 1 second and 24 hours');
  }
  if (typeof token !== 'string' || !token.trim() || token.length > 160) {
    throw new TypeError('valid claim token is required');
  }
  const records = await repository.listResearchRecords({ kind: 'research-task', limit: 2000 });
  const candidates = orderResearchTasks(records, { lane, status: null, limit: 500 })
    .filter(task => task.status === 'queued'
      || (task.status === 'in_progress' && Number.isFinite(Date.parse(task.claimExpiresAt))
        && Date.parse(task.claimExpiresAt) <= now));
  for (const task of candidates) {
    const claimedAt = new Date(now).toISOString();
    const claimed = {
      ...task,
      status: 'in_progress',
      claimedBy: workerId.trim(),
      claimToken: token,
      claimedAt,
      claimExpiresAt: new Date(now + leaseMs).toISOString(),
      claimAttempts: (task.claimAttempts ?? 0) + 1,
      updatedAt: claimedAt
    };
    const result = await repository.claimResearchRecord(task.id, task.updatedAt, claimed);
    if (result) return result;
  }
  return null;
}
