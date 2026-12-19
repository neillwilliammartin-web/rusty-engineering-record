import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1 } from '../helpers/d1.js';
import { createD1ResearchRepository } from '../../src/research/d1-research-repository.js';

test('D1 returns compact discovery history projections without changing the 2,000-record windows', async () => {
  const db = createD1();
  const repository = createD1ResearchRepository(db);
  const now = Date.parse('2026-12-19T23:00:00.000Z');

  for (let index = 0; index < 2005; index += 1) {
    await repository.saveResearchRecord({
      id: 'joined-discussion-' + String(index).padStart(4, '0'),
      kind: 'joined-discussion',
      lane: 'moltbook',
      subjectId: 'joined-thread-' + index,
      createdAt: new Date(now - index * 1000).toISOString()
    });
  }

  const conversationRecords = [
    { id: 'conversation-a', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'subject-a', threadId: 'thread-a', submolt: 'agents', joinedAt: '2026-12-19T21:00:00.000Z', createdAt: '2026-12-19T21:00:00.000Z' },
    { id: 'conversation-b', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'subject-b', submolt: 'security', joinedAt: '2026-12-19T20:00:00.000Z', createdAt: '2026-12-19T20:00:00.000Z' },
    { id: 'conversation-c', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'subject-c', threadId: 'thread-c', submolt: 'memory', joinedAt: '2026-12-19T19:00:00.000Z', createdAt: '2026-12-19T19:00:00.000Z' }
  ];
  for (const record of conversationRecords) await repository.saveResearchRecord(record);

  for (const [index, subjectId] of ['muted-a', 'muted-b', 'muted-c'].entries()) {
    await repository.saveResearchRecord({
      id: 'muted-' + index, kind: 'muted-discussion', lane: 'moltbook',
      subjectId, createdAt: new Date(now - index * 1000).toISOString()
    });
  }

  const candidateRecords = [
    { id: 'candidate-a', kind: 'discussion-candidate', lane: 'moltbook', subjectId: 'candidate-thread-a', status: 'join-queued', submolt: 'agents', joinDraftedAt: '2026-12-19T21:00:00.000Z', createdAt: '2026-12-19T21:00:00.000Z' },
    { id: 'candidate-b', kind: 'discussion-candidate', lane: 'moltbook', subjectId: 'candidate-thread-b', status: 'ai-skipped', lastDraftReason: 'writing-quality-rejected', draftQaAttemptCount: 1, draftAttemptCount: 1, draftPromptVersion: 'old-prompt', terminalSkip: false, skipUntil: '2026-12-20T00:00:00.000Z', lastDraftAttemptAt: '2026-12-19T21:30:00.000Z', draftQaFeedback: { reasons: ['writing-quality-rejected'] }, firstDiscoveredAt: '2026-12-19T18:00:00.000Z', submolt: 'security', createdAt: '2026-12-19T20:30:00.000Z' },
    { id: 'candidate-c', kind: 'discussion-candidate', lane: 'moltbook', subjectId: 'candidate-thread-c', status: 'ai-deferred', draftQaAttemptCount: 0, draftAttemptCount: 1, nextAttemptAt: '2026-12-19T23:30:00.000Z', lastDraftAttemptAt: '2026-12-19T20:00:00.000Z', submolt: 'memory', createdAt: '2026-12-19T20:00:00.000Z' },
    { id: 'candidate-d', kind: 'discussion-candidate', lane: 'moltbook', subjectId: 'candidate-thread-d', status: 'completed', createdAt: '2026-12-19T19:30:00.000Z' },
    { id: 'candidate-e', kind: 'discussion-candidate', lane: 'moltbook', subjectId: 'candidate-thread-e', status: 'completed', terminalSkip: true, createdAt: '2026-12-19T19:29:30.000Z' },
    { id: 'candidate-f', kind: 'discussion-candidate', lane: 'moltbook', subjectId: 'candidate-thread-f', status: 'completed', terminalSkip: 1, createdAt: '2026-12-19T19:29:15.000Z' }
  ];
  for (const record of candidateRecords) await repository.saveResearchRecord(record);
  for (let index = 0; index < 1997; index += 1) {
    await repository.saveResearchRecord({
      id: 'candidate-completed-' + String(index).padStart(4, '0'),
      kind: 'discussion-candidate',
      lane: 'moltbook',
      subjectId: 'completed-thread-' + index,
      status: 'completed',
      createdAt: new Date(now - (index + 1) * 1000).toISOString()
    });
  }

  for (let index = 0; index < 5; index += 1) {
    await repository.saveResearchRecord({
      id: 'candidate-older-' + index, kind: 'discussion-candidate', lane: 'moltbook',
      subjectId: 'older-ai-skipped-' + index, status: 'ai-skipped',
      lastDraftReason: 'writing-quality-rejected', draftQaAttemptCount: 1,
      createdAt: new Date(now - (10_000_000 + index) * 1000).toISOString()
    });
  }

  const context = await repository.listDiscussionDiscoveryContext({ limit: 2000 });
  assert.equal(context.joinedDiscussionIds.length, 2000);
  assert.equal(context.joinedDiscussionIds[0], 'joined-thread-0');
  assert.equal(context.joinedDiscussionIds.includes('joined-thread-2000'), false);
  assert.deepEqual(context.conversations, [
    { threadId: 'thread-a', subjectId: 'subject-a', submolt: 'agents', joinedAt: '2026-12-19T21:00:00.000Z', createdAt: '2026-12-19T21:00:00.000Z' },
    { threadId: null, subjectId: 'subject-b', submolt: 'security', joinedAt: '2026-12-19T20:00:00.000Z', createdAt: '2026-12-19T20:00:00.000Z' },
    { threadId: 'thread-c', subjectId: 'subject-c', submolt: 'memory', joinedAt: '2026-12-19T19:00:00.000Z', createdAt: '2026-12-19T19:00:00.000Z' }
  ]);
  assert.deepEqual(context.mutedDiscussionIds, ['muted-a', 'muted-b', 'muted-c']);
  assert.deepEqual(context.candidates.map(item => item.subjectId), [
    'candidate-thread-a', 'candidate-thread-b', 'candidate-thread-c', 'candidate-thread-e'
  ]);
  assert.equal(context.candidates[0].terminalSkip, false);
  assert.equal(context.candidates[1].draftQaAttemptCount, 1);
  assert.deepEqual(context.candidates[1].draftQaFeedback, { reasons: ['writing-quality-rejected'] });
  assert.equal(context.candidates[1].firstDiscoveredAt, '2026-12-19T18:00:00.000Z');
  assert.equal(context.candidates[2].nextAttemptAt, '2026-12-19T23:30:00.000Z');
  assert.equal(context.candidates[3].terminalSkip, true);
  assert.equal(context.candidates.some(item => item.subjectId === 'candidate-thread-f'), false,
    'numeric 1 must not be treated as the strict boolean true used by the existing policy');
  assert.equal(context.candidates.some(item => item.subjectId.startsWith('older-ai-skipped-')), false,
    'candidate filtering must happen after applying the original newest-2,000 window');
});