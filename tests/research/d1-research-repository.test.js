import { MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS } from '../../src/domain/research-work-unit-limits.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1ResearchRepository, createD1ResearchQueryCatalogueEntries } from '../../src/research/d1-research-repository.js';
import { createD1QueryCatalogue, createD1UsageMeter, createMeteredD1Database } from '../../src/persistence/d1-usage-meter.js';
import { INITIAL_DISCUSSION_PROMPT_VERSION } from '../../src/research/discussion-candidate-policy.js';
import { createD1 } from '../helpers/d1.js';


function captureQueries(db) {
  const queries = [];
  const originalPrepare = db.prepare.bind(db);
  db.prepare = sql => {
    const statement = originalPrepare(sql);
    let values = [];
    return {
      bind(...args) { values = args; statement.bind(...args); return this; },
      async first() { queries.push({ sql, values: [...values] }); return statement.first(); },
      async all() { queries.push({ sql, values: [...values] }); return statement.all(); },
      async run() { queries.push({ sql, values: [...values] }); return statement.run(); }
    };
  };
  return {
    queries,
    explain(query) {
      return originalPrepare('EXPLAIN QUERY PLAN ' + query.sql).bind(...query.values).all()
        .then(result => result.results.map(row => row.detail).join('\\n'));
    }
  };
}

test('D1 next-conversation selector returns capped records for closure regardless of nextCheckAt', async () => {
  const queryCalls = [];
  const selectedRow = {
    id: 'conversation:at-follow-up-cap',
    status: 'active',
    follow_up_count: 3,
    next_check_at: '2026-12-22T23:00:00.000Z',
    last_checked_at: '2026-12-21T20:00:00.000Z',
    joined_at: '2026-12-01T09:00:00.000Z',
    created_at: '2026-12-01T09:00:00.000Z'
  };
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          queryCalls.push({ sql, values });
          return { async all() { return { results: [selectedRow] }; } };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextJoinedConversationWorkUnit({
    now: '2026-12-21T22:00:00.000Z',
    maxFollowUps: 3,
    completedWorkUnitKeys: []
  });
  assert.deepEqual(selected, {
    id: 'conversation:at-follow-up-cap',
    kind: 'joined-conversation',
    status: 'active',
    followUpCount: 3,
    nextCheckAt: '2026-12-22T23:00:00.000Z',
    lastCheckedAt: '2026-12-21T20:00:00.000Z',
    joinedAt: '2026-12-01T09:00:00.000Z',
    createdAt: '2026-12-01T09:00:00.000Z'
  });
  assert.equal(queryCalls.length, 1);
  assert.match(queryCalls[0].sql, /WHERE \(\s*follow_up_count >= \?\s+OR \(\s*follow_up_count < \?/u);
  assert.deepEqual(queryCalls[0].values, [
    3, 3, '2026-12-21T22:00:00.000Z', '[]'
  ]);
});


test('joined-conversation cursor resumes after a 2,000-row page and selects the global oldest due record', async () => {
  const db = createD1();
  const now = '2026-12-21T22:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 2005; index += 1) {
    const createdAt = new Date(Date.parse(now) - index * 1000).toISOString();
    const id = 'conversation:' + index;
    const payload = {
      id, threadId: 'thread-' + index, status: 'active', followUpCount: 0,
      joinedAt: createdAt, createdAt, nextCheckAt: createdAt, lastCheckedAt: createdAt
    };
    await insert.bind(id, 'joined-conversation', 'moltbook', id, createdAt, createdAt,
      JSON.stringify(payload)).run();
  }
  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const first = await repository.scanJoinedConversationWorkUnit({
    now, completedWorkUnitKeys: [], maxFollowUps: 3
  });
  assert.deepEqual(first, { status: 'pending', conversation: null },
    'one bounded page is checkpointed before the scan resumes');
  const completed = Array.from({ length: 50 }, (_, index) =>
    'conversation:conversation:' + (2004 - index));
  const second = await repository.scanJoinedConversationWorkUnit({
    now, completedWorkUnitKeys: completed, maxFollowUps: 3
  });
  assert.equal(second.status, 'complete');
  assert.equal(second.conversation.id, 'conversation:1954',
    'the 51st globally oldest candidate remains available after 50 heartbeat completions');
  const pageQuery = captured.queries.find(query =>
    query.sql.includes('INDEXED BY idx_rusty_research_kind_created_id') &&
    query.sql.includes('after') === false && query.sql.includes('LIMIT ?'));
  assert.ok(pageQuery, 'bounded page query is captured');
  assert.deepEqual(pageQuery.values.slice(-1), [2000]);
  const plan = await captured.explain(pageQuery);
  assert.match(plan, /idx_rusty_research_kind_created_id/u);
});

test('conversation cursor restarts when any tracked history record mutates during a saved scan', async () => {
  const db = createD1();
  const now = '2026-12-21T22:00:00.000Z';
  const createdAt = '2026-12-21T20:00:00.000Z';
  const id = 'conversation:mutation';
  const payload = {
    id, threadId: 'thread-mutation', status: 'active', followUpCount: 0,
    joinedAt: createdAt, createdAt, nextCheckAt: createdAt
  };
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'joined-conversation', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  const repository = createD1ResearchRepository(db);
  const first = await repository.scanJoinedConversationWorkUnit({ now });
  assert.equal(first.status, 'complete');
  assert.equal(first.conversation.id, id);

  const closed = { ...payload, status: 'closed', closedAt: now };
  await db.prepare('UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ?')
    .bind(now, JSON.stringify(closed), id).run();
  const restarted = await repository.scanJoinedConversationWorkUnit({ now });
  assert.deepEqual(restarted, { status: 'pending', conversation: null },
    'the generation mismatch invalidates the saved best candidate and restarts from a fresh boundary');
  const finished = await repository.scanJoinedConversationWorkUnit({ now });
  assert.deepEqual(finished, { status: 'complete', conversation: null });
});

test('non-conversation history mutations do not restart the joined-conversation cursor', async () => {
  const db = createD1();
  const now = '2026-12-21T22:00:00.000Z';
  const createdAt = '2026-12-21T20:00:00.000Z';
  const id = 'conversation:stable';
  const payload = {
    id, threadId: 'thread-stable', status: 'active', followUpCount: 0,
    joinedAt: createdAt, createdAt, nextCheckAt: createdAt
  };
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'joined-conversation', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  const repository = createD1ResearchRepository(db);
  const first = await repository.scanJoinedConversationWorkUnit({ now });
  assert.equal(first.status, 'complete');
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      'discussion-candidate:unrelated', 'discussion-candidate', 'moltbook',
      'discussion-candidate:unrelated', createdAt, createdAt,
      JSON.stringify({ id: 'discussion-candidate:unrelated', status: 'discovered' })
    ).run();
  const second = await repository.scanJoinedConversationWorkUnit({ now });
  assert.equal(second.status, 'complete',
    'candidate-history generations do not invalidate the conversation-only scan');
  assert.equal(second.conversation.id, id);
});

test('completed conversation cursor restarts when a scheduled follow-up reaches its due time', async () => {
  const db = createD1();
  const createdAt = '2026-12-21T20:00:00.000Z';
  const dueAt = '2026-12-21T22:05:00.000Z';
  const id = 'conversation:scheduled';
  const payload = {
    id, threadId: 'thread-scheduled', status: 'active', followUpCount: 0,
    joinedAt: createdAt, createdAt, nextCheckAt: dueAt
  };
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'joined-conversation', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  const repository = createD1ResearchRepository(db);
  const beforeDue = await repository.scanJoinedConversationWorkUnit({
    now: '2026-12-21T22:00:00.000Z'
  });
  assert.deepEqual(beforeDue, { status: 'complete', conversation: null });

  const dueBoundary = await repository.scanJoinedConversationWorkUnit({
    now: '2026-12-21T22:06:00.000Z'
  });
  assert.equal(dueBoundary.status, 'complete');
  assert.equal(dueBoundary.conversation.id, id,
    'a completed cursor restarts and selects its newly due follow-up in the same natural wake');
});

