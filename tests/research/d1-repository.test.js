import test from 'node:test';
import assert from 'node:assert/strict';
import { createD1ResearchRepository } from '../../src/research/d1-research-repository.js';

function fakeD1() {
  const records = new Map(); const learning = new Map(); const schedules = new Map(); const calls = [];
  return {
    calls,
    prepare(sql) {
      return { bind(...values) {
        calls.push({ sql, values });
        return {
          async run() {
            let changes = 1;
            if (sql.startsWith('INSERT INTO rusty_research_records')) {
              const [id, kind, lane, subjectId, createdAt, updatedAt, payload, conversationStatus, nextCheckAt, followUpCount] = values;
              if (sql.includes('ON CONFLICT(id) DO NOTHING') && records.has(id)) changes = 0;
              else records.set(id, { id, kind, lane, subject_id: subjectId, created_at: createdAt, updated_at: updatedAt, payload_json: payload, conversation_status: conversationStatus ?? null, next_check_at: nextCheckAt ?? null, follow_up_count: followUpCount ?? 0 });
            } else if (sql.startsWith('UPDATE rusty_research_records')) {
              const [updatedAt, payload, id] = values;
              const current = records.get(id);
              if (!current) changes = 0;
              else {
                const parsed = JSON.parse(payload);
                records.set(id, { ...current, updated_at: updatedAt, payload_json: payload, kind: parsed.kind ?? current.kind, lane: parsed.lane ?? current.lane, subject_id: parsed.subjectId ?? current.subject_id, created_at: parsed.createdAt ?? current.created_at });
              }
            } else if (sql.includes('rusty_learning_records')) { const [id, postId, observedAt, score, payload] = values; if ([...learning.values()].some(x => x.post_id === postId)) throw new Error('UNIQUE constraint failed'); learning.set(id, { id, post_id: postId, observed_at: observedAt, score, payload_json: payload }); }
            else if (sql.includes('rusty_research_schedules')) schedules.set(values[0], values[1]);
            return { success: true, meta: { changes } };
          },
          async all() {
            if (sql.includes('next_check_at') && sql.includes('follow_up_count')) {
              const [maxFollowUps, dueFollowUps, nowIso, priorityFollowUps, limit] = values;
              const rows = [...records.values()]
                .filter(row => row.kind === 'joined-conversation' &&
                  !['closed', 'muted'].includes(row.conversation_status) &&
                  (Number(row.follow_up_count ?? 0) >= maxFollowUps ||
                    (Number(row.follow_up_count ?? 0) < dueFollowUps && (!row.next_check_at || row.next_check_at <= nowIso))))
                .sort((a, b) => {
                  const aMaxed = Number(a.follow_up_count ?? 0) >= priorityFollowUps ? 0 : 1;
                  const bMaxed = Number(b.follow_up_count ?? 0) >= priorityFollowUps ? 0 : 1;
                  return aMaxed - bMaxed || String(a.next_check_at ?? a.created_at).localeCompare(String(b.next_check_at ?? b.created_at));
                });
              return { results: rows.slice(0, limit).map(row => ({ payload_json: row.payload_json })) };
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
          async first() { return { next_at: schedules.get(values[0]) } ?? null; }
        };
      } };
    }
  };
}

test('D1 adapter saves and filters research with bound values', async () => {
  const db = fakeD1(); const repo = createD1ResearchRepository(db, { clock: () => '2026-12-07T10:00:00Z' });
  await repo.saveResearchRecord({ id: 'one', kind: 'agent-candidate', lane: 'moltbook', subjectId: 'a', createdAt: '2026-12-07T09:00:00Z' });
  await repo.saveResearchRecord({ id: 'two', kind: 'rss-item', lane: 'owner_factory', subjectId: 'b', createdAt: '2026-12-07T09:01:00Z' });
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
    ...claimed, status: 'completed', completedAt: '2026-12-15T18:01:00.000Z'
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


test('D1 due-conversation lookup uses the indexed projection and returns only due active records', async () => {
  const db = fakeD1();
  const repo = createD1ResearchRepository(db, { clock: () => '2026-12-19T18:45:00.000Z' });
  await repo.saveResearchRecord({
    id: 'conversation-due', kind: 'joined-conversation', lane: 'moltbook',
    createdAt: '2026-12-19T16:00:00.000Z', status: 'active',
    nextCheckAt: '2026-12-19T18:00:00.000Z', followUpCount: 1
  });
  await repo.saveResearchRecord({
    id: 'conversation-future', kind: 'joined-conversation', lane: 'moltbook',
    createdAt: '2026-12-19T17:00:00.000Z', status: 'active',
    nextCheckAt: '2026-12-19T19:00:00.000Z', followUpCount: 1
  });
  await repo.saveResearchRecord({
    id: 'conversation-closed', kind: 'joined-conversation', lane: 'moltbook',
    createdAt: '2026-12-19T15:00:00.000Z', status: 'closed',
    nextCheckAt: '2026-12-19T18:00:00.000Z', followUpCount: 1
  });
  await repo.saveResearchRecord({
    id: 'conversation-maxed', kind: 'joined-conversation', lane: 'moltbook',
    createdAt: '2026-12-19T14:00:00.000Z', status: 'active',
    nextCheckAt: '2026-12-19T19:00:00.000Z', followUpCount: 3
  });

  const due = await repo.listDueJoinedConversations({
    now: '2026-12-19T18:45:00.000Z', limit: 10, maxFollowUps: 3
  });
  assert.deepEqual(due.map(item => item.id), ['conversation-maxed', 'conversation-due']);
  const query = db.calls.find(call => call.sql.startsWith('SELECT payload_json') && call.sql.includes('next_check_at') && call.sql.includes('follow_up_count'));
  assert.ok(query);
  assert.deepEqual(query.values, [3, 3, '2026-12-19T18:45:00.000Z', 3, 10]);
});
