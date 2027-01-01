import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createFollowAgentJob,
  createThreadParticipationJob,
  createOrdinaryCommentJob,
  planCommunityActionJobs,
  planCommunityActionJobsFromRepository,
  createCommunityPublicActionIntent,
  resolveCommunityPublicAction
} from '../../src/application/community-action-planner.js';

const now = '2026-12-07T12:00:00Z';
const validCommentEditorialReview = Object.freeze({
  passed: true, tier: 'bronze', total: 6,
  scores: Object.freeze({ originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 })
});
const candidate = (id = 'agent-1') => ({
  id,
  name: 'AgentOne',
  relevanceScore: 9,
  evidencePostIds: ['p1', 'p2', 'p3'],
  evidenceDays: ['2026-12-05', '2026-12-07'],
  eligibilityObservedAt: '2026-12-07T11:00:00Z'
});
const profile = { agent: { id: 'agent-1', name: 'AgentOne', is_claimed: true, is_active: true } };
const discussion = (id = 'thread-1') => ({ id, authorId: 'other-agent', relevanceScore: 5.2, draftSelfChecked: true, submolt: 'technology', createdAt: '2026-12-07T10:00:00Z' });

test('follow job requires repeated relevant evidence and a matching active claimed profile', () => {
  const job = createFollowAgentJob({ ownerProfile: 'a', candidate: candidate(), profile, now });
  assert.equal(job.kind, 'follow-agent');
  assert.equal(job.idempotencyKey, 'follow-agent:agent-1');
  assert.equal(job.payload.agentName, 'AgentOne');
  assert.equal(job.payload.budgetClass, 'follow-action');
  assert.equal(job.payload.eligibilityObservedAt, '2026-12-07T11:00:00.000Z');
  assert.deepEqual(job.payload.evidencePostIds, ['p1', 'p2', 'p3']);
  assert.equal(Object.isFrozen(job.payload.evidencePostIds), true);
});

test('follow job rejects an unclaimed, mismatched, weak or thinly evidenced agent', () => {
  assert.throws(() => createFollowAgentJob({ ownerProfile: 'a', candidate: candidate(), profile: { agent: { name: 'AgentOne', is_claimed: false } }, now }), /claimed and active/u);
  assert.throws(() => createFollowAgentJob({ ownerProfile: 'a', candidate: candidate(), profile: { agent: { name: 'Other', is_claimed: true } }, now }), /claimed and active/u);
  assert.throws(() => createFollowAgentJob({ ownerProfile: 'a', candidate: { ...candidate(), evidencePostIds: ['p1'] }, profile, now }), /three distinct posts/u);
  assert.throws(() => createFollowAgentJob({ ownerProfile: 'a', candidate: { ...candidate(), relevanceScore: 2 }, profile, now }), /relevance threshold/u);
  assert.throws(() => createFollowAgentJob({ ownerProfile: 'a', candidate: { ...candidate(), eligibilityObservedAt: undefined }, profile, now }), /fresh candidate eligibility evidence/u);
  assert.throws(() => createFollowAgentJob({ ownerProfile: 'a', candidate: { ...candidate(), eligibilityObservedAt: '2026-12-07T05:59:59Z' }, profile, now }), /fresh candidate eligibility evidence/u);
});

test('thread participation preserves submolt names from object-shaped feed metadata', () => {
  const job = createThreadParticipationJob({
    discussion: { ...discussion(), submolt: { name: 'agentic-commerce' } },
    ownAgentId: 'my-agent',
    ownerProfile: 'a',
    commentDraft: 'A useful reply.',
    commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true,
    aiWriting: {
      provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it',
      neurons: 12, reservationId: 'test-reservation', usageVerified: true
    },
    now
  });
  assert.equal(job.payload.submolt, 'agentic-commerce');
  assert.equal(job.payload.sourceCreatedAt, '2026-12-07T10:00:00.000Z');
});

