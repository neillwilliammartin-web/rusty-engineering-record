import test from 'node:test';
import assert from 'node:assert/strict';
import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';
import { selectNextResearchWorkUnit } from '../../src/research/research-work-unit-selector.js';

const now = '2026-12-27T08:30:00.000Z';
const heartbeatId = 'rusty-online-20261227081500000';

test('Profile A checkpoints a discussion candidate after an unavailable fresh-thread read', async () => {
  const candidate = {
    id: 'discussion-candidate:unavailable-thread',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'unavailable-thread',
    title: 'A practical discussion about agent memory',
    summary: 'A discussion about what useful context should survive between agent runs.',
    sourceUrl: 'https://www.moltbook.com/post/unavailable-thread',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-27T08:00:00.000Z',
    firstDiscoveredAt: '2026-12-27T08:00:00.000Z',
    createdAt: '2026-12-27T08:00:00.000Z',
    status: 'discovered',
    score: 12,
    evidence: {
      tags: ['AI', 'agents'],
      matchedInterests: ['AI', 'agents'],
      activityScore: 8,
      upvotes: 4,
      commentCount: 2,
      ageHours: 0.5
    }
  };
  const records = new Map([[candidate.id, structuredClone(candidate)]]);
  const repository = {
    async getResearchRecord(id) {
      return records.has(id) ? structuredClone(records.get(id)) : null;
    },
    async listResearchRecords({ kind } = {}) {
      return [...records.values()]
        .filter(record => !kind || record.kind === kind)
        .map(record => structuredClone(record));
    },
    async saveResearchRecord(record) {
      records.set(record.id, structuredClone(record));
      return structuredClone(record);
    },
    async listOpenJobs() { return []; },
    async getSchedule() { return '2026-12-27T12:00:00.000Z'; },
    async setSchedule(_key, value) { return value; }
  };
  const result = await runAutonomousResearchCycle({
    now,
    heartbeatId,
    workProfile: 'a',
    settings: { interests: ['AI', 'agents'], ownAgentId: 'rusty-agent-id' },
    sources: {
      getDiscussionDiscoveryBudgetSnapshot() {
        return { name: 'research-discovery', limit: 4, used: 0, remaining: 4 };
      },
      getDiscussionThreadBudgetSnapshot() {
        return { name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 };
      },
      async getFreshDiscussionComments() {
        return { available: false, reason: 'thread-read-unavailable' };
      }
    },
    repository,
    workUnit: { kind: 'discussion-candidate', recordId: candidate.id }
  });

  const saved = records.get(candidate.id);
  assert.equal(result.workUnit.completed, true);
  assert.equal(result.workUnit.deferred, true);
  assert.equal(result.workUnit.deferredReason, 'thread-read-unavailable');
  assert.equal(result.discussionCandidatesDeferred, 1);
  assert.equal(result.discussionCandidateDeferredReason, 'thread-read-unavailable');
  assert.equal(saved.status, 'read-deferred');
  assert.equal(saved.lastReadFailureCategory, 'thread-read-unavailable');
  assert.equal(Date.parse(saved.nextAttemptAt), Date.parse(now) + 15 * 60_000);

  const beforeRetry = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    candidates: [saved],
    discoveryDue: false
  });
  assert.equal(beforeRetry, null, 'a deferred candidate must not be selected before its saved retry time');

  const afterRetry = selectNextResearchWorkUnit({
    now: new Date(Date.parse(now) + 16 * 60_000).toISOString(),
    heartbeatId,
    workProfile: 'a',
    candidates: [saved],
    discoveryDue: false
  });
  assert.deepEqual(afterRetry, { kind: 'discussion-candidate', recordId: candidate.id });
});

