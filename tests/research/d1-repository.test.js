import test from 'node:test';
import { createD1 } from '../helpers/d1.js';
import assert from 'node:assert/strict';
import {
  createD1ResearchQueryCatalogueEntries,
  createD1ResearchRepository
} from '../../src/research/d1-research-repository.js';
import {
  createD1QueryCatalogue,
  createD1UsageMeter,
  createMeteredD1Database
} from '../../src/persistence/d1-usage-meter.js';
import { INITIAL_DISCUSSION_PROMPT_VERSION } from '../../src/research/discussion-candidate-policy.js';

function fakeD1() {
  const records = new Map(); const learning = new Map(); const schedules = new Map(); const calls = [];
  return {
    calls,
    async batch(statements) {
      const results = [];
      for (const statement of statements) results.push(await statement.run());
      return results;
    },
    prepare(sql) {
      return { bind(...values) {
        calls.push({ sql, values });
        return {
          async run() {
            let changes = 1;
            if (sql.startsWith('INSERT INTO rusty_research_records')) {
              const [id, kind, lane, subjectId, createdAt, updatedAt, payload] = values;
              if (sql.includes('ON CONFLICT(id) DO NOTHING') && records.has(id)) changes = 0;
              else records.set(id, { id, kind, lane, subject_id: subjectId, created_at: createdAt, updated_at: updatedAt, payload_json: payload });
            } else if (sql.startsWith('DELETE FROM rusty_research_records')) {
              changes = 0;
              if (sql.includes('id >= ? AND id < ?')) {
                const [lowerBound, upperBound] = values;
                for (const [id] of records) {
                  if (id >= lowerBound && id < upperBound) {
                    records.delete(id);
                    changes += 1;
                  }
                }
              } else if (sql.includes('kind = ? AND id = ?')) {
                const [kind, id] = values;
                if (records.get(id)?.kind === kind) {
                  records.delete(id);
                  changes = 1;
                }
              }
            } else if (sql.startsWith('UPDATE rusty_research_records')) {
              const [updatedAt, payload, id, expectedHeartbeatId] = values;
              const current = records.get(id);
              const currentPayload = current ? JSON.parse(current.payload_json) : null;
              if (!current || (sql.includes("json_extract(payload_json, '$.status') = 'deferred'") &&
                  (currentPayload.status !== 'deferred' ||
                   (currentPayload.requestHeartbeatId ?? '') === expectedHeartbeatId))) changes = 0;
              else {
                const parsed = JSON.parse(payload);
                records.set(id, { ...current, updated_at: updatedAt, payload_json: payload, kind: parsed.kind ?? current.kind, lane: parsed.lane ?? current.lane, subject_id: parsed.subjectId ?? current.subject_id, created_at: parsed.createdAt ?? current.created_at });
              }
            } else if (sql.includes('rusty_learning_records')) { const [id, postId, observedAt, score, payload] = values; if ([...learning.values()].some(x => x.post_id === postId)) throw new Error('UNIQUE constraint failed'); learning.set(id, { id, post_id: postId, observed_at: observedAt, score, payload_json: payload }); }
            else if (sql.includes('rusty_research_schedules')) schedules.set(values[0], values[1]);
            return { success: true, meta: { changes } };
          },
          async all() {
            if (sql.includes("kind = 'joined-conversation'") && sql.includes('LIMIT 1') && sql.includes('follow_up_count < ?')) {
              const completedKeys = JSON.parse(values.at(-1) ?? '[]');
              const excluded = new Set(completedKeys.filter(key => typeof key === 'string' && key.startsWith('conversation:')).map(key => key.slice('conversation:'.length)));
              const record = [...records.values()]
                .filter(item => item.kind === 'joined-conversation' && !excluded.has(item.id))
                .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))[0];
              if (!record) return { results: [] };
              const payload = JSON.parse(record.payload_json);
              return { results: [{
                id: record.id, status: payload.status ?? 'active',
                follow_up_count: payload.followUpCount ?? 0,
                next_check_at: payload.nextCheckAt ?? null,
                last_checked_at: payload.lastCheckedAt ?? null,
                joined_at: payload.joinedAt ?? null,
                created_at: payload.createdAt ?? record.created_at
              }] };
            }
            if (sql.includes("kind = 'discussion-candidate'") && sql.includes('LIMIT 1') && sql.includes('lastDraftReason')) {
              const completedKeys = JSON.parse(values[4] ?? '[]');
              const excluded = new Set(completedKeys.filter(key => typeof key === 'string' && key.startsWith('discussion-candidate:')).map(key => key.slice('discussion-candidate:'.length)));
              const record = [...records.values()]
                .filter(item => item.kind === 'discussion-candidate' && !excluded.has(item.id))
                .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))[0];
              if (!record) return { results: [] };
              const payload = JSON.parse(record.payload_json);
              return { results: [{
                id: record.id, score: payload.score ?? null,
                first_discovered_at: payload.firstDiscoveredAt ?? null,
                created_at: record.created_at, status: payload.status ?? null,
                last_draft_reason: payload.lastDraftReason ?? null,
                draft_qa_attempt_count: payload.draftQaAttemptCount ?? null,
                draft_attempt_count: payload.draftAttemptCount ?? null,
                draft_prompt_version: payload.draftPromptVersion ?? null,
                terminal_skip: payload.terminalSkip === true ? 1 : 0,
                skip_until: payload.skipUntil ?? null,
                next_attempt_at: payload.nextAttemptAt ?? null,
                last_draft_attempt_at: payload.lastDraftAttemptAt ?? null
              }] };
            }
            if (sql.includes('rusty_research_records') && sql.includes('WHERE id = ?')) {
              const record = records.get(values[0]);
              return { results: record ? [{ payload_json: record.payload_json }] : [] };
            }
            if (sql.includes('rusty_research_schedules') && sql.includes('WHERE name = ?')) {
              return { results: schedules.has(values[0]) ? [{ next_at: schedules.get(values[0]) }] : [] };
            }
            if (sql.includes('candidate_window AS MATERIALIZED')) {
              const [kindValue, laneValue, fetchLimit] = values;
              const candidates = [...records.values()]
                .filter(record => record.kind === kindValue)
                .sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
                .slice(0, 2001);
              const matching = candidates.filter(record => record.lane === laneValue)
                .slice(0, Number(fetchLimit));
              if (!matching.length) {
                return { results: [{ candidate_count: candidates.length, payload_json: null }] };
              }
              return { results: matching.map(record => ({
                candidate_count: candidates.length,
                payload_json: record.payload_json
              })) };
            }
            if (sql.includes("json_extract(payload_json, '$.score')")) {
              return { results: [...records.values()]
                .filter(x => x.kind === 'discussion-candidate')
                .sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id))
                .slice(0, Number(values.at(-1)))
                .map(x => {
                  const payload = JSON.parse(x.payload_json);
                  return {
                    id: x.id,
                    score: payload.score ?? null,
                    first_discovered_at: payload.firstDiscoveredAt ?? null,
                    submolt: payload.submolt ?? null,
                    created_at: x.created_at,
                    status: payload.status ?? null,
                    last_draft_reason: payload.lastDraftReason ?? null,
                    draft_qa_attempt_count: payload.draftQaAttemptCount ?? null,
                    draft_attempt_count: payload.draftAttemptCount ?? null,
                    draft_prompt_version: payload.draftPromptVersion ?? null,
                    terminal_skip: payload.terminalSkip === true ? 1 : 0,
                    skip_until: payload.skipUntil ?? null,
                    next_attempt_at: payload.nextAttemptAt ?? null,
                    last_draft_attempt_at: payload.lastDraftAttemptAt ?? null
                  };
                }) };
            }
            if (sql.includes('rusty_research_records')) {
              let rows = [...records.values()];
              let index = 0;
              const kindValue = sql.includes('kind = ?') ? values[index++] : null;
              const laneValue = sql.includes('lane = ?') ? values[index++] : null;
              if (kindValue !== null) rows = rows.filter(x => x.kind === kindValue);
              if (laneValue !== null) rows = rows.filter(x => x.lane === laneValue);
              return { results: rows.sort((a,b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id)).slice(0, values[index]).map(x => ({ payload_json: x.payload_json })) };
            }
            if (sql.includes('rusty_learning_records')) return { results: [...learning.values()].slice(0, values[0]).map(x => ({ payload_json: x.payload_json })) };
            return { results: [] };
          },
          async first() {
            if (sql.includes("kind = 'joined-conversation'") && sql.includes('LIMIT 1') && sql.includes('follow_up_count < ?')) {
              const completedKeys = JSON.parse(values.at(-1) ?? '[]');
              const excluded = new Set(completedKeys.filter(key => typeof key === 'string' && key.startsWith('conversation:')).map(key => key.slice('conversation:'.length)));
              const record = [...records.values()]
                .filter(item => item.kind === 'joined-conversation' && !excluded.has(item.id))
                .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))[0];
              if (!record) return null;
              const payload = JSON.parse(record.payload_json);
              return {
                id: record.id, status: payload.status ?? 'active',
                follow_up_count: payload.followUpCount ?? 0,
                next_check_at: payload.nextCheckAt ?? null,
                last_checked_at: payload.lastCheckedAt ?? null,
                joined_at: payload.joinedAt ?? null,
                created_at: payload.createdAt ?? record.created_at
              };
            }
            if (sql.includes("kind = 'discussion-candidate'") && sql.includes('LIMIT 1') && sql.includes('lastDraftReason')) {
              const completedKeys = JSON.parse(values[4] ?? '[]');
              const excluded = new Set(completedKeys.filter(key => typeof key === 'string' && key.startsWith('discussion-candidate:')).map(key => key.slice('discussion-candidate:'.length)));
              const record = [...records.values()]
                .filter(item => item.kind === 'discussion-candidate' && !excluded.has(item.id))
                .sort((a, b) => b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id))[0];
              if (!record) return null;
              const payload = JSON.parse(record.payload_json);
              return {
                id: record.id, score: payload.score ?? null,
                first_discovered_at: payload.firstDiscoveredAt ?? null,
                created_at: record.created_at, status: payload.status ?? null,
                last_draft_reason: payload.lastDraftReason ?? null,
                draft_qa_attempt_count: payload.draftQaAttemptCount ?? null,
                draft_attempt_count: payload.draftAttemptCount ?? null,
                draft_prompt_version: payload.draftPromptVersion ?? null,
                terminal_skip: payload.terminalSkip === true ? 1 : 0,
                skip_until: payload.skipUntil ?? null,
                next_attempt_at: payload.nextAttemptAt ?? null,
                last_draft_attempt_at: payload.lastDraftAttemptAt ?? null
              };
            }
            if (sql.includes('rusty_research_records')) {
              const record = records.get(values[0]);
              return record ? { payload_json: record.payload_json } : null;
            }
            return schedules.has(values[0]) ? { next_at: schedules.get(values[0]) } : null;
          }
        };
      } };
    }
  };
}