test('research-history generation triggers cover inserts, updates, kind changes, deletes and ignore unrelated rows', async () => {
  const db = createD1();
  const read = async kind => {
    const result = await db.prepare('SELECT generation FROM rusty_research_history_generations WHERE kind = ?')
      .bind(kind).all();
    return Number(result.results[0].generation);
  };
  const createdAt = '2026-12-21T20:00:00.000Z';
  const id = 'conversation:generation';
  const payload = { id, status: 'active', createdAt };
  const inserted = await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'joined-conversation', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  assert.equal(inserted.meta.rows_written, 2, 'the test meter includes the trigger side-effect write');
  assert.equal(await read('joined-conversation'), 1);

  await db.prepare('UPDATE rusty_research_records SET payload_json = ? WHERE id = ?')
    .bind(JSON.stringify({ ...payload, lastCheckedAt: createdAt }), id).run();
  assert.equal(await read('joined-conversation'), 2, 'same-kind updates increment exactly once');

  await db.prepare("UPDATE rusty_research_records SET kind = 'muted-discussion' WHERE id = ?")
    .bind(id).run();
  assert.equal(await read('joined-conversation'), 3);
  assert.equal(await read('muted-discussion'), 1, 'tracked kind transitions increment both generations');

  await db.prepare('UPDATE rusty_research_records SET payload_json = ? WHERE id = ?')
    .bind(JSON.stringify({ ...payload, status: 'muted' }), id).run();
  assert.equal(await read('muted-discussion'), 2);

  await db.prepare('DELETE FROM rusty_research_records WHERE id = ?').bind(id).run();
  assert.equal(await read('muted-discussion'), 3);

  const before = await read('joined-discussion');
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      'rss:unrelated', 'rss-item', 'external', 'rss:unrelated',
      createdAt, createdAt, JSON.stringify({ id: 'rss:unrelated' })
    ).run();
  assert.equal(await read('joined-discussion'), before, 'untracked kinds do not alter history generations');
});

test('conversation cursor respects an unexpired competing claim and takes over an expired lease', async () => {
  const db = createD1();
  const now = '2026-12-21T22:00:00.000Z';
  const id = 'research-scan-cursor:joined-conversation';
  await db.prepare(`INSERT INTO rusty_research_scan_cursors
    (cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at)
    VALUES (?,?,0,'scanning',?,?, '{}',?,?)`).bind(
      id, 'joined-conversation', 'competing-claim-token', '2026-12-21T22:02:00.000Z', now, now
    ).run();
  const repository = createD1ResearchRepository(db);
  const busy = await repository.scanJoinedConversationWorkUnit({ now });
  assert.deepEqual(busy, { status: 'busy', conversation: null });

  await db.prepare('UPDATE rusty_research_scan_cursors SET claim_expires_at = ? WHERE cursor_id = ?')
    .bind('2026-12-21T21:59:00.000Z', id).run();
  const takeover = await repository.scanJoinedConversationWorkUnit({ now });
  assert.deepEqual(takeover, { status: 'complete', conversation: null },
    'an expired claim is fenced off and can be safely taken over');
});

test('D1 candidate selector excludes candidates outside the configured freshness window', async () => {
  let queryCall = null;
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          queryCall = { sql, values };
          return { async all() { return { results: [] }; } };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextDiscussionCandidateWorkUnit({
    now: '2026-12-24T06:00:00.000Z',
    maxAgeHours: 72,
    completedWorkUnitKeys: []
  });

  assert.equal(selected, null);
  assert.match(queryCall.sql, /WHERE kind = 'discussion-candidate'[\s\S]+AND created_at >= \?[\s\S]+julianday\(CASE[\s\S]+sourceCreatedAt[\s\S]+firstDiscoveredAt[\s\S]+created_at[\s\S]+julianday\(\?\)/u);
  assert.equal(queryCall.values.filter(value => value === '2026-12-21T06:00:00.000Z').length, 2);
  await assert.rejects(repository.getNextDiscussionCandidateWorkUnit({
    now: '2026-12-24T06:00:00.000Z', maxAgeHours: 0
  }), /bounded freshness window/u);
});


test('D1 candidate selector follows the current prompt revision retry policy', async () => {
  const db = createD1();
  const now = '2026-12-29T20:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  const candidates = [
    {
      id: 'discussion-candidate:old-prompt',
      score: 90,
      draftPromptVersion: 'rusty-final-v5-edge-aligned-first-pass-2026-12-19'
    },
    {
      id: 'discussion-candidate:current-prompt',
      score: 100,
      draftPromptVersion: INITIAL_DISCUSSION_PROMPT_VERSION
    }
  ];
  for (const candidate of candidates) {
    const payload = {
      ...candidate,
      kind: 'discussion-candidate',
      status: 'ai-skipped',
      submolt: 'general',
      sourceCreatedAt: now,
      firstDiscoveredAt: now,
      createdAt: now,
      lastDraftReason: 'writing-quality-rejected',
      draftQaAttemptCount: 1,
      draftAttemptCount: 1,
      terminalSkip: true,
      skipUntil: null,
      nextAttemptAt: null,
      lastDraftAttemptAt: null
    };
    await insert.bind(candidate.id, 'discussion-candidate', 'moltbook', candidate.id,
      now, now, JSON.stringify(payload)).run();
  }

  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextDiscussionCandidateWorkUnit({
    now, maxAgeHours: 72, completedWorkUnitKeys: []
  });

  assert.equal(selected?.id, 'discussion-candidate:old-prompt',
    'the previous prompt revision remains retryable, while a rejection under the current prompt is terminal');
  assert.equal(selected?.draftPromptVersion, 'rusty-final-v5-edge-aligned-first-pass-2026-12-19');
});

