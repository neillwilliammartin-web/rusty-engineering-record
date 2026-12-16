import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createJsonResearchRepository } from '../../src/research/research-repository.js';
import { runAutonomousResearchCycle } from '../../src/research/research-cycle.js';
import { MAX_CONVERSATION_FOLLOW_UPS } from '../../src/research/conversation-policy.js';



const dayAt = (index, hour = 10, minute = 0) => new Date(Date.parse('2026-11-01T00:00:00.000Z') + index * 86_400_000 + hour * 3_600_000 + minute * 60_000).toISOString();

test('conversation follow-up cap is sourced from the shared comment policy', () => {
  assert.equal(MAX_CONVERSATION_FOLLOW_UPS, 3);
});

test('30-day conversation replay returns to a live thread, retries safely, and stops after three verified follow-ups', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'rusty-conversation-replay-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const repository = createJsonResearchRepository({ filePath: join(dir, 'research.json') });
  const joinedAt = dayAt(0, 9);
  const comments = [{ id: 'pre-join', author_name: 'EarlierAgent', content: 'This was already here before Rusty joined.', created_at: dayAt(0, 8) }];
  await repository.saveResearchRecord({
    id: 'conversation:month-thread', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'month-thread', threadId: 'month-thread', title: 'A month-long discussion',
    joinedAt, createdAt: joinedAt, lastCommentCount: 1, lastCommentIds: ['pre-join'],
    followUpCount: 0, status: 'active', nextCheckAt: dayAt(0, 9, 30)
  });

  const queuedJobs = [];
  const aiAttempts = [];
  let humanReplyNumber = 0;
  let verifiedFollowUps = 0;
  let checked = 0;

  for (let day = 1; day < 30; day += 1) {
    // Add a real human reply every second day to keep the thread alive.
    if (day % 2 === 1) {
      humanReplyNumber += 1;
      comments.push({
        id: `human-${humanReplyNumber}`,
        author_name: `Human${humanReplyNumber}`,
        content: `A new contribution number ${humanReplyNumber} with a different point to discuss.`,
        created_at: dayAt(day, 9)
      });
    }

    const result = await runAutonomousResearchCycle({
      now: dayAt(day), settings: {}, ownAgentName: 'Rusty',
      sources: { async getDiscussionThread(id) {
        assert.equal(id, 'month-thread');
        return { available: true, post: { id, title: 'A month-long discussion', content: 'The original subject.' }, comments: structuredClone(comments) };
      } },
      writing: { async draftComment(input) {
        aiAttempts.push(input);
        // The first attempt is refused by the Neuron budget. It must remain
        // eligible for a later retry without counting the reply twice.
        if (aiAttempts.length === 1) return { accepted: false, reason: 'neuron-budget-reservation-denied' };
        return { accepted: true, text: `Rusty follow-up ${aiAttempts.length}.`, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/openai/gpt-oss-120b', neurons: 12, reservationId: 'test-reservation', usageVerified: true } };
      } },
      repository: { ...repository, async saveJob(job) { queuedJobs.push(job); return job; } }
    });
    checked += result.conversationsChecked;

    if (result.conversationRepliesQueued) {
      const job = queuedJobs.at(-1);
      assert.equal(job.payload.parentCommentId, comments.at(-1).id);
      verifiedFollowUps += 1;
      const record = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
      const ownCommentId = `rusty-${verifiedFollowUps}`;
      comments.push({ id: ownCommentId, author_name: 'Rusty', content: job.payload.commentText, created_at: dayAt(day, 10, 1) });
      await repository.saveResearchRecord({
        ...record,
        status: 'active', pendingReplyJobId: null,
        followUpCount: job.payload.followUpCount,
        ourCommentId: ownCommentId,
        ourCommentText: job.payload.commentText,
        lastCommentCount: comments.length,
        lastCommentIds: comments.map(comment => comment.id),
        createdAt: joinedAt
      });
    }
  }

  const finalRecord = (await repository.listResearchRecords({ kind: 'joined-conversation' }))[0];
  assert.equal(checked, 5);
  assert.equal(aiAttempts.length, 4); // one safely denied, then three accepted
  assert.equal(queuedJobs.length, 3);
  assert.equal(verifiedFollowUps, 3);
  assert.equal(finalRecord.followUpCount, 3);
  assert.equal(finalRecord.pendingReplyJobId ?? null, null);
  assert.equal(finalRecord.newCommentsSinceJoin, 3);
  assert.equal(new Set(queuedJobs.map(job => job.idempotencyKey)).size, 3);
  assert.equal(queuedJobs.some(job => job.payload.parentCommentId === 'pre-join'), false);
  assert.equal(finalRecord.status, 'closed');
  assert.equal(finalRecord.closeReason, 'follow-up-limit-reached');
});
