import test from 'node:test';
import assert from 'node:assert/strict';
import { selectNextResearchWorkUnit } from '../../src/research/research-work-unit-selector.js';
import { INITIAL_DISCUSSION_PROMPT_VERSION } from '../../src/research/discussion-candidate-policy.js';
import { MAX_CONVERSATION_FOLLOW_UPS } from '../../src/research/conversation-policy.js';

const now = '2026-12-21T22:00:00.000Z';
const heartbeatId = 'rusty-online-20261221214500000';

test('Profile all selects one due joined conversation before candidates or discovery', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'all',
    conversations: [
      { id: 'conversation:later', status: 'active', nextCheckAt: '2026-12-21T21:30:00.000Z', lastCheckedAt: '2026-12-21T21:00:00.000Z' },
      { id: 'conversation:earlier', status: 'active', nextCheckAt: '2026-12-21T20:30:00.000Z', lastCheckedAt: '2026-12-21T20:00:00.000Z' }
    ],
    candidates: [{ id: 'discussion-candidate:best', kind: 'discussion-candidate', status: 'discovered', score: 99 }],
    discoveryDue: true
  });
  assert.deepEqual(selected, { kind: 'conversation', recordId: 'conversation:earlier' });
});

test('Profile B dispatches its seven protected discovery sources before notification-independent backlog work', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'b',
    conversations: [{ id: 'conversation:due', status: 'active', nextCheckAt: '2026-12-21T20:00:00.000Z' }],
    candidates: [{ id: 'discussion-candidate:high', kind: 'discussion-candidate', status: 'discovered', score: 99, submolt: 'general' }],
    discoveryDue: true,
    discoverySources: [
      { sourceId: 'posts:new' }, { sourceId: 'posts:hot' }, { sourceId: 'posts:rising' },
      { sourceId: 'search:broad' }, { sourceId: 'search:agent-improvement' },
      { sourceId: 'submolt:general' }, { sourceId: 'submolt:shitposts' }
    ]
  });
  assert.deepEqual(selected, { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' });
});

test('Profile B rotates eligible comment candidates away from the most recently used communities', () => {
  const candidates = [
    { id: 'discussion-candidate:recent-a', kind: 'discussion-candidate', status: 'discovered', score: 30, submolt: 'technology' },
    { id: 'discussion-candidate:recent-b', kind: 'discussion-candidate', status: 'discovered', score: 20, submolt: 'general' },
    { id: 'discussion-candidate:fresh', kind: 'discussion-candidate', status: 'discovered', score: 7, submolt: 'food' }
  ];
  const selected = selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'b', candidates,
    recentCommunityHistory: ['general', 'technology'],
    freshThreadReadsRemaining: 3,
    discoveryDue: false
  });
  assert.deepEqual(selected, { kind: 'discussion-candidate', recordId: 'discussion-candidate:fresh' });
  const next = selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'b', candidates,
    recentCommunityHistory: ['general', 'technology'],
    freshThreadReadsRemaining: 2,
    discoveryDue: false,
    completedWorkUnitKeys: ['discussion-candidate:discussion-candidate:fresh']
  });
  assert.deepEqual(next, { kind: 'discussion-candidate', recordId: 'discussion-candidate:recent-a' });
});

test('Profile B uses fresh-thread reads for eligible new discussions before due conversations', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'b',
    conversations: [{
      id: 'conversation:due',
      status: 'active',
      nextCheckAt: '2026-12-21T20:00:00.000Z'
    }],
    candidates: [{
      id: 'discussion-candidate:fresh',
      kind: 'discussion-candidate',
      status: 'discovered',
      score: 8,
      submolt: 'technology'
    }],
    freshThreadReadsRemaining: 3,
    discoveryDue: false
  });
  assert.deepEqual(selected, {
    kind: 'discussion-candidate',
    recordId: 'discussion-candidate:fresh'
  });
});

test('Profile B returns to joined conversations after its three protected fresh-thread reads are used', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'b',
    conversations: [{ id: 'conversation:due', status: 'active', nextCheckAt: '2026-12-21T20:00:00.000Z' }],
    candidates: [{ id: 'discussion-candidate:ready', kind: 'discussion-candidate', status: 'discovered', score: 20, submolt: 'general' }],
    freshThreadReadsRemaining: 0,
    discoveryDue: false
  });
  assert.deepEqual(selected, { kind: 'conversation', recordId: 'conversation:due' });
});