test('D1 discovery context can omit candidate inventory for a selected candidate work unit', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db);
  const context = await repo.listDiscussionDiscoveryContext({ limit: 2000, includeCandidates: false });
  assert.deepEqual(context.candidates, []);
  const query = db.calls.at(-1);
  assert.match(query.sql, /discussion_candidate_window AS/u);
  assert.ok(query.sql.includes('SELECT NULL AS id, NULL AS created_at, NULL AS subject_id, NULL AS payload_json'));
  assert.ok(query.sql.includes('WHERE 0'));
  assert.doesNotMatch(query.sql, /discussion_candidate_window[\s\S]*?LIMIT \?/u);
  assert.deepEqual(query.values, [2001, 2001, 2001]);
});

test('D1 discovery plan claims are atomic and do not overwrite the first scan descriptor set', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-22T01:00:00.000Z' });
  const plan = {
    id: 'discussion-source-plan:scan-1797901200000',
    kind: 'discussion-discovery-plan',
    lane: 'owner_other',
    subjectId: 'scan-1797901200000',
    createdAt: '2026-12-22T01:00:00.000Z',
    scanId: 'scan-1797901200000',
    workProfile: 'b',
    sources: [{ sourceId: 'posts:new', type: 'posts' }]
  };
  const first = await repo.createResearchRecordIfAbsent(plan);
  const second = await repo.createResearchRecordIfAbsent({
    ...plan,
    workProfile: 'a',
    sources: [{ sourceId: 'posts:hot', type: 'posts' }]
  });
  assert.equal(first.created, true);
  assert.equal(second.created, false);
  assert.equal(second.record.workProfile, 'b');
  assert.deepEqual(second.record.sources, plan.sources);
  assert.equal(db.calls.filter(call => call.sql.includes('ON CONFLICT(id) DO NOTHING')).length, 2);
});