test('D1 research selectors accept the shared Workflow key ceiling and reject overflow', async () => {
  const db = {
    prepare() {
      return {
        bind() {
          return {
            async first() { return null; },
            async all() { return { results: [] }; }
          };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db);
  const now = '2026-12-21T22:00:00.000Z';
  const conversationKeys = Array.from(
    { length: MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS },
    (_, index) => 'conversation:' + index
  );
  const candidateKeys = Array.from(
    { length: MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS },
    (_, index) => 'discussion-candidate:' + index
  );

  assert.equal(await repository.getNextJoinedConversationWorkUnit({
    now, completedWorkUnitKeys: conversationKeys
  }), null);
  await assert.rejects(repository.getNextJoinedConversationWorkUnit({
    now, completedWorkUnitKeys: [...conversationKeys, 'conversation:overflow']
  }), /at most 50 entries/u);

  assert.equal(await repository.getNextDiscussionCandidateWorkUnit({
    now, completedWorkUnitKeys: candidateKeys
  }), null);
  await assert.rejects(repository.getNextDiscussionCandidateWorkUnit({
    now, completedWorkUnitKeys: [...candidateKeys, 'discussion-candidate:overflow']
  }), /bounded arrays/u);
});

test('discussion discovery history excludes expired records before applying the overflow sentinel', async () => {
  const db = createD1();
  const now = '2026-12-29T20:00:00.000Z';
  const nowMs = Date.parse(now);
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 2100; index += 1) {
    const createdAt = new Date(nowMs - (96 * 60 * 60 * 1000) - index * 1000).toISOString();
    for (const kind of ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']) {
      const id = kind + ':expired-' + index;
      await insert.bind(id, kind, 'moltbook', id, createdAt, createdAt,
        JSON.stringify({ id, subjectId: id, threadId: id, status: 'ai-deferred', createdAt })).run();
    }
  }
  const recentAt = new Date(nowMs - 60 * 60 * 1000).toISOString();
  for (const kind of ['joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate']) {
    const id = kind + ':recent';
    await insert.bind(id, kind, 'moltbook', id, recentAt, recentAt,
      JSON.stringify({ id, subjectId: id, threadId: id, status: 'ai-deferred', createdAt: recentAt })).run();
  }
  await insert.bind('discussion-candidate:comment-queued', 'discussion-candidate', 'moltbook',
    'comment-queued', recentAt, recentAt, JSON.stringify({
      id: 'discussion-candidate:comment-queued', subjectId: 'comment-queued',
      status: 'comment-queued', commentDraftedAt: recentAt, createdAt: recentAt,
      sourceCreatedAt: recentAt
    })).run();
  const repository = createD1ResearchRepository(db);
  const since = new Date(nowMs - 72 * 60 * 60 * 1000).toISOString();
  const context = await repository.listDiscussionDiscoveryContext({ limit: 2000, since });
  assert.equal(context.historyComplete, false,
    'old joined and muted records remain lifetime blockers even when their candidates are stale');
  assert.deepEqual(context.historyOverflowKinds, [
    'joined-discussion', 'joined-conversation', 'muted-discussion'
  ]);
  assert.equal(context.joinedDiscussionIds.length, 2000);
  assert.equal(context.conversations.length, 2000);
  assert.equal(context.mutedDiscussionIds.length, 2000);
  assert.equal(context.candidates.length, 2,
    'expired discussion candidates are excluded while both queued status families remain available for history');
  assert.ok(context.candidates.some(candidate => candidate.subjectId === 'discussion-candidate:recent'));
  const queuedOrdinary = context.candidates.find(candidate => candidate.subjectId === 'comment-queued');
  assert.equal(queuedOrdinary?.status, 'comment-queued');
  assert.equal(queuedOrdinary?.commentDraftedAt, recentAt,
    'ordinary-comment history must retain its own draft timestamp');
});

test('discussion discovery retains old joined and muted blockers while excluding stale candidates', async () => {
  const db = createD1();
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  const oldAt = '2026-12-20T00:00:00.000Z';
  const recentAt = '2026-12-29T19:00:00.000Z';
  for (const [kind, id, payload] of [
    ['joined-discussion', 'joined-discussion:old-thread', { subjectId: 'old-thread' }],
    ['joined-conversation', 'conversation:old-thread', {
      subjectId: 'old-thread', threadId: 'old-thread', status: 'active',
      joinedAt: oldAt, createdAt: oldAt, lastActivityAt: recentAt, nextCheckAt: recentAt
    }],
    ['muted-discussion', 'muted-discussion:old-muted', { subjectId: 'old-muted' }]
  ]) {
    await insert.bind(id, kind, 'moltbook', payload.subjectId, oldAt, recentAt, JSON.stringify(payload)).run();
  }
  await insert.bind('discussion-candidate:old-thread', 'discussion-candidate', 'moltbook',
    'old-thread', recentAt, recentAt, JSON.stringify({
      subjectId: 'old-thread', status: 'discovered', createdAt: recentAt,
      firstDiscoveredAt: recentAt, sourceCreatedAt: oldAt
    })).run();
  const repository = createD1ResearchRepository(db);
  const context = await repository.listDiscussionDiscoveryContext({
    limit: 2000, since: '2026-12-26T00:00:00.000Z'
  });
  assert.equal(context.historyComplete, true);
  assert.deepEqual(context.historyOverflowKinds, []);
  assert.deepEqual(context.joinedDiscussionIds, ['old-thread']);
  assert.equal(context.conversations.length, 1);
  assert.equal(context.conversations[0].threadId, 'old-thread');
  assert.deepEqual(context.mutedDiscussionIds, ['old-muted']);
});

test('research discovery and due-work history windows use the kind/created composite index', async () => {
  const db = createD1();
  const now = '2026-12-29T20:00:00.000Z';
  const nowMs = Date.parse(now);
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 2005; index += 1) {
    const createdAt = new Date(nowMs - index * 1000).toISOString();
    const kinds = [
      ['joined-discussion', { id: `joined-discussion-${index}`, subjectId: `discussion-${index}` }],
      ['joined-conversation', {
        id: `joined-conversation-${index}`, threadId: `thread-${index}`, status: 'active',
        followUpCount: 0, joinedAt: createdAt, createdAt, nextCheckAt: null, lastCheckedAt: null,
        submolt: 'general'
      }],
      ['muted-discussion', { id: `muted-discussion-${index}` }],
      ['discussion-candidate', {
        id: `discussion-candidate-${index}`, status: 'ai-deferred', score: index,
        sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
        draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
        skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null,
        lastDraftReason: 'ai-request-failed', submolt: 'general'
      }]
    ];
    for (const [kind, payload] of kinds) {
      const id = `${kind}:${index}`;
      await insert.bind(id, kind, 'moltbook', payload.subjectId ?? id, createdAt, createdAt,
        JSON.stringify(payload)).run();
    }
  }

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const discovery = await repository.listDiscussionDiscoveryContext({ limit: 2000 });
  const dueConversations = await repository.listDueJoinedConversations({ now, limit: 100, maxFollowUps: 3 });
  const candidate = await repository.getNextDiscussionCandidateWorkUnit({
    now, maxAgeHours: 72, completedWorkUnitKeys: []
  });

  assert.equal(discovery.joinedDiscussionIds.length, 2000);
  assert.equal(discovery.conversations.length, 2000);
  assert.equal(discovery.mutedDiscussionIds.length, 2000);
  assert.equal(discovery.candidates.length, 2000);
  assert.equal(discovery.historyComplete, false);
  assert.deepEqual(discovery.historyOverflowKinds, [
    'joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate'
  ]);
  assert.equal(dueConversations.length, 100);
  assert.ok(candidate, 'fresh discussion candidate should remain eligible');

  const discoveryQuery = captured.queries.find(item => item.sql.includes('joined_discussion_window'));
  const dueQuery = captured.queries.find(item => item.sql.includes('recent_joined') && item.sql.includes('due_joined'));
  const candidateQuery = captured.queries.find(item =>
    item.sql.includes("kind = 'discussion-candidate'") && item.values.length >= 8);
  assert.ok(discoveryQuery);
  assert.ok(dueQuery);
  assert.ok(candidateQuery);
  assert.ok(discoveryQuery.values.filter(value => value === 2001).length >= 3, 'discovery source windows request one overflow sentinel row');
  assert.ok(dueQuery.values.includes(2000), 'joined-conversation history is capped before due filtering');

  const [discoveryPlan, duePlan, candidatePlan] = await Promise.all([
    captured.explain(discoveryQuery), captured.explain(dueQuery), captured.explain(candidateQuery)
  ]);
  for (const plan of [discoveryPlan, duePlan, candidatePlan]) {
    assert.match(plan, /idx_rusty_research_kind_created_id/u);
    assert.doesNotMatch(plan, /SCAN rusty_research_records(?! USING INDEX)/u);
  }
  assert.match(candidatePlan, /created_at>\?/u);
});


test('high-volume discussion candidate selection uses the indexed freshness range and keeps source-time eligibility', async () => {
  const db = createD1();
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  const now = '2026-12-29T22:00:00.000Z';
  const createdAt = '2026-12-29T21:00:00.000Z';
  const freshCreatedAt = '2026-12-29T21:01:00.000Z';
  const expectedId = 'candidate-fresh-999';

  for (let index = 0; index < 3000; index += 1) {
    const id = `candidate-stale-${index}`;
    const payload = {
      id, status: 'ready', score: 10000 + index, submolt: 'general',
      sourceCreatedAt: '2026-12-20T00:00:00.000Z',
      firstDiscoveredAt: '2026-12-20T00:00:00.000Z',
      createdAt, terminalSkip: false, draftQaAttemptCount: 0,
      draftAttemptCount: 0, nextAttemptAt: null, skipUntil: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt,
      JSON.stringify(payload)).run();
  }
  for (let index = 0; index < 1000; index += 1) {
    const id = `candidate-fresh-${index}`;
    const payload = {
      id, status: 'ready', score: index, submolt: 'general',
      sourceCreatedAt: '2026-12-29T20:00:00.000Z',
      firstDiscoveredAt: '2026-12-29T20:00:00.000Z',
      createdAt: freshCreatedAt, terminalSkip: false, draftQaAttemptCount: 0,
      draftAttemptCount: 0, nextAttemptAt: null, skipUntil: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, freshCreatedAt, freshCreatedAt,
      JSON.stringify(payload)).run();
  }
  for (let index = 0; index < 1000; index += 1) {
    const id = `unrelated-research-${index}`;
    await insert.bind(id, 'rss-item', 'external', id, createdAt, createdAt,
      JSON.stringify({ id, title: 'unrelated' })).run();
  }

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextDiscussionCandidateWorkUnit({
    now, maxAgeHours: 72, completedWorkUnitKeys: []
  });
  assert.equal(selected.id, expectedId,
    'high-scoring rows with stale source timestamps must not outrank eligible fresh candidates');
  assert.equal(selected.score, 999);
  assert.equal(selected.status, 'ready');
  assert.equal(selected.createdAt, freshCreatedAt);
  assert.equal(selected.firstDiscoveredAt, '2026-12-29T20:00:00.000Z',
    'the selected result must retain its authoritative fresh discovery timestamp');

  const query = captured.queries.find(item =>
    item.sql.includes("kind = 'discussion-candidate'") && item.sql.includes('created_at >= ?'));
  assert.ok(query, 'candidate selection should use its indexed creation-time freshness range');
  assert.equal(query.values[2], 2000, 'candidate source rows are capped before JSON eligibility and ranking');
  assert.equal(query.values.at(-1), 1, 'without community history only one candidate is returned');
  assert.match(query.sql, /WITH candidate_window AS \([\s\S]+ORDER BY created_at DESC, id DESC\s+LIMIT \?\s+\)[\s\S]+FROM candidate_window/u);
  const plan = await captured.explain(query);
  assert.match(plan, /idx_rusty_research_kind_created_id/u);
  assert.match(plan, /created_at>\?/u);
  assert.doesNotMatch(plan, /SCAN rusty_research_records(?! USING INDEX)/u);

  const profileBSelected = await repository.getNextDiscussionCandidateWorkUnit({
    now, maxAgeHours: 72, limit: 24, completedWorkUnitKeys: []
  });
  assert.equal(profileBSelected.id, expectedId);
  const profileBQuery = captured.queries.at(-1);
  assert.equal(profileBQuery.values[2], 24,
    'Profile B keeps the existing 24-row candidate ceiling before JSON filtering');
});



test('Profile B candidate cursor pages past 24 ineligible records without increasing the query cap', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 25; index += 1) {
    const createdAt = new Date(Date.parse(now) - index * 1000).toISOString();
    const id = 'discussion-candidate:page-' + index;
    const payload = {
      id, status: index === 24 ? 'discovered' : index % 2 === 0 ? 'comment-queued' : 'join-queued',
      score: index === 24 ? 1 : 100 - index, submolt: index === 24 ? 'science' : 'technology',
      sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
      draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
      skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt,
      JSON.stringify(payload)).run();
  }
  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const result = await repository.scanNextDiscussionCandidateWorkUnit({
    now, maxAgeHours: 72, limit: 24, completedWorkUnitKeys: [], recentCommunityHistory: []
  });
  assert.equal(result.status, 'selected');
  assert.equal(result.candidate.id, 'discussion-candidate:page-24');
  const pages = captured.queries.filter(query =>
    query.sql.includes('json_each(?)') && query.sql.includes("kind = 'discussion-candidate'") &&
    query.sql.includes('ORDER BY created_at DESC, id DESC'));
  assert.equal(pages.length, 2, 'the scan checks one full ineligible page then the next page');
  assert.ok(pages.every(query => query.values[9] === 24),
    'every source page remains capped at 24 rows');
  assert.match(await captured.explain(pages[0]), /idx_rusty_research_kind_created_id/u);
});