test('Profile A accepts four fresh-thread reads but rejects allowance above its budget', () => {
  const candidate = {
    id: 'discussion-candidate:four-read-budget',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 10
  };
  assert.deepEqual(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    candidates: [candidate],
    freshThreadReadsRemaining: 4,
    discoveryDue: false
  }), { kind: 'discussion-candidate', recordId: candidate.id });
  assert.throws(() => selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    candidates: [candidate],
    freshThreadReadsRemaining: 5,
    discoveryDue: false
  }), /inventory and completed keys must be arrays/u);
});

test('does not dispatch Profile A discussion candidates after the protected thread-read lane is exhausted', () => {
  const candidate = {
    id: 'discussion-candidate:budget-exhausted',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 10
  };
  assert.equal(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    candidates: [candidate],
    freshThreadReadsRemaining: 0,
    discoveryDue: false
  }), null);
});

test('does not dispatch Profile B discussion candidates after the protected thread-read lane is exhausted', () => {
  const candidate = {
    id: 'discussion-candidate:budget-exhausted-b',
    kind: 'discussion-candidate',
    status: 'discovered',
    score: 10
  };
  assert.equal(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'b',
    candidates: [candidate],
    freshThreadReadsRemaining: 0,
    discoveryDue: false
  }), null);
});

test('skips closed, muted, not-yet-due and already-completed conversations', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    conversations: [
      { id: 'conversation:closed', status: 'closed' },
      { id: 'conversation:muted', status: 'muted' },
      { id: 'conversation:future', status: 'active', nextCheckAt: '2026-12-21T22:30:00.000Z' },
      { id: 'conversation:done', status: 'active' },
      { id: 'conversation:ready', status: 'watching-no-more-replies' }
    ],
    completedWorkUnitKeys: ['conversation:conversation:done']
  });
  assert.deepEqual(selected, { kind: 'conversation', recordId: 'conversation:ready' });
});

test('selects the highest-scoring eligible saved discussion candidate after conversations', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    candidates: [
      { id: 'discussion-candidate:low', kind: 'discussion-candidate', status: 'discovered', score: 4 },
      { id: 'discussion-candidate:high', kind: 'discussion-candidate', status: 'discovered', score: 12 },
      { id: 'discussion-candidate:queued', kind: 'discussion-candidate', status: 'join-queued', score: 100 },
      { id: 'discussion-candidate:terminal', kind: 'discussion-candidate', status: 'discovered', terminalSkip: true, score: 90 },
      { id: 'discussion-candidate:future', kind: 'discussion-candidate', status: 'ai-deferred', nextAttemptAt: '2026-12-21T22:30:00.000Z', score: 80 }
    ]
  });
  assert.deepEqual(selected, { kind: 'discussion-candidate', recordId: 'discussion-candidate:high' });
});

test('does not select a discovered candidate before its persisted next-attempt time', () => {
  const future = {
    id: 'discussion-candidate:future-retry',
    kind: 'discussion-candidate',
    status: 'discovered',
    nextAttemptAt: '2026-12-21T22:30:00.000Z',
    score: 100
  };
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, candidates: [future], discoveryDue: false
  }), null);
});

test('does not reselect completed candidates and falls back to a due discovery unit', () => {
  const selected = selectNextResearchWorkUnit({
    now,
    heartbeatId,
    candidates: [
      { id: 'discussion-candidate:done', kind: 'discussion-candidate', status: 'discovered', score: 10 }
    ],
    completedWorkUnitKeys: ['discussion-candidate:discussion-candidate:done'],
    discoveryDue: true
  });
  assert.deepEqual(selected, {
    kind: 'discussion-discovery',
    recordId: 'discussion-discovery:' + heartbeatId
  });
});

test('Profile A skips joined conversations and selects candidates or discovery instead', () => {
  const conversation = { id: 'conversation:due', status: 'active', nextCheckAt: '2026-12-21T20:00:00.000Z' };
  const candidate = { id: 'discussion-candidate:ready', kind: 'discussion-candidate', status: 'discovered', score: 8 };
  assert.deepEqual(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    conversations: [conversation],
    candidates: [candidate],
    discoveryDue: true
  }), { kind: 'discussion-candidate', recordId: candidate.id });
  assert.deepEqual(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    workProfile: 'a',
    conversations: [conversation],
    discoveryDue: true
  }), { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId });
});

test('returns null when there is no eligible work and discovery is not due', () => {
  assert.equal(selectNextResearchWorkUnit({ now, heartbeatId }), null);
});