test('D1 claims a deferred source retry once for a new heartbeat', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-22T01:15:00.000Z' });
  const id = 'discussion-source:scan-1797885000000:search:broad';
  await repo.saveResearchRecord({
    id,
    kind: 'discussion-discovery-source',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    status: 'deferred',
    requestHeartbeatId: 'heartbeat-old',
    sourceId: 'search:broad'
  });
  const retry = {
    id,
    kind: 'discussion-discovery-source',
    lane: 'owner_other',
    createdAt: '2026-12-21T20:30:00.000Z',
    status: 'reserved',
    requestHeartbeatId: 'heartbeat-new',
    sourceId: 'search:broad'
  };
  const first = await repo.claimDeferredResearchRecordRetry(retry);
  const second = await repo.claimDeferredResearchRecordRetry({
    ...retry, requestHeartbeatId: 'heartbeat-another'
  });
  assert.equal(first.claimed, true);
  assert.equal(first.record.status, 'reserved');
  assert.equal(first.record.requestHeartbeatId, 'heartbeat-new');
  assert.equal(second.claimed, false);
  assert.equal(second.record.requestHeartbeatId, 'heartbeat-new');
});
test('D1 adapter loads one selected research record by its primary key', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-21T20:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'discussion-candidate:selected', kind: 'discussion-candidate', lane: 'moltbook',
    subjectId: 'selected', createdAt: '2026-12-21T19:00:00.000Z', score: 9
  });
  const beforeReads = db.calls.length;
  const found = await repo.getResearchRecord('discussion-candidate:selected');
  assert.equal(found.subjectId, 'selected');
  assert.equal(db.calls.length, beforeReads + 1);
  assert.match(db.calls.at(-1).sql, /WHERE id = \? LIMIT 1/u);
  assert.deepEqual(db.calls.at(-1).values, ['discussion-candidate:selected']);
  assert.equal(await repo.getResearchRecord('missing-record'), null);
  await assert.rejects(repo.getResearchRecord('bad\u0000id'), /valid research record ID/u);
});

test('D1 selects one due joined conversation and excludes completed unit IDs', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db);
  await repo.saveResearchRecord({
    id: 'thread:one', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: 'post-one', createdAt: '2026-12-21T19:00:00.000Z',
    joinedAt: '2026-12-21T18:00:00.000Z', followUpCount: 1,
    nextCheckAt: '2026-12-21T20:00:00.000Z', status: 'active'
  });
  const conversation = await repo.getNextJoinedConversationWorkUnit({
    now: '2026-12-21T22:00:00.000Z',
    maxFollowUps: 3,
    completedWorkUnitKeys: ['discussion-candidate:candidate:one', 'conversation:thread:old']
  });
  assert.equal(conversation.id, 'thread:one');
  assert.equal(conversation.kind, 'joined-conversation');
  assert.equal(conversation.followUpCount, 1);
  const query = db.calls.at(-1);
  assert.match(query.sql, /follow_up_count < \?/u);
  assert.match(query.sql, /nextCheckAt/u);
  assert.match(query.sql, /json_each\(\?\)/u);
  assert.match(query.sql, /ORDER BY[\s\S]*LIMIT 1/u);
  assert.deepEqual(query.values, [
    3, 3, '2026-12-21T22:00:00.000Z',
    JSON.stringify(['discussion-candidate:candidate:one', 'conversation:thread:old'])
  ]);
  await assert.rejects(repo.getNextJoinedConversationWorkUnit({ now: 'bad-date' }), /valid timestamp/u);
});