test('Profile B candidate cursor yields after four 24-row pages and resumes from its saved keyset', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 100; index += 1) {
    const createdAt = new Date(Date.parse(now) - index * 1000).toISOString();
    const id = 'discussion-candidate:blocked-' + index;
    const payload = {
      id, status: index % 2 === 0 ? 'comment-queued' : 'join-queued', score: 1, submolt: 'technology',
      sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
      draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
      skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt,
      JSON.stringify(payload)).run();
  }
  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const first = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(first, { status: 'pending', candidate: null });
  const firstPages = captured.queries.filter(query => query.sql.includes('json_each(?)') &&
    query.sql.includes("kind = 'discussion-candidate'") && query.sql.includes('LIMIT ?'));
  assert.equal(firstPages.length, 4);
  assert.ok(firstPages.every(query => query.values[9] === 24));
  const second = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(second, { status: 'complete', candidate: null });
  const allPages = captured.queries.filter(query => query.sql.includes('json_each(?)') &&
    query.sql.includes("kind = 'discussion-candidate'") && query.sql.includes('LIMIT ?'));
  assert.equal(allPages.length, 5, 'the second invocation resumes after the 96 already-scanned records');
});

test('candidate cursor restarts from the first page when completed candidate keys change', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 2; index += 1) {
    const createdAt = new Date(Date.parse(now) - index * 1000).toISOString();
    const id = 'discussion-candidate:completed-scan-' + index;
    const payload = {
      id, status: 'discovered', score: 10 - index, submolt: index ? 'science' : 'technology',
      sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
      draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
      skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt,
      JSON.stringify(payload)).run();
  }
  const repository = createD1ResearchRepository(db);
  const first = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.equal(first.status, 'selected');
  assert.equal(first.candidate.id, 'discussion-candidate:completed-scan-0');

  const second = await repository.scanNextDiscussionCandidateWorkUnit({
    now, limit: 24, completedWorkUnitKeys: ['discussion-candidate:discussion-candidate:completed-scan-0']
  });
  assert.equal(second.status, 'selected');
  assert.equal(second.candidate.id, 'discussion-candidate:completed-scan-1',
    'a changed completed-key definition restarts at the same fixed source boundary and steps past the completed ID');
});

test('candidate cursor resumes after its bounded mutation defer instead of deferring forever', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const createdAt = '2026-12-29T20:00:00.000Z';
  const id = 'discussion-candidate:defer-recovery';
  let payload = {
    id, status: 'join-queued', score: 5, submolt: 'science',
    sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
    draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
    skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
  };
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  const repository = createD1ResearchRepository(db);
  const initial = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(initial, { status: 'complete', candidate: null });

  const update = async status => {
    payload = { ...payload, status };
    await db.prepare('UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ?')
      .bind(now, JSON.stringify(payload), id).run();
  };
  await update('discovered');
  const first = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.equal(first.status, 'selected');

  await update('join-queued');
  await update('discovered');
  const second = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.equal(second.status, 'selected');

  await update('join-queued');
  await update('discovered');
  const deferred = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(deferred, { status: 'pending', candidate: null },
    'more than two rapid generation changes cause a bounded 60-second defer');

  const resumed = await repository.scanNextDiscussionCandidateWorkUnit({
    now: '2026-12-29T22:01:01.000Z', limit: 24
  });
  assert.equal(resumed.status, 'selected',
    'the retry resets the restart budget and resumes with the latest generation');
  assert.equal(resumed.candidate.id, id);
});

test('candidate cursor respects a competing lease and safely takes over an expired claim', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const cursorId = 'research-scan-cursor:discussion-candidate:profile-b';
  await db.prepare(`INSERT INTO rusty_research_scan_cursors
    (cursor_id,scan_type,version,status,claim_token,claim_expires_at,state_json,created_at,updated_at)
    VALUES (?,?,0,'scanning',?,?, '{}',?,?)`).bind(
      cursorId, 'discussion-candidate-profile-b', 'competing-candidate-claim',
      '2026-12-29T22:02:00.000Z', now, now
    ).run();
  const repository = createD1ResearchRepository(db);
  const busy = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(busy, { status: 'busy', candidate: null });

  await db.prepare('UPDATE rusty_research_scan_cursors SET claim_expires_at = ? WHERE cursor_id = ?')
    .bind('2026-12-29T21:59:00.000Z', cursorId).run();
  const takeover = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(takeover, { status: 'complete', candidate: null });
});

test('completed candidate cursor restarts when a future retry becomes eligible', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const createdAt = '2026-12-29T20:00:00.000Z';
  const id = 'discussion-candidate:retry';
  const payload = {
    id, status: 'discovered', score: 5, submolt: 'science',
    sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
    draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
    skipUntil: null, nextAttemptAt: '2026-12-29T22:05:00.000Z', lastDraftAttemptAt: null
  };
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  const repository = createD1ResearchRepository(db);
  const beforeDue = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(beforeDue, { status: 'complete', candidate: null });
  const afterDue = await repository.scanNextDiscussionCandidateWorkUnit({
    now: '2026-12-29T22:06:00.000Z', limit: 24
  });
  assert.equal(afterDue.status, 'selected');
  assert.equal(afterDue.candidate.id, id);
});