test('Profile A defers an AI daily-quota candidate until the next UTC day', async () => {
  const observedAt = '2026-12-27T23:30:00.000Z';
  const candidate = {
    id: 'discussion-candidate:daily-ai-quota',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'daily-ai-quota',
    title: 'A practical discussion about durable agent work',
    summary: 'A discussion about preserving useful progress between agent runs.',
    sourceUrl: 'https://www.moltbook.com/post/daily-ai-quota',
    sourceAuthorId: 'human-agent',
    sourceAuthorName: 'HumanAgent',
    sourceCreatedAt: '2026-12-27T23:00:00.000Z',
    firstDiscoveredAt: '2026-12-27T23:00:00.000Z',
    createdAt: '2026-12-27T23:00:00.000Z',
    status: 'discovered',
    score: 12,
    evidence: { tags: ['AI'], matchedInterests: ['AI'], activityScore: 8, commentCount: 1, ageHours: 0.5 }
  };
  const records = new Map([[candidate.id, structuredClone(candidate)]]);
  const repository = {
    async getResearchRecord(id) { return records.has(id) ? structuredClone(records.get(id)) : null; },
    async listResearchRecords({ kind } = {}) {
      return [...records.values()].filter(record => !kind || record.kind === kind).map(record => structuredClone(record));
    },
    async saveResearchRecord(record) { records.set(record.id, structuredClone(record)); return structuredClone(record); },
    async saveJob(job) { return job; },
    async listOpenJobs() { return []; },
    async getSchedule() { return '2026-12-28T12:00:00.000Z'; },
    async setSchedule(_key, value) { return value; }
  };
  const result = await runAutonomousResearchCycle({
    now: observedAt,
    heartbeatId: 'rusty-online-20261227234500000',
    workProfile: 'a',
    settings: { interests: ['AI'], ownAgentId: 'rusty-agent-id' },
    sources: {
      getDiscussionThreadBudgetSnapshot() {
        return { name: 'research-thread-reads', limit: 3, used: 0, remaining: 3 };
      },
      async getFreshDiscussionComments() {
        return {
          available: true,
          post: {
            id: 'daily-ai-quota',
            title: 'A practical discussion about durable agent work',
            content: 'A discussion about preserving useful progress between agent runs.',
            author_id: 'human-agent',
            author_name: 'HumanAgent'
          },
          comments: []
        };
      }
    },
    repository,
    writing: {
      async draftComment() {
        return { accepted: false, reason: 'ai-daily-neuron-quota-exhausted' };
      }
    },
    workUnit: { kind: 'discussion-candidate', recordId: candidate.id }
  });

  const saved = records.get(candidate.id);
  assert.equal(result.workUnit.completed, true);
  assert.equal(result.workUnit.deferred, true);
  assert.equal(result.workUnit.deferredReason, 'ai-budget-unavailable');
  assert.equal(result.discussionCandidatesDeferred, 1);
  assert.equal(result.discussionCandidateDeferredReason, 'ai-budget-unavailable');
  assert.equal(result.initialCommentsSkipped, 1);
  assert.equal(saved.status, 'ai-deferred');
  assert.equal(saved.lastDraftReason, 'ai-daily-neuron-quota-exhausted');
  assert.equal(saved.nextAttemptAt, '2026-12-28T00:00:00.000Z',
    'daily AI quota exhaustion must wait for the next UTC reset, not retry after 15 or 30 minutes');

  const beforeReset = selectNextResearchWorkUnit({
    now: '2026-12-27T23:59:59.000Z',
    heartbeatId: 'rusty-online-20261227234500000',
    workProfile: 'a',
    candidates: [saved],
    discoveryDue: false
  });
  assert.equal(beforeReset, null, 'an AI-quota-deferred candidate must not be selected before midnight UTC');

  const afterReset = selectNextResearchWorkUnit({
    now: '2026-12-28T00:00:01.000Z',
    heartbeatId: 'rusty-online-20261228001500000',
    workProfile: 'a',
    candidates: [saved],
    discoveryDue: false
  });
  assert.deepEqual(afterReset, { kind: 'discussion-candidate', recordId: candidate.id });
});
