import { MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS } from '../../src/domain/research-work-unit-limits.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1ResearchRepository } from '../../src/research/d1-research-repository.js';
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
          return { async first() { return selectedRow; } };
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
  assert.equal(dueConversations.length, 100);
  assert.ok(candidate, 'fresh discussion candidate should remain eligible');

  const discoveryQuery = captured.queries.find(item => item.sql.includes('joined_discussion_window'));
  const dueQuery = captured.queries.find(item => item.sql.includes('recent_joined') && item.sql.includes('due_joined'));
  const candidateQuery = captured.queries.find(item =>
    item.sql.includes("kind = 'discussion-candidate'") && item.values.length >= 8);
  assert.ok(discoveryQuery);
  assert.ok(dueQuery);
  assert.ok(candidateQuery);
  assert.ok(discoveryQuery.values.filter(value => value === 2000).length >= 3);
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
      createdAt, terminalSkip: false, draftQaAttemptCount: 0,
      draftAttemptCount: 0, nextAttemptAt: null, skipUntil: null
    };
    await insert.bind(id, 'discussion-candidate', 'moltbook', id, createdAt, createdAt,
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
  assert.equal(selected.createdAt, createdAt);
  assert.equal(selected.firstDiscoveredAt, '2026-12-29T20:00:00.000Z',
    'the selected result must retain its authoritative fresh discovery timestamp');

  const query = captured.queries.find(item =>
    item.sql.includes("kind = 'discussion-candidate'") && item.sql.includes('created_at >= ?'));
  assert.ok(query, 'candidate selection should use its indexed creation-time freshness range');
  assert.equal(query.values.at(-1), 1, 'without community history only one candidate is returned');
  const plan = await captured.explain(query);
  assert.match(plan, /idx_rusty_research_kind_created_id/u);
  assert.match(plan, /created_at>\?/u);
  assert.doesNotMatch(plan, /SCAN rusty_research_records(?! USING INDEX)/u);
});

test('Rusty self RSS context uses its narrow partial index and preserves cached ordering', async () => {
  const db = createD1();
  const insert = db.prepare(`INSERT INTO rusty_research_records
    (id,kind,lane,subject_id,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  const now = Date.parse('2026-12-29T22:00:00.000Z');
  const expectedIds = [];
  for (let index = 0; index < 2500; index += 1) {
    const kind = index % 20 === 0 ? 'discussion-candidate' : 'rss-item';
    const lane = index % 100 === 0 || index % 100 === 1 ? 'rusty_self' : 'external';
    const id = `research-record-${index}`;
    const createdAt = new Date(now - index * 1000).toISOString();
    const record = { id, kind, lane, createdAt, publishedAt: createdAt, title: `record ${index}` };
    await insert.bind(id, kind, lane, id, createdAt, createdAt, JSON.stringify(record)).run();
    if (kind === 'rss-item' && lane === 'rusty_self') expectedIds.push(id);
  }

  const captured = captureQueries(db);
  const repository = createD1ResearchRepository(db);
  const records = await repository.listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 10 });
  assert.deepEqual(records.map(record => record.id), expectedIds.slice(0, 10));

  const firstQueryCount = captured.queries.length;
  const smaller = await repository.listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 5 });
  assert.deepEqual(smaller.map(record => record.id), expectedIds.slice(0, 5));
  assert.equal(captured.queries.length, firstQueryCount, 'the existing in-memory top-N cache should serve a smaller repeat');

  const newest = {
    id: 'research-record-newest-rusty-rss',
    kind: 'rss-item',
    lane: 'rusty_self',
    createdAt: '2026-12-29T22:00:01.000Z',
    publishedAt: '2026-12-29T22:00:01.000Z'
  };
  await repository.saveResearchRecord(newest);
  const refreshed = await repository.listResearchRecords({ kind: 'rss-item', lane: 'rusty_self', limit: 10 });
  assert.equal(refreshed[0].id, newest.id, 'saving a new record should update the cached top-N view');
  assert.equal(captured.queries.filter(item => /^SELECT/u.test(item.sql.trim())).length, 1,
    'the updated cache should avoid a second D1 history read');

  const query = captured.queries.find(item => item.sql.includes('INDEXED BY idx_rusty_research_rss_self_created'));
  assert.match(query.sql, /INDEXED BY idx_rusty_research_rss_self_created/u);
  const plan = await captured.explain(query);
  assert.match(plan, /idx_rusty_research_rss_self_created/u);
  assert.doesNotMatch(plan, /USE TEMP B-TREE FOR ORDER BY/u);
});