test('candidate cursor restarts after a tracked candidate record is edited', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const createdAt = '2026-12-29T20:00:00.000Z';
  const id = 'discussion-candidate:mutation';
  const payload = {
    id, status: 'join-queued', score: 5, submolt: 'science',
    sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
    draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
    skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
  };
  await db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`).bind(
      id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt, JSON.stringify(payload)
    ).run();
  const repository = createD1ResearchRepository(db);
  const first = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.deepEqual(first, { status: 'complete', candidate: null });
  const updated = { ...payload, status: 'discovered' };
  await db.prepare('UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ?')
    .bind(now, JSON.stringify(updated), id).run();
  const second = await repository.scanNextDiscussionCandidateWorkUnit({ now, limit: 24 });
  assert.equal(second.status, 'selected');
  assert.equal(second.candidate.id, id);
});

test('Profile B completed candidate IDs are excluded before the 24-row source window is applied', async () => {
  const db = createD1();
  const now = '2026-12-29T22:00:00.000Z';
  const createdAt = '2026-12-29T21:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  const completed = [];
  for (let index = 0; index < 24; index += 1) {
    const id = 'discussion-candidate:completed-' + index;
    const payload = {
      id, status: 'ready', score: 100 - index, submolt: 'technology',
      sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
      draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
      skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt,
      JSON.stringify(payload)).run();
    completed.push('discussion-candidate:' + id);
  }
  const eligibleId = 'discussion-candidate:older-eligible';
  const eligible = {
    id: eligibleId, status: 'ready', score: 1, submolt: 'science',
    sourceCreatedAt: createdAt, firstDiscoveredAt: createdAt, createdAt,
    draftQaAttemptCount: 0, draftAttemptCount: 0, terminalSkip: false,
    skipUntil: null, nextAttemptAt: null, lastDraftAttemptAt: null
  };
  await insert.bind(eligibleId, 'discussion-candidate', 'moltbook', eligibleId,
    '2026-12-29T20:59:00.000Z', '2026-12-29T20:59:00.000Z', JSON.stringify(eligible)).run();

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const selected = await repository.getNextDiscussionCandidateWorkUnit({
    now, maxAgeHours: 72, limit: 24, completedWorkUnitKeys: completed
  });
  assert.equal(selected.id, eligibleId,
    '24 completed recent records must not hide the next eligible candidate outside the old window');
  const query = captured.queries.find(item =>
    item.sql.includes('WITH candidate_window AS') && item.sql.includes("kind = 'discussion-candidate'"));
  assert.ok(query);
  assert.match(query.sql, /candidate_window AS \([\s\S]+json_each\(\?\)[\s\S]+LIMIT \?/u,
    'completed keys are applied inside the bounded source window before LIMIT');
  assert.equal(query.values[2], 24);
});

test('D1 discussion candidate selector rejects an unbounded candidate-window limit', async () => {
  const repository = createD1ResearchRepository(createD1());
  await assert.rejects(
    () => repository.getNextDiscussionCandidateWorkUnit({
      now: '2026-12-29T22:00:00.000Z',
      limit: 2001
    }),
    /between 1 and 2000/u
  );
});


test('standalone discussion checkpoint cleanup uses admitted statements in fixed order', async () => {
  const prepared = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          prepared.push({ sql, values });
          return {
            async all() {
              return { results: [] };
            },
            async run() {
              return { meta: { changes: sql.startsWith('DELETE') ? 1 : 0 } };
            }
          };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const repository = createD1ResearchRepository(metered);
  assert.equal(await repository.deleteDiscussionDiscoveryCheckpoints('hb-admitted'), 2);
  assert.deepEqual(prepared, [
    {
      sql: 'SELECT id FROM rusty_research_records\n      WHERE id >= ? AND id < ?\n      LIMIT 2001',
      values: ['discussion-source:hb-admitted:', 'discussion-source:hb-admitted:' + String.fromCharCode(65535)]
    },
    {
      sql: 'DELETE FROM rusty_research_records WHERE id >= ? AND id < ?',
      values: ['discussion-source:hb-admitted:', 'discussion-source:hb-admitted:' + String.fromCharCode(65535)]
    },
    {
      sql: 'DELETE FROM rusty_research_records WHERE kind = ? AND id = ?',
      values: ['discussion-discovery-plan', 'discussion-source-plan:hb-admitted']
    }
  ]);
  assert.throws(
    () => metered.prepareAdmitted(
      'research-finalization-source-cleanup', 'discussion-source:bad\u0000id:', 'bad'
    ),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted(
      'research-finalization-plan-cleanup', 'wrong-kind', 'discussion-source-plan:hb-admitted'
    ),
    /bindings-not-admitted/u
  );
  assert.equal(prepared.length, 3,
    'malformed delete bindings must be rejected before provider prepare');
});

test('research task claim uses admitted bindings before provider prepare', async () => {
  const prepared = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          prepared.push({ sql, values });
          return { async run() { return { meta: { changes: 1 } }; } };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db, {
    clock: () => '2026-12-30T16:45:00.000Z'
  });
  const invalid = {
    id: 'task-admission', kind: 'research-task', status: 'in_progress',
    claimedAt: '2026-12-30T16:45:00.000Z',
    claimExpiresAt: '2026-12-30T16:50:00.000Z'
  };
  await assert.rejects(
    () => repository.claimResearchRecord(
      'task-admission', '2026-12-30T16:40:00.000Z', invalid
    ),
    /bindings-not-admitted/u
  );
  assert.equal(prepared.length, 0,
    'invalid claim payload must be rejected before provider prepare');

  const nulId = 'bad' + String.fromCharCode(0) + 'task';
  await assert.rejects(
    () => repository.claimResearchRecord(
      nulId, '2026-12-30T16:40:00.000Z', {
        id: nulId, kind: 'research-task', status: 'in_progress',
        claimedAt: '2026-12-30T16:45:00.000Z',
        claimExpiresAt: '2026-12-30T16:50:00.000Z',
        claimToken: 'claim-nul'
      }
    ),
    /bindings-not-admitted/u
  );
  assert.equal(prepared.length, 0,
    'control-character task IDs must be rejected before provider prepare');

  const valid = {
    ...invalid, claimToken: 'claim-admission'
  };
  const claimed = await repository.claimResearchRecord(
    'task-admission', '2026-12-30T16:40:00.000Z', valid
  );
  assert.equal(claimed.status, 'in_progress');
  assert.equal(prepared.length, 1);
  assert.equal(prepared[0].sql,
    "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND updated_at = ? AND kind = ? AND (json_extract(payload_json, '$.status') = 'queued' OR (json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimExpiresAt') <= ?))");
  assert.deepEqual(prepared[0].values.slice(2), [
    'task-admission', '2026-12-30T16:40:00.000Z',
    'research-task', '2026-12-30T16:45:00.000Z'
  ]);
});

test('claimed research task update uses admitted bindings before provider prepare', async () => {
  const prepared = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          prepared.push({ sql, values });
          return { async run() { return { meta: { changes: 1 } }; } };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db, {
    clock: () => '2026-12-30T17:00:00.000Z'
  });
  const invalid = {
    id: 'task-update-admission', kind: 'research-task', status: '',
    updatedAt: '2026-12-30T16:45:00.000Z',
    claimExpiresAt: '2026-12-30T16:55:00.000Z',
    claimToken: 'claim-update'
  };
  await assert.rejects(
    () => repository.updateClaimedResearchRecord(
      invalid.id, 'claim-update', invalid
    ),
    /bindings-not-admitted/u
  );
  assert.equal(prepared.length, 0,
    'invalid claimed-task payload must be rejected before provider prepare');

  const valid = { ...invalid, status: 'completed', claimToken: null, claimedBy: null, claimExpiresAt: null, completedAt: '2026-12-30T17:01:00.000Z' };
  const saved = await repository.updateClaimedResearchRecord(
    valid.id, 'claim-update', valid
  );
  assert.equal(saved.status, 'completed');
  assert.equal(prepared.length, 1);
  assert.equal(prepared[0].sql,
    "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND kind = ? AND json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimToken') = ? AND json_extract(payload_json, '$.claimExpiresAt') > ?");
  assert.deepEqual(prepared[0].values.slice(2), [
    valid.id, 'research-task', 'claim-update', valid.updatedAt
  ]);
});

test('deferred research retry claim uses admitted bindings before provider prepare', async () => {
  const prepared = [];
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          prepared.push({ sql, values });
          return { async run() { return { meta: { changes: 1 } }; } };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db, {
    clock: () => '2026-12-30T17:10:00.000Z'
  });
  const invalid = {
    id: 'retry-admission', kind: 'discussion-discovery-source',
    createdAt: '2026-12-30T16:00:00.000Z', status: '',
    requestHeartbeatId: 'heartbeat-new'
  };
  await assert.rejects(
    () => repository.claimDeferredResearchRecordRetry(invalid),
    /bindings-not-admitted/u
  );
  assert.equal(prepared.length, 0,
    'invalid retry payload must be rejected before provider prepare');

  const valid = { ...invalid, status: 'reserved' };
  const result = await repository.claimDeferredResearchRecordRetry(valid);
  assert.equal(result.claimed, true);
  assert.equal(prepared.length, 1);
  assert.equal(prepared[0].sql,
    "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND json_extract(payload_json, '$.status') = 'deferred' AND COALESCE(json_extract(payload_json, '$.requestHeartbeatId'), '') <> ?");
  assert.deepEqual(prepared[0].values.slice(2), [
    valid.id, 'heartbeat-new'
  ]);
});

test('discussion checkpoint cleanup uses a bounded primary-key prefix range', async () => {
  const db = createD1();
  const at = '2026-12-30T05:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (const id of [
    'discussion-source:hb-range:thread-1',
    'discussion-source:hb-range:thread-2',
    'discussion-source:hb-rangeX:thread-3',
    'discussion-source-plan:hb-range'
  ]) {
    const kind = id.includes('source-plan') ? 'discussion-discovery-plan' : 'discussion-discovery-source';
    await insert.bind(id, kind, 'owner_other', 'hb-range', at, at, JSON.stringify({ id, kind })).run();
  }

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const deleted = await repository.deleteDiscussionDiscoveryCheckpoints('hb-range');
  assert.equal(deleted, 3);
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_records WHERE id='discussion-source:hb-rangeX:thread-3'").first()).count, 1);
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_records WHERE id='discussion-source:hb-range:thread-1' OR id='discussion-source:hb-range:thread-2' OR id='discussion-source-plan:hb-range'").first()).count, 0);

  const candidateQuery = captured.queries.find(query => query.sql.includes('LIMIT 2001'));
  assert.ok(candidateQuery);
  assert.match(candidateQuery.sql, /id >= \? AND id < \?/u);
  assert.doesNotMatch(candidateQuery.sql, /substr\(id/u);
  const plan = await captured.explain(candidateQuery);
  assert.match(plan, /SEARCH rusty_research_records USING (?:PRIMARY KEY|(?:COVERING )?INDEX)/u);
  assert.match(plan, /id>\? AND id<\?/u);
});

test('discussion checkpoint cleanup fails closed at the 2,001-row sentinel', async () => {
  const db = createD1();
  const at = '2026-12-30T05:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 2001; index += 1) {
    const id = `discussion-source:hb-overflow:thread-${index}`;
    await insert.bind(id, 'discussion-discovery-source', 'owner_other', 'hb-overflow', at, at,
      JSON.stringify({ id })).run();
  }
  await insert.bind('discussion-source-plan:hb-overflow', 'discussion-discovery-plan', 'owner_other',
    'hb-overflow', at, at, JSON.stringify({ id: 'discussion-source-plan:hb-overflow' })).run();

  const repository = createD1ResearchRepository(db);
  await assert.rejects(
    repository.deleteDiscussionDiscoveryCheckpoints('hb-overflow'),
    /discussion-discovery-checkpoint-overflow/u
  );
  await assert.rejects(
    repository.completeDiscussionDiscovery({
      heartbeatId: 'hb-overflow',
      workProfile: 'a',
      createdAt: at,
      nextScanAt: '2026-12-30T06:00:00.000Z',
      discussionCandidatesSaved: 2001,
      sourceDiagnostics: []
    }),
    /discussion-discovery-checkpoint-overflow/u
  );
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_records WHERE kind='discussion-discovery-source' AND id >= 'discussion-source:hb-overflow:' AND id < 'discussion-source:hb-overflow:' || char(65535)").first()).count, 2001);
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_records WHERE id='discussion-discovery-finalized:hb-overflow'").first()).count, 0);
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_schedules WHERE name='discussions'").first()).count, 0);
});

test('discussion discovery finalization atomically cleans bounded source and plan records', async () => {
  const db = createD1();
  const at = '2026-12-30T05:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (const id of [
    'discussion-source:hb-finalize:thread-1',
    'discussion-source:hb-finalize:thread-2',
    'discussion-source-plan:hb-finalize'
  ]) {
    const kind = id.includes('source-plan') ? 'discussion-discovery-plan' : 'discussion-discovery-source';
    await insert.bind(id, kind, 'owner_other', 'hb-finalize', at, at, JSON.stringify({ id, kind })).run();
  }
  const repository = createD1ResearchRepository(db, { clock: () => at });
  const record = await repository.completeDiscussionDiscovery({
    heartbeatId: 'hb-finalize',
    workProfile: 'a',
    createdAt: at,
    nextScanAt: '2026-12-30T06:00:00.000Z',
    discussionCandidatesSaved: 2,
    sourceDiagnostics: []
  });
  assert.equal(record.id, 'discussion-discovery-finalized:hb-finalize');
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_records WHERE id='discussion-discovery-finalized:hb-finalize'").first()).count, 1);
  assert.equal((await db.prepare("SELECT COUNT(*) AS count FROM rusty_research_records WHERE id='discussion-source:hb-finalize:thread-1' OR id='discussion-source:hb-finalize:thread-2' OR id='discussion-source-plan:hb-finalize'").first()).count, 0);
  assert.equal((await db.prepare("SELECT next_at FROM rusty_research_schedules WHERE name='discussions'").first()).next_at, '2026-12-30T06:00:00.000Z');
});

test('kind-and-lane research listing uses a bounded source window and the deployed kind index', async () => {
  const db = createD1();
  const at = Date.parse('2026-12-30T06:00:00.000Z');
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 1000; index += 1) {
    const id = `rss-item:${String(index).padStart(4, '0')}`;
    const createdAt = new Date(at - index * 1000).toISOString();
    const lane = index % 2 === 0 ? 'rusty_self' : 'external';
    await insert.bind(id, 'rss-item', lane, id, createdAt, createdAt,
      JSON.stringify({ id, lane, createdAt })).run();
  }

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const records = await repository.listResearchRecords({
    kind: 'rss-item', lane: 'rusty_self', limit: 100
  });

  assert.equal(records.length, 100);
  assert.deepEqual(records.slice(0, 3).map(record => record.id), [
    'rss-item:0000', 'rss-item:0002', 'rss-item:0004'
  ]);
  const query = captured.queries[0];
  assert.ok(query);
  assert.match(query.sql, /candidate_window AS MATERIALIZED/u);
  assert.match(query.sql, /LIMIT 2001/u);
  const plan = await captured.explain(query);
  assert.match(plan, /idx_rusty_research_kind_created_id/u);
  assert.doesNotMatch(plan, /SCAN rusty_research_records(?! USING INDEX)/u);
});

test('kind-and-lane research listing rejects an overlarge source window even with no lane matches', async () => {
  const db = createD1();
  const at = '2026-12-30T06:00:00.000Z';
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  for (let index = 0; index < 2001; index += 1) {
    const id = `rss-overflow:${String(index).padStart(4, '0')}`;
    await insert.bind(id, 'rss-item', 'external', id, at, at,
      JSON.stringify({ id })).run();
  }

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  await assert.rejects(
    repository.listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 100 }),
    /research-record-kind-history-overflow/u
  );

  const query = captured.queries[0];
  assert.ok(query);
  assert.match(query.sql, /LIMIT 2001/u);
  const plan = await captured.explain(query);
  assert.match(plan, /idx_rusty_research_kind_created_id/u);
  assert.doesNotMatch(plan, /SCAN rusty_research_records(?! USING INDEX)/u);
});


test('research history list admission rejects malformed filters and limits before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      assert.equal(typeof sql, 'string');
      return {
        bind() {
          return {
            async all() { return { results: [] }; }
          };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const invalid = [
    ['research-records-read', []],
    ['research-records-read', [2001]],
    ['research-records-read', [1.5]],
    ['research-records-by-kind-read', ['', 10]],
    ['research-records-by-kind-read', ['kind', 0]],
    ['research-records-by-kind-read', ['bad\u0000kind', 10]],
    ['research-records-by-lane-read', ['lane', 2001]],
    ['research-records-by-lane-read', ['bad\u0000lane', 10]],
    ['research-records-by-kind-lane-read', ['kind', 'lane']],
    ['research-records-by-kind-lane-read', ['kind', 'lane', 2001]]
  ];
  for (const [queryId, values] of invalid) {
    assert.throws(
      () => metered.prepareAdmitted(queryId, ...values),
      /bindings-not-admitted/u,
      queryId + ' must reject invalid bindings'
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid research history filters and limits must be rejected before provider prepare');

  for (const [queryId, values] of [
    ['research-records-read', [10]],
    ['research-records-by-kind-read', ['rss-item', 10]],
    ['research-records-by-lane-read', ['owner_factory', 10]],
    ['research-records-by-kind-lane-read', ['rss-item', 'owner_factory', 10]],
    ['research-records-by-kind-read', ['discussion-candidate', 10]],
    ['research-records-by-kind-lane-read', ['discussion-candidate', 'moltbook', 10]]
  ]) {
    await metered.prepareAdmitted(queryId, ...values).all();
  }
  assert.equal(providerPrepareCalls, 6,
    'each validated list shape should prepare exactly once');
});

test('research checkpoint window admission rejects malformed bounds before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      return {
        bind() {
          return {
            async all() { return { results: [{ id: 'discussion-source:hb-1:thread' }] }; }
          };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );

  assert.throws(
    () => metered.prepareAdmitted('research-discussion-checkpoint-window',
      'discussion-source:hb-1:', 'discussion-source:hb-1:wrong'),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-discussion-checkpoint-window',
      'discussion-source:hb-1:', 'discussion-source:hb-1:\uffff-extra'),
    /bindings-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid primary-key ranges must be rejected before provider prepare');

  const statement = metered.prepareAdmitted(
    'research-discussion-checkpoint-window',
    'discussion-source:hb-1:',
    'discussion-source:hb-1:\uffff'
  );
  assert.deepEqual((await statement.all()).results, [
    { id: 'discussion-source:hb-1:thread' }
  ]);
  assert.equal(providerPrepareCalls, 1);
});


test('research record primary-key read admission rejects unsafe IDs before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      assert.equal(sql, 'SELECT payload_json FROM rusty_research_records WHERE id = ? LIMIT 1');
      return {
        bind(id) {
          return {
            async all() { return { results: [{ payload_json: JSON.stringify({ id }) }] }; }
          };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );

  assert.throws(
    () => metered.prepareAdmitted('research-record-by-id-read', ''),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-record-by-id-read', 'bad\u0000id'),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-record-by-id-read', 'x'.repeat(161)),
    /bindings-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid research record IDs must be rejected before provider prepare');

  const result = await metered.prepareAdmitted(
    'research-record-by-id-read', 'research-record:valid'
  ).all();
  assert.deepEqual(JSON.parse(result.results[0].payload_json), {
    id: 'research-record:valid'
  });
  assert.equal(providerPrepareCalls, 1);
});


test('research schedule lookup admission rejects unsafe names before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      assert.equal(sql, 'SELECT next_at FROM rusty_research_schedules WHERE name = ? LIMIT 1');
      return {
        bind(name) {
          return {
            async all() { return { results: [{ next_at: name === 'discussions' ? '2026-12-31T00:00:00.000Z' : null }] }; }
          };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );

  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-read', ''),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-read', 'bad\u0000name'),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-read', 'x'.repeat(81)),
    /bindings-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid schedule names must be rejected before provider prepare');

  const result = await metered.prepareAdmitted(
    'research-schedule-by-name-read', 'discussions'
  ).all();
  assert.equal(result.results[0].next_at, '2026-12-31T00:00:00.000Z');
  assert.equal(providerPrepareCalls, 1);
});


test('research schedule update admission rejects unsafe bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  let runCalls = 0;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      assert.equal(sql, 'INSERT INTO rusty_research_schedules (name, next_at) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET next_at=excluded.next_at');
      return {
        bind(name, nextAt) {
          assert.equal(name, 'discussions');
          assert.equal(nextAt, '2026-12-31T00:00:00.000Z');
          return { async run() { runCalls += 1; return { meta: { changes: 1 } }; } };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );

  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-update', '', '2026-12-31T00:00:00.000Z'),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-update', 'bad\u0000name', '2026-12-31T00:00:00.000Z'),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-update', 'x'.repeat(81), '2026-12-31T00:00:00.000Z'),
    /bindings-not-admitted/u
  );
  assert.throws(
    () => metered.prepareAdmitted('research-schedule-by-name-update', 'discussions', 'not-a-date'),
    /bindings-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid schedule update bindings must be rejected before provider prepare');

  const repository = createD1ResearchRepository(metered);
  assert.equal(
    await repository.setSchedule('discussions', '2026-12-31T00:00:00.000Z'),
    '2026-12-31T00:00:00.000Z'
  );
  assert.equal(providerPrepareCalls, 1,
    'repository schedule updates must use the admitted provider statement');
  assert.equal(runCalls, 1);
});


test('research finalisation batch rejects a malformed member before any provider prepare', async () => {
  let providerPrepareCalls = 0;
  let providerBatchCalls = 0;
  const db = {
    prepare() {
      providerPrepareCalls += 1;
      return { bind() { return { async run() { return {}; } }; } };
    },
    async batch() { providerBatchCalls += 1; return []; }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const at = '2026-12-30T05:00:00.000Z';
  const heartbeatId = 'hb-admit';
  const record = {
    id: 'discussion-discovery-finalized:' + heartbeatId,
    kind: 'discussion-discovery-finalized',
    lane: 'owner_other',
    subjectId: heartbeatId,
    createdAt: at,
    updatedAt: at,
    heartbeatId,
    workProfile: 'a',
    discussionCandidatesSaved: 1,
    sourceDiagnostics: [],
    subrequestBudgetSnapshot: null
  };
  const specifications = [
    {
      queryId: 'research-finalization-record-upsert',
      values: [record.id, record.kind, record.lane, record.subjectId, at, at, JSON.stringify(record)]
    },
    { queryId: 'research-finalization-schedule-upsert', values: ['discussions', '2026-12-30T06:00:00.000Z'] },
    {
      queryId: 'research-finalization-source-cleanup',
      values: ['discussion-source:hb-admit:', 'discussion-source:hb-admit:' + String.fromCharCode(65535)]
    },
    {
      queryId: 'research-finalization-plan-cleanup',
      values: ['discussion-discovery-plan', 'discussion-discovery-plan:hb-admit']
    }
  ];

  const invalid = specifications.map(item => ({ ...item, values: [...item.values] }));
  invalid[3].values[1] = 'not-a-discovery-plan:hb-admit';
  await assert.rejects(metered.batchAdmitted(invalid), /bindings-not-admitted/u);
  assert.equal(providerPrepareCalls, 0,
    'one invalid batch member must reject the whole batch before provider prepare');
  assert.equal(providerBatchCalls, 0);
});

test('discussion finalisation repository uses the four admitted batch statements in fixed order', async () => {
  const preparedSql = [];
  let providerBatchCalls = 0;
  const db = {
    prepare(sql) {
      preparedSql.push(sql);
      return {
        bind() {
          return {
            async all() { return { results: [] }; },
            async run() { return { meta: { changes: 1 } }; }
          };
        }
      };
    },
    async batch(statements) {
      providerBatchCalls += 1;
      return statements.map(() => ({ meta: { changes: 1 } }));
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const repository = createD1ResearchRepository(metered, {
    clock: () => '2026-12-30T05:00:00.000Z'
  });
  const record = await repository.completeDiscussionDiscovery({
    heartbeatId: 'hb-admit',
    workProfile: 'a',
    createdAt: '2026-12-30T05:00:00.000Z',
    nextScanAt: '2026-12-30T06:00:00.000Z',
    discussionCandidatesSaved: 1,
    sourceDiagnostics: []
  });
  assert.equal(record.id, 'discussion-discovery-finalized:hb-admit');
  assert.equal(providerBatchCalls, 1);
  assert.equal(preparedSql.length, 5,
    'one bounded checkpoint read plus four admitted batch statements are expected');
  assert.match(preparedSql[1], /^INSERT INTO rusty_research_records/u);
  assert.match(preparedSql[2], /^INSERT INTO rusty_research_schedules/u);
  assert.equal(preparedSql[3], 'DELETE FROM rusty_research_records WHERE id >= ? AND id < ?');
  assert.equal(preparedSql[4], 'DELETE FROM rusty_research_records WHERE kind = ? AND id = ?');
});


test('research learning history read admission rejects invalid limits before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const sql = 'SELECT payload_json FROM rusty_learning_records ORDER BY observed_at DESC, id DESC LIMIT ?';
  const db = {
    prepare(statement) {
      providerPrepareCalls += 1;
      assert.equal(statement, sql);
      return { bind(limit) { return { async all() { return { results: [{ payload_json: JSON.stringify({ limit }) }] }; } }; } };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  for (const limit of [-1, 1.5, 2001, '10', NaN]) {
    assert.throws(
      () => metered.prepareAdmitted('research-learning-records-read', limit),
      /bindings-not-admitted/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid learning history limits must be rejected before provider prepare');
  const result = await metered.prepareAdmitted('research-learning-records-read', 2000).all();
  assert.equal(JSON.parse(result.results[0].payload_json).limit, 2000);
  assert.equal(providerPrepareCalls, 1);
});

test('learning history read retains the deployed observed-at index and stable ordering', async () => {
  const db = createD1();
  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const rows = await repository.listLearningRecords({ limit: 20 });
  assert.deepEqual(rows, []);
  const query = captured.queries[0];
  assert.equal(query.sql,
    'SELECT payload_json FROM rusty_learning_records ORDER BY observed_at DESC, id DESC LIMIT ?');
  assert.deepEqual(query.values, [20]);
  const plan = await captured.explain(query);
  assert.match(plan, /idx_rusty_learning_observed/u);
});


test('research record create-if-absent admission rejects unsafe bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  let providerRunCalls = 0;
  const sql = 'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING';
  const db = {
    prepare(statement) {
      providerPrepareCalls += 1;
      assert.equal(statement, sql);
      return {
        bind() {
          return { async run() { providerRunCalls += 1; return { meta: { changes: 1 } }; } };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const createdAt = '2026-12-30T14:00:00.000Z';
  const updatedAt = '2026-12-30T15:00:00.000Z';
  const payload = JSON.stringify({
    id: 'research:one', kind: 'research-note', lane: 'owner_other',
    subjectId: null, createdAt, updatedAt
  });
  const invalid = [
    ['bad\u0000id', 'research-note', 'owner_other', null, createdAt, updatedAt, payload],
    ['research:one', 'bad\u0000kind', 'owner_other', null, createdAt, updatedAt, payload],
    ['research:one', 'research-note', 'bad\u0000lane', null, createdAt, updatedAt, payload],
    ['research:one', 'research-note', 'owner_other', 'bad\u0000subject', createdAt, updatedAt, payload],
    ['research:one', 'research-note', 'owner_other', null, 'not-a-date', updatedAt, payload],
    ['research:one', 'research-note', 'owner_other', null, createdAt, updatedAt, '{'],
    ['research:one', 'research-note', 'owner_other', null, createdAt, updatedAt,
      JSON.stringify({ id: 'different', kind: 'research-note', createdAt, updatedAt })]
  ];
  for (const values of invalid) {
    assert.throws(
      () => metered.prepareAdmitted('research-record-create-if-absent', ...values),
      /bindings-not-admitted/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid research-record bindings must be rejected before provider prepare');
  await metered.prepareAdmitted('research-record-create-if-absent',
    'research:one', 'research-note', 'owner_other', null, createdAt, updatedAt, payload
  ).run();
  assert.equal(providerPrepareCalls, 1);
  assert.equal(providerRunCalls, 1);
});

test('research record upsert admission rejects unsafe bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  let providerRunCalls = 0;
  const sql = 'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json';
  const db = {
    prepare(statement) {
      providerPrepareCalls += 1;
      assert.equal(statement, sql);
      return { bind() { return { async run() { providerRunCalls += 1; return { meta: { changes: 1 } }; } }; } };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const createdAt = '2026-12-30T14:00:00.000Z';
  const updatedAt = '2026-12-30T15:00:00.000Z';
  const payload = JSON.stringify({
    id: 'research:one', kind: 'research-note', lane: 'owner_other',
    subjectId: null, createdAt, updatedAt
  });
  const invalid = [
    ['bad\u0000id', 'research-note', 'owner_other', null, createdAt, updatedAt, payload],
    ['research:one', 'bad\u0000kind', 'owner_other', null, createdAt, updatedAt, payload],
    ['research:one', 'research-note', 'bad\u0000lane', null, createdAt, updatedAt, payload],
    ['research:one', 'research-note', 'owner_other', 'bad\u0000subject', createdAt, updatedAt, payload],
    ['research:one', 'research-note', 'owner_other', null, 'not-a-date', updatedAt, payload],
    ['research:one', 'research-note', 'owner_other', null, createdAt, updatedAt, '{'],
    ['research:one', 'research-note', 'owner_other', null, createdAt, updatedAt,
      JSON.stringify({ id: 'different', kind: 'research-note', createdAt, updatedAt })]
  ];
  for (const values of invalid) {
    assert.throws(
      () => metered.prepareAdmitted('research-record-upsert', ...values),
      /bindings-not-admitted/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid research-record upserts must be rejected before provider prepare');
  await metered.prepareAdmitted('research-record-upsert',
    'research:one', 'research-note', 'owner_other', null, createdAt, updatedAt, payload
  ).run();
  assert.equal(providerPrepareCalls, 1);
  assert.equal(providerRunCalls, 1);
});

test('research record create-if-absent uses the admitted INSERT and preserves conflict semantics', async () => {
  const db = createD1();
  const clock = () => '2026-12-30T15:00:00.000Z';
  const repository = createD1ResearchRepository(db, { clock });
  const first = {
    id: 'research:integration-one',
    kind: 'research-note',
    lane: 'owner_other',
    subjectId: 'subject-one',
    createdAt: '2026-12-30T14:00:00.000Z',
    title: 'original durable record'
  };
  const created = await repository.createResearchRecordIfAbsent(first);
  assert.equal(created.created, true);
  assert.deepEqual(created.record, { ...first, updatedAt: clock() });

  const duplicate = await repository.createResearchRecordIfAbsent({
    ...first,
    title: 'must not overwrite the existing record'
  });
  assert.equal(duplicate.created, false);
  assert.deepEqual(duplicate.record, created.record);
  assert.deepEqual(await repository.getResearchRecord(first.id), created.record);
});

test('research learning record save admission rejects unsafe bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  let providerRunCalls = 0;
  const sql = 'INSERT INTO rusty_learning_records (id, post_id, observed_at, score, payload_json) VALUES (?, ?, ?, ?, ?)';
  const db = {
    prepare(statement) {
      providerPrepareCalls += 1;
      assert.equal(statement, sql);
      return {
        bind() {
          return { async run() { providerRunCalls += 1; return { meta: { changes: 1 } }; } };
        }
      };
    }
  };
  const metered = createMeteredD1Database(
    db, createD1UsageMeter(),
    { queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries()) }
  );
  const record = {
    id: 'learning:one',
    postId: 'post-one',
    observedAt: '2026-12-30T14:00:00.000Z',
    score: 0.75
  };
  const payload = JSON.stringify(record);
  const invalid = [
    ['', record.postId, record.observedAt, record.score, payload],
    [record.id, 'bad\u0000post', record.observedAt, record.score, payload],
    [record.id, record.postId, 'not-a-date', record.score, payload],
    [record.id, record.postId, record.observedAt, NaN, payload],
    [record.id, record.postId, record.observedAt, record.score, JSON.stringify({ ...record, id: 'other' })],
    [record.id, record.postId, record.observedAt, record.score, '{']
  ];
  for (const values of invalid) {
    assert.throws(
      () => metered.prepareAdmitted('research-learning-record-save', ...values),
      /bindings-not-admitted/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid learning record bindings must be rejected before provider prepare');
  await metered.prepareAdmitted('research-learning-record-save',
    record.id, record.postId, record.observedAt, record.score, payload
  ).run();
  assert.equal(providerPrepareCalls, 1);
  assert.equal(providerRunCalls, 1);
});

test('research learning record save uses the admitted INSERT and preserves saved record', async () => {
  const db = createD1();
  const repository = createD1ResearchRepository(db);
  const record = {
    id: 'learning:integration-one',
    postId: 'post-integration-one',
    observedAt: '2026-12-30T14:00:00.000Z',
    score: 0.8,
    note: 'bounded admission integration'
  };
  assert.equal(await repository.saveLearningRecord(record), record);
  const rows = await repository.listLearningRecords({ limit: 10 });
  assert.deepEqual(rows, [record]);
});


test('vote decision claim admission rejects unsafe bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  let runCalls = 0;
  let preparedSql = null;
  let preparedValues = null;
  const db = {
    prepare(sql) {
      providerPrepareCalls += 1;
      preparedSql = sql;
      return {
        bind(...values) {
          preparedValues = values;
          return {
            async run() {
              runCalls += 1;
              return { meta: { changes: 1 } };
            }
          };
        }
      };
    }
  };
  const repository = createD1ResearchRepository(db, {
    clock: () => '2026-12-30T15:16:00.000Z'
  });
  const valid = {
    id: 'vote-decision:post-1',
    kind: 'vote-decision',
    subjectId: 'post-1',
    createdAt: '2026-12-30T15:00:00.000Z',
    direction: 'up',
    targetType: 'post'
  };

  await assert.rejects(
    () => repository.claimVoteDecision({ ...valid, id: 'x'.repeat(161) }),
    /bindings-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid vote-decision IDs must be rejected before provider prepare');

  assert.equal(await repository.claimVoteDecision(valid), true);
  assert.equal(providerPrepareCalls, 1);
  assert.equal(runCalls, 1);
  assert.equal(preparedSql,
    'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING');
  assert.deepEqual(preparedValues.slice(0, 6), [
    valid.id, 'vote-decision', 'moltbook', valid.subjectId,
    valid.createdAt, '2026-12-30T15:16:00.000Z'
  ]);
  const payload = JSON.parse(preparedValues[6]);
  assert.equal(payload.id, valid.id);
  assert.equal(payload.status, 'pending');
  assert.equal(payload.direction, 'up');
  assert.equal(payload.targetType, 'post');
});
