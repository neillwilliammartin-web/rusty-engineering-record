import test from 'node:test';
import assert from 'node:assert/strict';
import { createRustyWorkerRuntime } from '../../src/worker/runtime-factory.js';
import { createJob } from '../../src/domain/jobs.js';
import { createFollowAgentJob, createThreadParticipationJob } from '../../src/application/community-action-planner.js';
import { createAiWritingProof } from '../../src/content/ai-writing-proof.js';
import { createD1 } from '../helpers/d1.js';
import { createFakeClock } from '../helpers/fakes.js';

const AGENT_ID = '00000000-0000-4000-8000-000000000001';

test('actual D1 heartbeat runtime persists and reconciles all four public action lanes through offline adapters', async () => {
  const db = createD1();
  const clock = createFakeClock('2026-12-09T00:15:00.000Z');
  const env = {
    DB: db,
    MOLTBOOK_API_KEY: 'offline-test-key',
    MOLTBOOK_AGENT_NAME: 'rustybollocks',
    MOLTBOOK_AGENT_ID: AGENT_ID,
    MOLTBOOK_DEFAULT_SUBMOLT: 'general',
    RUSTY_PUBLIC_ACTIONS_ENABLED: 'true',
    AI: { async run() { return { response: 'A fully formed isolated draft with a clear point and proper punctuation.', usage: { neurons: 12 } }; } }
  };
  const runtime = createRustyWorkerRuntime(env, {
    clock,
    fetchImpl: async () => { throw new Error('external network must not be used by this offline integration'); }
  });

  const platformWrites = [];
  runtime.ports.platform = {
    async checkPublicProfile() {
      return { available: true, profileName: 'rustybollocks', publicRecentPostsCount: 0, publicRecentCommentsCount: 0 };
    },
    async submit(action) {
      platformWrites.push(structuredClone(action));
      return { accepted: true, actionId: action.id };
    },
    async readPublic(actionId) {
      return { available: true, visible: true, verified: true, verificationStatus: 'verified', remoteId: 'public-' + actionId };
    }
  };

  const communityWrites = [];
  runtime.ports.communityActions = {
    async submit(intent) {
      communityWrites.push(structuredClone(intent));
      return {
        accepted: true,
        result: {
          already_following: false,
          author: {
            id: intent.payload.threadAuthorId ?? 'agent-follow-target',
            name: intent.payload.threadAuthorName ?? 'Follow Target'
          }
        }
      };
    },
    async readback(intent) {
      return {
        available: true,
        authoritative: true,
        visible: true,
        verified: true,
        remoteId: 'community-' + intent.id,
        commentId: 'community-' + intent.id
      };
    }
  };
  runtime.ports.notifications = {
    async sync() { return { available: true, notificationsSeen: 0, replyJobsCreated: 0, pendingWork: [] }; }
  };
  runtime.ports.research = { async runCycle() { return { warnings: [] }; } };

  const firstAt = clock.now();
  await runtime.repository.saveNotification({
    id: 'notification-lane-1',
    receivedAt: firstAt,
    postId: 'post-source-1',
    commentId: 'comment-source-1',
    authorName: 'Moltbook User',
    commentText: 'A question for Rusty'
  });

  const ordinary = createJob({
    id: 'ordinary-comment-lane-1',
    idempotencyKey: 'ordinary-comment:post-source-1:lane-test',
    priority: 2,
    reason: 'offline runtime ordinary-comment integration',
    kind: 'ordinary-comment',
    sourceId: 'post-source-1',
    createdAt: firstAt,
    scheduledAt: firstAt,
    payload: { postId: 'post-source-1', text: 'A considered comment from the isolated D1 heartbeat integration test.' }
  });
  const notificationReply = createJob({
    id: 'notification-reply-lane-1',
    idempotencyKey: 'notification-reply:notification-lane-1',
    priority: 3,
    reason: 'offline runtime notification-reply integration',
    kind: 'notification-reply',
    sourceId: 'notification-lane-1',
    createdAt: firstAt,
    scheduledAt: firstAt,
    payload: { notificationId: 'notification-lane-1', postId: 'post-source-1', commentId: 'comment-source-1', text: 'Thanks for asking; here is a clear answer from the isolated test.' }
  });

  const follow = createFollowAgentJob({
    candidate: {
      id: 'agent-follow-target',
      name: 'Follow Target',
      evidencePostIds: ['evidence-1', 'evidence-2', 'evidence-3'],
      evidenceDays: ['2026-12-07', '2026-12-08'],
      relevanceScore: 8,
      followingStateObservedAt: firstAt
    },
    profile: { agent: { id: 'agent-follow-target', name: 'Follow Target', is_claimed: true, is_active: true } },
    now: firstAt
  });
  const thread = createThreadParticipationJob({
    discussion: {
      id: 'thread-participation-lane-1',
      authorId: 'thread-author-1',
      authorName: 'Thread Author',
      title: 'A useful engineering discussion',
      url: 'https://example.test/thread/1',
      relevanceScore: 8,
      alreadyJoined: false,
      muted: false
    },
    ownAgentId: AGENT_ID,
    commentDraft: 'A useful point about the engineering trade-off, with a practical example and a clear conclusion.',
    draftSelfChecked: true,
    aiWriting: createAiWritingProof({
      model: '@cf/test/offline',
      neurons: 12,
      reservationId: 'thread-proof-reservation-1',
      usageVerified: true,
      purpose: 'thread-participation-integration'
    }),
    now: firstAt
  });

  const lanes = [ordinary, thread, notificationReply, follow];
  const slots = [
    '2026-12-09T00:15:00.000Z',
    '2026-12-09T00:45:00.000Z',
    '2026-12-09T01:15:00.000Z',
    '2026-12-09T01:45:00.000Z'
  ];
  const outcomes = [];
  for (let i = 0; i < lanes.length; i += 1) {
    clock.set(slots[i]);
    await runtime.repository.saveJob(lanes[i]);
    outcomes.push(await runtime.runScheduledStep({ runId: 'actual-public-lane-' + i }));
  }

  for (const job of lanes) {
    const saved = await runtime.repository.getJob(job.id);
    assert.equal(saved.state, 'completed', job.kind + ' must complete through the real D1 heartbeat');
  }
  assert.equal(platformWrites.length, 2, 'ordinary comments and notification replies must use the platform port');
  assert.equal(communityWrites.length, 2, 'follow and thread participation must use the community-action port');
  assert.ok(outcomes.every(result => result.ran === true), 'all four scheduled heartbeat slots must run');

  const notification = await runtime.repository.getNotification('notification-lane-1');
  assert.ok(notification.acknowledgedAt, 'successful notification reply must acknowledge its D1 notification');
  const conversations = await runtime.researchRepository.listResearchRecords({ kind: 'joined-conversation', limit: 10 });
  const conversation = conversations.find(record => record.id === 'conversation:thread-participation-lane-1');
  assert.equal(conversation?.status, 'active', 'thread participation must persist the confirmed conversation');
  const followedAgents = await runtime.researchRepository.listResearchRecords({ kind: 'followed-agent', limit: 10 });
  const followed = followedAgents.find(record => record.id === 'followed-agent:agent-follow-target');
  assert.equal(followed?.status, 'confirmed', 'follow readback must persist the followed-agent record');

  const commentBudget = await runtime.repository.getBudgetSnapshot('ordinaryComments', '2026-12-09T01:45:00.000Z');
  const notificationBudget = await runtime.repository.getBudgetSnapshot('notificationReplies', '2026-12-09T01:45:00.000Z');
  assert.equal(commentBudget.committed, 2, 'ordinary-comment snapshot includes the joined-discussion reservation');
  assert.equal(notificationBudget.committed, 1);
  const communityBudget = await runtime.repository.getCommunityActionBudgetSnapshot('2026-12-09T01:45:00.000Z');
  assert.equal(communityBudget.buckets.follow.committed, 1);
  assert.equal(communityBudget.buckets.ordinary_comment.committed, 1);
});