test('D1 selects one eligible discussion candidate and excludes completed unit IDs', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-21T22:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'candidate:one', kind: 'discussion-candidate', lane: 'moltbook',
    subjectId: 'post-one', createdAt: '2026-12-21T19:00:00.000Z',
    score: 8.5, firstDiscoveredAt: '2026-12-21T18:00:00.000Z',
    // Missing status/terminal flags are eligible just as the JS policy treats them.
  });
  const candidate = await repo.getNextDiscussionCandidateWorkUnit({
    now: '2026-12-21T22:00:00.000Z',
    completedWorkUnitKeys: ['conversation:thread:one', 'discussion-candidate:candidate:old']
  });
  assert.equal(candidate.id, 'candidate:one');
  assert.equal(candidate.kind, 'discussion-candidate');
  const query = db.calls.at(-1);
  assert.match(query.sql, /ORDER BY[\s\S]*LIMIT \?/u);
  assert.match(query.sql, /lastDraftReason/u);
  assert.ok(query.sql.includes("COALESCE(json_type(payload_json, '$.terminalSkip') = 'true', 0)"));
  assert.match(query.sql, /skipUntil/u);
  assert.match(query.sql, /nextAttemptAt/u);
  assert.match(query.sql, /json_each\(\?\)/u);
  assert.match(query.sql, /WHERE kind = 'discussion-candidate'[\s\S]*AND created_at >= \?[\s\S]*julianday\(CASE[\s\S]*sourceCreatedAt[\s\S]*firstDiscoveredAt[\s\S]*created_at/u);
  assert.deepEqual(query.values, [
    '2026-12-18T22:00:00.000Z',
    JSON.stringify(['conversation:thread:one', 'discussion-candidate:candidate:old']),
    2000,
    '2026-12-18T22:00:00.000Z',
    INITIAL_DISCUSSION_PROMPT_VERSION,
    '2026-12-21T22:00:00.000Z',
    '2026-12-21T22:00:00.000Z',
    '2026-12-21T22:00:00.000Z',
    1
  ]);
  await assert.rejects(repo.getNextDiscussionCandidateWorkUnit({ now: 'bad-date' }), /valid timestamp/u);
});

test('D1 adapter returns compact candidate scheduling projections without loading payloads', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-21T20:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'candidate:one', kind: 'discussion-candidate', lane: 'moltbook',
    subjectId: 'post-one', createdAt: '2026-12-21T19:00:00.000Z',
    score: 8.5, firstDiscoveredAt: '2026-12-21T18:00:00.000Z',
    status: 'ai-skipped', lastDraftReason: 'ai-request-failed',
    draftAttemptCount: 1, draftQaAttemptCount: 0,
    draftPromptVersion: 'old', terminalSkip: false,
    skipUntil: '2026-12-21T19:30:00.000Z',
    nextAttemptAt: '2026-12-21T19:45:00.000Z'
  });
  const rows = await repo.listDiscussionCandidateWorkUnits({ limit: 10 });
  assert.deepEqual(rows, [{
    id: 'candidate:one', kind: 'discussion-candidate', score: 8.5,
    firstDiscoveredAt: '2026-12-21T18:00:00.000Z',
    createdAt: '2026-12-21T19:00:00.000Z', status: 'ai-skipped',
    lastDraftReason: 'ai-request-failed', draftQaAttemptCount: 0,
    draftAttemptCount: 1, draftPromptVersion: 'old', terminalSkip: false,
    skipUntil: '2026-12-21T19:30:00.000Z',
    nextAttemptAt: '2026-12-21T19:45:00.000Z',
    lastDraftAttemptAt: null, submolt: null
  }]);
  const query = db.calls.at(-1);
  assert.match(query.sql, /json_extract\(payload_json, '\$\.score'\)/u);
  assert.match(query.sql, /WHERE kind = 'discussion-candidate'/u);
  assert.deepEqual(query.values, [10]);
  assert.deepEqual(await repo.listDiscussionCandidateWorkUnits({ limit: 0 }), []);
});

test('D1 adapter saves and filters research with bound values', async () => {
  const db = fakeD1(); const repo = createD1ResearchRepository(db, { clock: () => '2026-12-07T10:00:00.000Z' });
  await repo.saveResearchRecord({ id: 'one', kind: 'agent-candidate', lane: 'moltbook', subjectId: 'a', createdAt: '2026-12-07T09:00:00.000Z' });
  await repo.saveResearchRecord({ id: 'two', kind: 'rss-item', lane: 'owner_factory', subjectId: 'b', createdAt: '2026-12-07T09:01:00.000Z' });
  const found = await repo.listResearchRecords({ kind: 'agent-candidate', lane: 'moltbook', limit: 5 });
  if (found.length !== 1) process.stdout.write(JSON.stringify(db.calls) + '\n');
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 'one');
  assert.equal(db.calls.every(call => !call.sql.includes('agent-candidate')), true);
});