test('thread participation needs a self-checked relevant draft and avoids own, joined or muted threads', () => {
  const source = discussion();
  const job = createThreadParticipationJob({ discussion: source, ownAgentId: 'my-agent', ownerProfile: 'a', commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview, draftSelfChecked: true, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true }, now });
  assert.equal(job.kind, 'thread-participation');
  assert.equal(job.idempotencyKey, 'thread-participation:thread-1');
  assert.equal(job.payload.budgetClass, 'ordinary-comment');
  assert.equal(job.payload.ownerProfile, 'a');
  assert.equal(job.payload.threadAuthorId, source.authorId);
  assert.throws(() => createThreadParticipationJob({ discussion: source, ownAgentId: 'my-agent', ownerProfile: 'c', commentDraft: 'Reply', commentDraftEditorialReview: validCommentEditorialReview, draftSelfChecked: true, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true }, now }), /owning profile/u);
  assert.equal(job.payload.commentText, 'A useful reply.');
  assert.equal(job.payload.submolt, 'technology');
  assert.throws(() => createThreadParticipationJob({ discussion: discussion(), ownerProfile: 'a', commentDraft: 'Reply', draftSelfChecked: false, now }), /self-checks/u);
  assert.throws(() => createThreadParticipationJob({ discussion: { ...discussion(), authorId: 'my-agent' }, ownAgentId: 'my-agent', ownerProfile: 'a', commentDraft: 'Reply', draftSelfChecked: true, now }), /own thread/u);
  assert.throws(() => createThreadParticipationJob({ discussion: { ...discussion(), muted: true }, ownerProfile: 'a', commentDraft: 'Reply', draftSelfChecked: true, now }), /muted/u);
});

test('ordinary comment jobs are created only from fresh global-feed candidates with complete writing evidence', () => {
  const aiWriting = {
    provider: 'cloudflare-workers-ai',
    model: '@cf/google/gemma-4-26b-a4b-it',
    neurons: 12,
    reservationId: 'ordinary-comment-reservation',
    usageVerified: true
  };
  const source = {
    ...discussion('global-post-1'),
    ordinaryCommentCandidate: true,
    communitySource: false,
    communityPrompt: false,
    alreadyJoined: false,
    muted: false,
    sourceCreatedAt: '2026-12-07T11:30:00Z',
    title: 'A global discussion',
    url: 'https://www.moltbook.com/post/global-post-1'
  };
  const job = createOrdinaryCommentJob({
    discussion: source, ownAgentId: 'my-agent', ownerProfile: 'a',
    commentDraft: 'A precise and useful reply.',
    commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  });
  assert.equal(job.kind, 'ordinary-comment');
  assert.equal(job.id, 'ordinary-comment-global-post-1');
  assert.equal(job.idempotencyKey, 'ordinary-comment:global-post-1');
  assert.equal(job.sourceId, 'global-post-1');
  assert.equal(job.payload.postId, 'global-post-1');
  assert.equal(job.payload.text, 'A precise and useful reply.');
  assert.equal(job.payload.budgetClass, 'ordinary-comment');
  assert.equal(job.payload.sourceCreatedAt, '2026-12-07T11:30:00.000Z');
  assert.equal(job.payload.aiWriting.model, '@cf/google/gemma-4-26b-a4b-it');
  assert.equal(job.payload.commentDraftEditorialReview.passed, true);

  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, communitySource: true }, ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /global-feed candidate/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, communityPrompt: true }, ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /global-feed candidate/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, authorId: 'my-agent' }, ownAgentId: 'my-agent', ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /own post/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, alreadyJoined: true }, ownAgentId: 'my-agent', ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /joined and muted history/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, sourceCreatedAt: '2026-12-03T00:00:00Z' }, ownAgentId: 'my-agent', ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /fresh source post timestamp/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: source, ownAgentId: 'my-agent', ownerProfile: 'a', commentDraft: 'A useful reply.',
    commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: false, aiWriting, now
  }), /self-checks/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: source, ownAgentId: 'my-agent', ownerProfile: 'a', commentDraft: 'A useful reply.',
    commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting: null, now
  }), /AI-writing proof/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: source, ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /ownAgentId/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: source, ownAgentId: 'my-agent', ownerProfile: null,
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /owning profile/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, authorId: null }, ownAgentId: 'my-agent', ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /discussion\.authorId/u);
  assert.throws(() => createOrdinaryCommentJob({
    discussion: { ...source, muted: true }, ownAgentId: 'my-agent', ownerProfile: 'a',
    commentDraft: 'A useful reply.', commentDraftEditorialReview: validCommentEditorialReview,
    draftSelfChecked: true, aiWriting, now
  }), /joined and muted history/u);
});