test('uses a stable discovery identity and honours its completion key', () => {
  const unit = { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId };
  assert.equal(selectNextResearchWorkUnit({ now, heartbeatId, discoveryDue: true }).recordId, unit.recordId);
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, discoveryDue: true,
    completedWorkUnitKeys: [unit.kind + ':' + unit.recordId]
  }), null);
});

test('rejects invalid time, heartbeat identity and inventory shapes', () => {
  assert.throws(() => selectNextResearchWorkUnit({ now: 'not-a-date', heartbeatId }), /valid timestamp/u);
  assert.throws(() => selectNextResearchWorkUnit({ now, heartbeatId: 'bad id' }), /stable safe identifier/u);
  assert.throws(() => selectNextResearchWorkUnit({ now, heartbeatId, workProfile: 'unknown' }), /workProfile must be a, b or all/u);
  assert.throws(() => selectNextResearchWorkUnit({ now, heartbeatId, conversations: {} }), /must be arrays/u);
  assert.equal(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    conversations: [{ id: 'conversation:unsafe\nrecord', status: 'active' }]
  }), null);
  assert.equal(selectNextResearchWorkUnit({
    now,
    heartbeatId,
    candidates: [{ id: 'discussion-candidate:' + 'x'.repeat(161), kind: 'discussion-candidate', status: 'discovered' }]
  }), null);
});


test('honours editorial terminal skips and retries only after a prompt revision', () => {
  const terminal = {
    id: 'discussion-candidate:terminal-quality',
    kind: 'discussion-candidate',
    status: 'ai-skipped',
    lastDraftReason: 'writing-quality-rejected',
    draftQaAttemptCount: 1,
    draftAttemptCount: 1,
    draftPromptVersion: INITIAL_DISCUSSION_PROMPT_VERSION
  };
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, candidates: [terminal], discoveryDue: false
  }), null);

  const revisedPromptRetry = {
    ...terminal,
    id: 'discussion-candidate:revised-prompt',
    draftPromptVersion: 'older-prompt-version',
    skipUntil: null
  };
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, candidates: [revisedPromptRetry]
  }), { kind: 'discussion-candidate', recordId: revisedPromptRetry.id });
});

test('honours candidate retry cooldowns but preserves the legacy one-time pipeline retry', () => {
  const candidates = [
    {
      id: 'discussion-candidate:skip-until',
      kind: 'discussion-candidate',
      status: 'ai-skipped',
      lastDraftReason: 'provider-timeout',
      skipUntil: '2026-12-21T22:30:00.000Z'
    },
    {
      id: 'discussion-candidate:deferred-next-attempt',
      kind: 'discussion-candidate',
      status: 'ai-deferred',
      nextAttemptAt: '2026-12-21T22:30:00.000Z'
    },
    {
      id: 'discussion-candidate:deferred-quality-cooldown',
      kind: 'discussion-candidate',
      status: 'ai-deferred',
      draftQaAttemptCount: 1,
      lastDraftAttemptAt: '2026-12-21T21:30:00.000Z'
    },
    {
      id: 'discussion-candidate:legacy-pipeline',
      kind: 'discussion-candidate',
      status: 'ai-skipped',
      lastDraftReason: 'ai-request-failed',
      terminalSkip: false,
      draftAttemptCount: 1,
      draftQaAttemptCount: 0,
      skipUntil: '2026-12-21T22:30:00.000Z'
    }
  ];
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, candidates
  }), { kind: 'discussion-candidate', recordId: 'discussion-candidate:legacy-pipeline' });
});

test('selects discovery sources one at a time before the final aggregation unit', () => {
  const discoverySources = [
    { sourceId: 'posts:new' },
    { sourceId: 'posts:hot' },
    { sourceId: 'search:broad' }
  ];
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, discoveryDue: true, discoverySources
  }), { kind: 'discussion-source', recordId: heartbeatId + ':posts:new' });
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, discoveryDue: true, discoverySources,
    completedWorkUnitKeys: ['discussion-source:' + heartbeatId + ':posts:new']
  }), { kind: 'discussion-source', recordId: heartbeatId + ':posts:hot' });
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, discoveryDue: true, discoverySources,
    completedWorkUnitKeys: discoverySources.map(source =>
      'discussion-source:' + heartbeatId + ':' + source.sourceId)
  }), { kind: 'discussion-discovery', recordId: 'discussion-discovery:' + heartbeatId });
});