test('research cache incorporates local saves without another D1 history read', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'rss-one', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:00:00.000Z', title: 'First item'
  });
  const first = await repo.listResearchRecords({ kind: 'rss-item', limit: 10 });
  assert.deepEqual(first.map(item => item.id), ['rss-one']);
  const historyReads = () => db.calls.filter(call =>
    call.sql.startsWith('SELECT payload_json FROM rusty_research_records')
  ).length;
  assert.equal(historyReads(), 1);

  const secondSaved = await repo.saveResearchRecord({
    id: 'rss-two', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:30:00.000Z', title: 'Second item'
  });
  secondSaved.title = 'caller mutation must not leak into cache';
  const second = await repo.listResearchRecords({ kind: 'rss-item', limit: 10 });
  assert.deepEqual(second.map(item => item.id), ['rss-two', 'rss-one']);
  assert.equal(second[0].title, 'Second item');
  assert.equal(historyReads(), 1, 'a local save should update the cached bounded view instead of rescanning D1');
});

test('research cache stays warm across atomic task claims and updates', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  const queued = await repo.saveResearchRecord({
    id: 'task-one', kind: 'research-task', lane: 'moltbook',
    createdAt: '2026-12-15T17:00:00.000Z', status: 'queued'
  });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'research-task', limit: 10 })).map(item => item.status), ['queued']);
  const historyReads = () => db.calls.filter(call =>
    call.sql.startsWith('SELECT payload_json FROM rusty_research_records')
  ).length;
  assert.equal(historyReads(), 1);

  const claimed = await repo.claimResearchRecord('task-one', queued.updatedAt, {
    ...queued, status: 'in_progress', claimedAt: '2026-12-15T18:00:00.000Z',
    claimToken: 'claim-one', claimExpiresAt: '2026-12-15T18:05:00.000Z'
  });
  assert.equal(claimed.status, 'in_progress');
  assert.deepEqual((await repo.listResearchRecords({ kind: 'research-task', limit: 10 })).map(item => item.status), ['in_progress']);
  assert.equal(historyReads(), 1, 'claiming a cached task should update the local view, not rescan D1');

  const updated = await repo.updateClaimedResearchRecord('task-one', 'claim-one', {
    ...claimed, status: 'completed', claimToken: null, claimedBy: null, claimExpiresAt: null, completedAt: '2026-12-15T18:01:00.000Z'
  });
  assert.equal(updated.status, 'completed');
  assert.deepEqual((await repo.listResearchRecords({ kind: 'research-task', limit: 10 })).map(item => item.status), ['completed']);
  assert.equal(historyReads(), 1, 'updating a cached task should keep the bounded research view warm');
});

test('research cache refills an incomplete top-N view when a saved record leaves its filter', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'rss-older', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:00:00.000Z', title: 'Older item'
  });
  await repo.saveResearchRecord({
    id: 'rss-newer', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:30:00.000Z', title: 'Newer item'
  });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 1 })).map(item => item.id), ['rss-newer']);
  const historyReads = () => db.calls.filter(call =>
    call.sql.startsWith('SELECT payload_json FROM rusty_research_records')
  ).length;
  assert.equal(historyReads(), 1);

  await repo.saveResearchRecord({
    id: 'rss-newer', kind: 'discussion-candidate', lane: 'owner_factory',
    createdAt: '2026-12-15T17:30:00.000Z', title: 'Reclassified item'
  });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 1 })).map(item => item.id), ['rss-older']);
  assert.equal(historyReads(), 2, 'an incomplete top-N cache must refill from D1 when its cached row leaves the filter');
});

test('research cache repositions changed records without another D1 history read', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'cache-a', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:00:00.000Z', title: 'A'
  });
  await repo.saveResearchRecord({
    id: 'cache-b', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:30:00.000Z', title: 'B'
  });
  const historyReads = () => db.calls.filter(call =>
    call.sql.startsWith('SELECT payload_json FROM rusty_research_records')
  ).length;
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 10 })).map(item => item.id), ['cache-b', 'cache-a']);
  assert.equal(historyReads(), 1);

  await repo.saveResearchRecord({
    id: 'cache-a', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:45:00.000Z', title: 'A moved newer'
  });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 10 })).map(item => item.id), ['cache-a', 'cache-b']);

  await repo.saveResearchRecord({
    id: 'cache-a', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T16:30:00.000Z', title: 'A moved older'
  });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 10 })).map(item => item.id), ['cache-b', 'cache-a']);
  assert.equal(historyReads(), 1, 'a complete cached view can be re-ordered without another D1 read');
});