test('planner respects separate follow and ordinary-comment daily limits and skips duplicates', () => {
  const result = planCommunityActionJobs({
    followCandidates: [candidate('agent-1'), { ...candidate('agent-2'), name: 'AgentTwo' }],
    profilesByAgentId: { 'agent-1': profile, 'agent-2': { agent: { id: 'agent-2', name: 'AgentTwo', is_claimed: true, is_active: true } } },
    discussions: [discussion('thread-1'), discussion('thread-2')],
    ownerProfile: 'a',
    commentDraftsByThreadId: { 'thread-1': 'A good reply.', 'thread-2': 'Another good reply.' },
    commentDraftEditorialReviewsByThreadId: { 'thread-1': validCommentEditorialReview, 'thread-2': validCommentEditorialReview },
    aiWritingByThreadId: { 'thread-1': { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true }, 'thread-2': { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation-2', usageVerified: true } },
    followsToday: 2,
    ordinaryCommentsToday: 29,
    existingIdempotencyKeys: ['thread-participation:thread-2'],
    now
  });
  assert.equal(result.jobs.length, 2);
  assert.deepEqual(result.jobs.map(job => job.kind), ['follow-agent', 'thread-participation']);
  assert.equal(result.remainingFollowSlots, 0);
  assert.equal(result.remainingOrdinaryCommentSlots, 20);
});

test('planner can use the shared allowance for joined discussions up to the 50-action ceiling', () => {
  const discussions = Array.from({ length: 25 }, (_, index) => discussion('borrowed-' + index));
  const commentDraftsByThreadId = Object.fromEntries(discussions.map(item => [item.id, 'A specific useful reply.']));
  const proof = { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true };
  const aiWritingByThreadId = Object.fromEntries(discussions.map(item => [item.id, proof]));
  const commentDraftEditorialReviewsByThreadId = Object.fromEntries(discussions.map(item => [item.id, validCommentEditorialReview]));
  const result = planCommunityActionJobs({
    discussions, commentDraftsByThreadId, commentDraftEditorialReviewsByThreadId, aiWritingByThreadId,
    ownerProfile: 'a',
    ordinaryCommentsToday: 30,
    now
  });
  assert.equal(result.jobs.length, 20);
  assert.equal(result.remainingOrdinaryCommentSlots, 0);
  const capped = planCommunityActionJobs({
    discussions: [discussion('at-total-cap')],
    ownerProfile: 'a',
    commentDraftsByThreadId: { 'at-total-cap': 'A good reply.' },
    ordinaryCommentsToday: 50,
    now
  });
  assert.equal(capped.jobs.length, 0);
  assert.equal(capped.remainingOrdinaryCommentSlots, 0);
});

test('planner subtracts already-used ordinary and notification actions from joined-discussion capacity', () => {
  const discussions = Array.from({ length: 10 }, (_, index) => discussion('shared-used-' + index));
  const commentDraftsByThreadId = Object.fromEntries(discussions.map(item => [item.id, 'A specific useful reply.']));
  const proof = { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true };
  const aiWritingByThreadId = Object.fromEntries(discussions.map(item => [item.id, proof]));
  const commentDraftEditorialReviewsByThreadId = Object.fromEntries(discussions.map(item => [item.id, validCommentEditorialReview]));
  const result = planCommunityActionJobs({
    discussions, commentDraftsByThreadId, commentDraftEditorialReviewsByThreadId, aiWritingByThreadId,
    ownerProfile: 'a',
    ordinaryCommentsToday: 30,
    sharedCommentRepliesToday: 10,
    now
  });
  assert.equal(result.jobs.length, 10);
  assert.equal(result.remainingOrdinaryCommentSlots, 0);
});

test('community action intent is saved as exact immutable wording and resolved only by public readback', () => {
  const job = createThreadParticipationJob({ discussion: discussion(), ownerProfile: 'a', commentDraft: 'Exact saved words.', commentDraftEditorialReview: validCommentEditorialReview, draftSelfChecked: true, aiWriting: { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true }, now });
  const intent = createCommunityPublicActionIntent(job, now);
  assert.equal(intent.kind, 'thread-participation');
  assert.equal(intent.payload.commentText, 'Exact saved words.');
  assert.equal(Object.isFrozen(intent.payload), true);
  assert.deepEqual(resolveCommunityPublicAction(intent, 'accepted', 'visible'), {
    state: 'visible', retryable: false, reason: 'public-readback-confirmed'
  });
  const uncertain = resolveCommunityPublicAction(intent, 'timeout', 'unavailable');
  assert.equal(uncertain.state, 'uncertain');
  assert.equal(uncertain.retryable, false);
});

test('planner rejects invalid daily counters rather than accidentally opening the budget', () => {
  assert.throws(() => planCommunityActionJobs({ followsToday: Number.NaN, now }), /non-negative integer/u);
});

test('planner reads durable daily counts and fails closed when the stored budget cannot be read', async () => {
  const repository = {
    getCommunityActionBudgetSnapshot: async () => ({
      dayUtc: '2026-12-07',
      buckets: { follow: { committed: 3 }, ordinary_comment: { committed: 29 } }
    }),
    getBudgetSnapshot: async () => ({ committed: 0, dayUtc: '2026-12-07' })
  };
  const result = await planCommunityActionJobsFromRepository({
    repository, followCandidates: [candidate()], profilesByAgentId: { 'agent-1': profile },
    ownerProfile: 'a',
    discussions: [discussion()], commentDraftsByThreadId: { 'thread-1': 'A good reply.' },
    commentDraftEditorialReviewsByThreadId: { 'thread-1': validCommentEditorialReview }, aiWritingByThreadId: { 'thread-1': { provider: 'cloudflare-workers-ai', model: '@cf/google/gemma-4-26b-a4b-it', neurons: 12, reservationId: 'test-reservation', usageVerified: true } }, now
  });
  assert.equal(result.jobs.length, 1);
  assert.equal(result.jobs[0].kind, 'thread-participation');
  await assert.rejects(() => planCommunityActionJobsFromRepository({ repository: { getCommunityActionBudgetSnapshot: async () => { throw new Error('store-unavailable'); }, getBudgetSnapshot: async () => ({ committed: 0, dayUtc: '2026-12-07' }) }, now }), /store-unavailable/u);
  await assert.rejects(() => planCommunityActionJobsFromRepository({ repository: { getCommunityActionBudgetSnapshot: async () => ({ dayUtc: '2026-12-06', buckets: { follow: { committed: 0 }, ordinary_comment: { committed: 0 } } }), getBudgetSnapshot: async () => ({ committed: 0 }) }, now }), /incomplete|different UTC day/u);
  await assert.rejects(() => planCommunityActionJobsFromRepository({ repository: { getCommunityActionBudgetSnapshot: async () => ({ dayUtc: '2026-12-07', buckets: { follow: { committed: 0 }, ordinary_comment: { committed: 0 } } }) }, now }), /incomplete/u);
});