test('selects one RSS feed after due discussion discovery and higher-priority work', () => {
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'a',
    rssFeedIds: ['arxiv-cs-ai', 'huggingface-blog', 'workers-sdk-releases'],
    rssFeedDue: true, nextRssFeedId: 'huggingface-blog'
  }), { kind: 'rss-feed', recordId: 'a:huggingface-blog' });
});

test('RSS selection follows the durable cursor and skips a feed completed in this heartbeat', () => {
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'b',
    rssFeedIds: ['openai-news', 'cloudflare-changelog', 'bank-of-england-news'],
    rssFeedDue: true, nextRssFeedId: 'cloudflare-changelog',
    completedWorkUnitKeys: ['rss-feed:b:cloudflare-changelog']
  }), { kind: 'rss-feed', recordId: 'b:bank-of-england-news' });
});

test('does not select RSS feeds before their schedule or active scan is due', () => {
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, rssFeedIds: ['arxiv-cs-ai'], rssFeedDue: false
  }), null);
});

test('RSS work-unit selection rejects unsafe and oversized feed identifiers', () => {
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'a',
    rssFeedIds: ['../unsafe', 'feed id', 'x'.repeat(81), 'safe-feed_1'],
    rssFeedDue: true
  }), { kind: 'rss-feed', recordId: 'a:safe-feed_1' });
});


test('selects a conversation at its follow-up cap for closure even when its next check is in the future', () => {
  const capped = {
    id: 'conversation:at-follow-up-cap',
    status: 'active',
    followUpCount: MAX_CONVERSATION_FOLLOW_UPS,
    nextCheckAt: '2026-12-22T23:00:00.000Z'
  };
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, conversations: [capped]
  }), { kind: 'conversation', recordId: capped.id });
});


test('expired discussion candidates cannot starve fresh Profile B candidates after their skip window ends', () => {
  const stale = {
    id: 'discussion-candidate:stale-ai-skipped',
    kind: 'discussion-candidate',
    status: 'ai-skipped',
    lastDraftReason: 'provider-timeout',
    skipUntil: '2026-12-15T00:00:00.000Z',
    sourceCreatedAt: '2026-12-14T17:16:00.000Z',
    firstDiscoveredAt: '2026-12-14T17:16:00.000Z',
    createdAt: '2026-12-14T17:16:00.000Z',
    score: 100
  };
  const fresh = {
    id: 'discussion-candidate:fresh-after-stale',
    kind: 'discussion-candidate',
    status: 'discovered',
    sourceCreatedAt: '2026-12-21T21:30:00.000Z',
    firstDiscoveredAt: '2026-12-21T21:30:00.000Z',
    createdAt: '2026-12-21T21:30:00.000Z',
    score: 10
  };
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'b',
    candidates: [stale, fresh],
    discoveryDue: false,
    freshThreadReadsRemaining: 3
  }), { kind: 'discussion-candidate', recordId: fresh.id });
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, workProfile: 'b',
    candidates: [stale],
    discoveryDue: false,
    freshThreadReadsRemaining: 3
  }), null);
});

test('discussion candidate age window is configurable and rejects invalid bounds', () => {
  const candidate = {
    id: 'discussion-candidate:one-day-old',
    kind: 'discussion-candidate',
    status: 'discovered',
    sourceCreatedAt: '2026-12-20T21:00:00.000Z',
    createdAt: '2026-12-20T21:00:00.000Z'
  };
  assert.equal(selectNextResearchWorkUnit({
    now, heartbeatId, candidates: [candidate], discoveryDue: false,
    maxCandidateAgeHours: 24
  }), null);
  assert.throws(() => selectNextResearchWorkUnit({
    now, heartbeatId, maxCandidateAgeHours: 0
  }), /maxCandidateAgeHours must be between/u);
});


test('future-dated candidates remain eligible within the same age window used by ranking', () => {
  const future = {
    id: 'discussion-candidate:clock-skew-future',
    kind: 'discussion-candidate',
    status: 'discovered',
    sourceCreatedAt: '2026-12-21T23:00:00.000Z',
    firstDiscoveredAt: '2026-12-21T23:00:00.000Z',
    createdAt: '2026-12-21T23:00:00.000Z',
    score: 5
  };
  assert.deepEqual(selectNextResearchWorkUnit({
    now, heartbeatId, candidates: [future], discoveryDue: false
  }), { kind: 'discussion-candidate', recordId: future.id });
});