test('research cache refills an incomplete top-N view when a cached record moves older', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  for (const [id, minute] of [['cache-a', '17:00'], ['cache-b', '17:30'], ['cache-c', '18:00']]) {
    await repo.saveResearchRecord({
      id, kind: 'rss-item', lane: 'owner_factory',
      createdAt: '2026-12-15T' + minute + ':00.000Z'
    });
  }
  const historyReads = () => db.calls.filter(call =>
    call.sql.startsWith('SELECT payload_json FROM rusty_research_records')
  ).length;
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 2 })).map(item => item.id), ['cache-c', 'cache-b']);
  assert.equal(historyReads(), 1);

  await repo.saveResearchRecord({
    id: 'cache-c', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T16:00:00.000Z'
  });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 2 })).map(item => item.id), ['cache-b', 'cache-a']);
  assert.equal(historyReads(), 2, 'an incomplete top-N view must refill when a cached row moves behind its cutoff');
});

test('research cache marks a complete view incomplete when local inserts overflow its limit', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  await repo.saveResearchRecord({
    id: 'overflow-a', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:00:00.000Z'
  });
  const historyReads = () => db.calls.filter(call =>
    call.sql.startsWith('SELECT payload_json FROM rusty_research_records')
  ).length;
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 2 })).map(item => item.id), ['overflow-a']);
  assert.equal(historyReads(), 1);

  await repo.saveResearchRecord({
    id: 'overflow-b', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T17:30:00.000Z'
  });
  await repo.saveResearchRecord({
    id: 'overflow-c', kind: 'rss-item', lane: 'owner_factory',
    createdAt: '2026-12-15T18:00:00.000Z'
  });
  await repo.saveResearchRecord({
    id: 'overflow-c', kind: 'discussion-candidate', lane: 'owner_factory',
    createdAt: '2026-12-15T18:00:00.000Z'
  });

  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 2 })).map(item => item.id), ['overflow-b', 'overflow-a']);
  assert.equal(historyReads(), 2, 'the cache must refill after an overflowing top-N entry leaves its filter');
});

test('D1 adapter stores schedules and prevents duplicate learning for one post', async () => {
  const repo = createD1ResearchRepository(fakeD1());
  await repo.setSchedule('rss', '2026-12-07T11:00:00Z');
  assert.equal(await repo.getSchedule('rss'), '2026-12-07T11:00:00.000Z');
  const learning = { id: 'learning:one', postId: 'post-one', observedAt: '2026-12-07T10:00:00Z', score: 0.4 };
  await repo.saveLearningRecord(learning);
  await assert.rejects(() => repo.saveLearningRecord(learning), /UNIQUE/);
  assert.equal((await repo.listLearningRecords())[0].postId, 'post-one');
});


test('vote decision claims are atomic and unique per target', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-09T21:00:00.000Z' });
  const decision = {
    id: 'moltbook-vote:post:post-1',
    kind: 'vote-decision',
    subjectId: 'post:post-1',
    targetType: 'post',
    targetId: 'post-1',
    direction: 'up',
    reason: 'high-platform-quality-score-and-interest-match',
    createdAt: '2026-12-09T21:00:00.000Z',
    status: 'pending'
  };
  assert.equal(await repo.claimVoteDecision(decision), true);
  assert.equal(await repo.claimVoteDecision(decision), false);
  assert.equal(db.calls.filter(call => call.sql.includes('ON CONFLICT(id) DO NOTHING')).length, 2);
});

test('research cache uses deterministic bytewise ordering for equal timestamps', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-15T18:00:00.000Z' });
  const createdAt = '2026-12-15T17:30:00.000Z';
  await repo.saveResearchRecord({ id: 'record-a', kind: 'rss-item', lane: 'owner_factory', createdAt });
  assert.deepEqual((await repo.listResearchRecords({ kind: 'rss-item', limit: 10 })).map(item => item.id), ['record-a']);

  await repo.saveResearchRecord({ id: 'record-c', kind: 'rss-item', lane: 'owner_factory', createdAt });
  await repo.saveResearchRecord({ id: 'record-b', kind: 'rss-item', lane: 'owner_factory', createdAt });
  assert.deepEqual(
    (await repo.listResearchRecords({ kind: 'rss-item', limit: 10 })).map(item => item.id),
    ['record-c', 'record-b', 'record-a']
  );
});

test('discussion discovery cleanup deletes only source and plan checkpoints for one heartbeat', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-21T22:00:00.000Z' });
  const heartbeatId = 'rusty-online-20261221214500000';
  await repo.saveResearchRecord({
    id: 'discussion-source:' + heartbeatId + ':posts:new',
    kind: 'discussion-discovery-source', lane: 'owner_other',
    createdAt: '2026-12-21T21:45:00.000Z', heartbeatId, sourceId: 'posts:new'
  });
  await repo.saveResearchRecord({
    id: 'discussion-source-plan:' + heartbeatId,
    kind: 'discussion-discovery-plan', lane: 'owner_other',
    createdAt: '2026-12-21T21:45:00.000Z', heartbeatId
  });
  await repo.saveResearchRecord({
    id: 'discussion-source:another-heartbeat:posts:hot',
    kind: 'discussion-discovery-source', lane: 'owner_other',
    createdAt: '2026-12-21T21:45:00.000Z', heartbeatId: 'another-heartbeat', sourceId: 'posts:hot'
  });
  assert.equal(await repo.deleteDiscussionDiscoveryCheckpoints(heartbeatId), 2);
  assert.equal(await repo.getResearchRecord('discussion-source:' + heartbeatId + ':posts:new'), null);
  assert.equal(await repo.getResearchRecord('discussion-source-plan:' + heartbeatId), null);
  assert.ok(await repo.getResearchRecord('discussion-source:another-heartbeat:posts:hot'));
});

test('discussion discovery finalization atomically stores its marker and next scan schedule', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-21T23:05:00.000Z' });
  const heartbeatId = 'scan-1797901200000';
  await repo.saveResearchRecord({
    id: 'discussion-source:' + heartbeatId + ':posts:new',
    kind: 'discussion-discovery-source', lane: 'owner_other',
    createdAt: '2026-12-22T01:00:00.000Z', heartbeatId, sourceId: 'posts:new', posts: []
  });
  await repo.saveResearchRecord({
    id: 'discussion-source-plan:' + heartbeatId,
    kind: 'discussion-discovery-plan', lane: 'owner_other',
    createdAt: '2026-12-22T01:00:00.000Z', heartbeatId, scanId: heartbeatId,
    workProfile: 'b', sources: [{ sourceId: 'posts:new', type: 'posts' }]
  });
  const saved = await repo.completeDiscussionDiscovery({
    heartbeatId,
    workProfile: 'b',
    createdAt: '2026-12-21T21:45:00.000Z',
    nextScanAt: '2026-12-21T22:00:00.000Z',
    discussionCandidatesSaved: 4,
    sourceDiagnostics: [{ source: 'posts:new', status: 'available', itemCount: 3 }],
    subrequestBudgetSnapshot: {
      version: 1, scopeId: heartbeatId, workProfile: 'b', lanes: {}
    }
  });
  assert.equal(saved.kind, 'discussion-discovery-finalized');
  assert.equal(saved.heartbeatId, heartbeatId);
  assert.equal(await repo.getSchedule('discussions'), '2026-12-21T22:00:00.000Z');
  assert.equal((await repo.getResearchRecord(saved.id)).discussionCandidatesSaved, 4);
  assert.equal(await repo.getResearchRecord('discussion-source:' + heartbeatId + ':posts:new'), null);
  assert.equal(await repo.getResearchRecord('discussion-source-plan:' + heartbeatId), null);
  assert.equal(db.calls.filter(call =>
    call.sql.includes('INSERT INTO rusty_research_records') ||
    call.sql.includes('INSERT INTO rusty_research_schedules')
  ).length >= 2, true);
});
test('research selection query catalogue rejects malformed bindings before provider prepare', () => {
  const providerCalls = [];
  const provider = {
    prepare(sql) {
      providerCalls.push({ method: 'prepare', sql });
      throw new Error('provider prepare must not run for invalid research bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createD1UsageMeter(), {
    queryCatalogue: createD1QueryCatalogue(createD1ResearchQueryCatalogueEntries())
  });
  const timestamp = '2026-12-30T18:00:00.000Z';
  const rejected = [
    ['research-discussion-discovery-context-with-candidates-read', 2002, 10, 10, timestamp, 10],
    ['research-discussion-discovery-context-without-candidates-read', 10, 10, 2002],
    ['research-due-joined-conversations-read', 2000, 3, 4, timestamp, 10],
    ['research-next-joined-conversation-work-unit-read', 3, 3, timestamp, '{bad-json'],
    ['research-next-discussion-candidate-work-unit-read',
      timestamp, 10, timestamp, 'wrong-prompt-version', timestamp, timestamp, timestamp, '[]', 1],
    ['research-discussion-candidate-work-units-read', 2001]
  ];
  for (const [queryId, ...values] of rejected) {
    assert.throws(
      () => metered.prepareAdmitted(queryId, ...values),
      /d1-query-bindings-not-admitted/u
    );
  }
  assert.deepEqual(providerCalls, [],
    'all six malformed research query shapes must be rejected before provider prepare');
});


test('research and learning history reads use composite indexes without temporary ordering', async () => {
  const db = createD1();
  const researchPlan = await db.prepare(
    'EXPLAIN QUERY PLAN SELECT payload_json FROM rusty_research_records WHERE lane = ? ORDER BY created_at DESC, id DESC LIMIT ?'
  ).bind('owner_factory', 20).all();
  const learningPlan = await db.prepare(
    'EXPLAIN QUERY PLAN SELECT payload_json FROM rusty_learning_records ORDER BY observed_at DESC, id DESC LIMIT ?'
  ).bind(20).all();
  const researchDetails = researchPlan.results.map(row => row.detail).join(' ');
  const learningDetails = learningPlan.results.map(row => row.detail).join(' ');
  assert.match(researchDetails, /idx_rusty_research_lane_created_id/u);
  assert.match(learningDetails, /idx_rusty_learning_observed_id/u);
  assert.doesNotMatch(researchDetails + learningDetails, /USE TEMP B-TREE FOR ORDER BY/u);
});


test('discussion discovery query windows use the indexed kind/created history path', async () => {
  const db = createD1();
  const originalPrepare = db.prepare.bind(db);
  const captured = [];
  db.prepare = sql => {
    const prepared = originalPrepare(sql);
    if (!sql.includes('WITH joined_discussion_window AS')) return prepared;
    return {
      bind(...values) {
        captured.push({ sql, values });
        return prepared.bind(...values);
      }
    };
  };
  const repo = createD1ResearchRepository(db);
  const since = '2026-12-30T00:00:00.000Z';
  await repo.listDiscussionDiscoveryContext({ limit: 2000, includeCandidates: true, since });
  await repo.listDiscussionDiscoveryContext({ limit: 2000, includeCandidates: false, since });
  assert.equal(captured.length, 2, 'both bounded discovery query variants must be captured');

  for (const [index, query] of captured.entries()) {
    const plan = await originalPrepare('EXPLAIN QUERY PLAN ' + query.sql).bind(...query.values).all();
    const details = plan.results.map(row => row.detail);
    const indexedWindows = details.filter(detail =>
      detail.includes('SEARCH rusty_research_records USING INDEX idx_rusty_research_kind_created_id')
    );
    const expectedWindows = index === 0 ? 4 : 3;
    assert.equal(indexedWindows.length, expectedWindows,
      'each active source CTE must use the existing kind/created composite index: ' + details.join(' | '));
    const researchScans = details.filter(detail => detail.includes('SCAN rusty_research_records'));
    if (index === 0) {
      assert.equal(researchScans.length, 0,
        'all four active source windows must use bounded kind/created index searches: ' + details.join(' | '));
    } else {
      assert.ok(query.sql.includes('SELECT NULL AS id, NULL AS created_at, NULL AS subject_id, NULL AS payload_json'));
      assert.ok(query.sql.includes('WHERE 0'),
        'the no-candidate query must use a constant zero-row candidate CTE');
      assert.equal(researchScans.length, 0,
        'the no-candidate query must not scan the research history table: ' + details.join(' | '));
    }
    assert.deepEqual(query.values, index === 0
      ? [2001, 2001, 2001, since, 2001]
      : [2001, 2001, 2001]);
  }
});

test('joined-conversation selectors use the kind/created index for both bounded source windows', async () => {
  const db = createD1();
  const originalPrepare = db.prepare.bind(db);
  const captured = [];
  db.prepare = sql => {
    const prepared = originalPrepare(sql);
    if (!sql.includes('WITH recent_joined AS')) return prepared;
    return {
      bind(...values) {
        captured.push({ sql, values });
        prepared.bind(...values);
        return this;
      },
      async all() { return prepared.all(); },
      async first() { return prepared.first(); },
      async run() { return prepared.run(); }
    };
  };
  const repo = createD1ResearchRepository(db);
  const now = '2026-12-31T03:17:00.000Z';
  await repo.listDueJoinedConversations({ now, limit: 20, maxFollowUps: 3 });
  await repo.getNextJoinedConversationWorkUnit({ now, maxFollowUps: 3 });
  assert.equal(captured.length, 2, 'both joined-conversation selectors must be captured');

  for (const query of captured) {
    assert.ok(query.sql.includes("WHERE kind = 'joined-conversation'"));
    assert.match(query.sql, /ORDER BY created_at DESC, id DESC/u);
    const plan = await originalPrepare('EXPLAIN QUERY PLAN ' + query.sql).bind(...query.values).all();
    const details = plan.results.map(row => row.detail);
    const planText = details.join(' | ');
    assert.match(planText,
      /SEARCH rusty_research_records USING (?:COVERING )?INDEX idx_rusty_research_kind_created_id/u,
      'the bounded joined-conversation source must seek the deployed kind/created index: ' + planText);
    assert.doesNotMatch(planText, /SCAN rusty_research_records/u,
      'the source window must not scan unrelated research-history kinds: ' + planText);
    assert.doesNotMatch(planText, /USING INDEX idx_rusty_research_created_id/u,
      'the general created-at index is not a substitute for the kind/created seek: ' + planText);
  }
});



test('joined-conversation selectors use the bounded kind/created composite index', async () => {
  const db = createD1();
  const originalPrepare = db.prepare.bind(db);
  const captured = [];
  db.prepare = sql => {
    const statement = originalPrepare(sql);
    return {
      bind(...values) {
        captured.push({ sql, values });
        statement.bind(...values);
        return statement;
      }
    };
  };
  const repo = createD1ResearchRepository(db);
  const now = '2026-12-30T18:00:00.000Z';
  await repo.listDueJoinedConversations({ now, limit: 20, maxFollowUps: 3 });
  await repo.getNextJoinedConversationWorkUnit({
    now, maxFollowUps: 3, completedWorkUnitKeys: []
  });

  const queries = captured.filter(query => query.sql.includes('WITH recent_joined AS'));
  assert.equal(queries.length, 2,
    'both due-conversation selectors must execute their exact bounded source query');
  for (const query of queries) {
    assert.match(query.sql,
      /FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id/u);
    const plan = await originalPrepare('EXPLAIN QUERY PLAN ' + query.sql)
      .bind(...query.values).all();
    const details = plan.results.map(row => row.detail);
    assert.ok(details.some(detail =>
      detail.includes('SEARCH rusty_research_records USING INDEX idx_rusty_research_kind_created_id')
    ), 'the joined-conversation source must use the kind/created index: ' + details.join(' | '));
    assert.equal(details.some(detail =>
      detail.includes('SCAN rusty_research_records')
    ), false, 'neither joined-conversation selector may scan research history: ' + details.join(' | '));
  }
});
