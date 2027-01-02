import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { createD1HeartbeatRepository, createD1HeartbeatReservationQueryCatalogue, saveD1HeartbeatStatusReport, assertD1HeartbeatRepository, RECOVERABLE_HELD_JOB_KINDS, RECOVERABLE_HELD_JOB_REASONS, READBACK_RECOVERY_HELD_JOB_REASONS } from '../../src/persistence/d1-heartbeat-repository.js';
import { createD1UsageMeter, createMeteredD1Database } from '../../src/persistence/d1-usage-meter.js';

// Repository integration fixtures run long offline histories; dedicated meter
// tests verify production budgets. Keep these fixtures explicitly isolated.
const createTestD1UsageMeter = () => createD1UsageMeter({
  maxRowsRead: 10_000_000,
  maxRowsWritten: 100_000
});
import { createLimitTable } from '../../src/domain/limits.js';
import { createJob } from '../../src/domain/jobs.js';
import { createPublicActionIntent } from '../../src/domain/public-actions.js';
import { executeCommunityActionJob } from '../../src/application/community-action-executor.js';
import { createPublicActionSubmissionReceipt } from '../../src/domain/public-action-submission.js';
import { commitNotificationPostCommentPageWorkUnit } from '../../src/platform/moltbook-notification-sync.js';

test('narrow status-only report writer performs one admitted upsert and requires RETURNING confirmation', async () => {
  const heartbeatId = 'rusty-online-20261231091500000';
  const report = {
    heartbeatId,
    startedAt: '2026-12-31T09:15:00.000Z',
    updatedAt: '2026-12-31T09:16:00.000Z',
    status: 'completed-with-holds',
    heartbeatStatus: 'completed-with-holds',
    reportType: 'status-only'
  };
  const calls = [];
  const db = {
    prepareAdmitted(id, ...values) {
      calls.push({ id, values });
      return {
        async all() {
          return {
            results: [{ payload_json: values[4] }],
            meta: { rows_read: 1, rows_written: 5, changes: 1 }
          };
        }
      };
    }
  };

  const saved = await saveD1HeartbeatStatusReport(db, report);
  assert.deepEqual(saved, { status: 'saved', heartbeatId });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].id, 'heartbeat-report-upsert-returning');
  assert.equal(calls[0].values[0], heartbeatId);
  assert.equal(calls[0].values[1], heartbeatId);
  assert.equal(calls[0].values[4], JSON.stringify(report));

  const unconfirmedDb = {
    prepareAdmitted() {
      return { async all() { return { results: [], meta: { rows_read: 1, rows_written: 5 } }; } };
    }
  };
  await assert.rejects(
    saveD1HeartbeatStatusReport(unconfirmedDb, report),
    /heartbeat-status-report-not-confirmed/u
  );
});

function sqliteD1() {
  const database = new DatabaseSync(':memory:');
  for (const file of [
    'migrations/0001_research_history.sql',
    'migrations/0002_community_action_budgets.sql',
    'migrations/0003_persistent_heartbeat_runtime.sql',
    'migrations/0004_ai_usage_source.sql',
    'migrations/0005_post_slot_day_index.sql',
    'migrations/0006_error_event_classifications.sql',
    'migrations/0007_daily_read_efficiency.sql',
    'migrations/0008_remaining_heartbeat_read_paths.sql',
    'migrations/0009_error_classification_public_readback_fix.sql',
  ]) database.exec(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'));
  // Mirror the separately reviewed production migration 0010 without adding
  // that migration to the Worker release candidate.
  // Mirror the separately reviewed production 0010/0011 indexes and the
  // pending PR #1633 indexes in this offline fixture only. The Worker release
  // candidate must not contain or apply migration files.
  database.exec(`
    CREATE INDEX IF NOT EXISTS idx_rusty_research_kind_lane_created_id
      ON rusty_research_records(kind,lane,created_at DESC,id DESC);
    CREATE INDEX IF NOT EXISTS idx_rusty_learning_observed_id
      ON rusty_learning_records(observed_at DESC,id DESC);
    DROP INDEX IF EXISTS idx_rusty_learning_observed;
    CREATE INDEX IF NOT EXISTS idx_rusty_runtime_held_jobs_due
      ON rusty_runtime_records(record_type,state,priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC)
      WHERE record_type='job' AND state='held';
    CREATE INDEX IF NOT EXISTS idx_rusty_runtime_pending_action_submissions
      ON rusty_runtime_records(record_type, created_at ASC, record_id ASC)
      WHERE record_type='action_submission'
        AND state IN ('prepared','started','receipt-saved');
    -- Test-only mirror of supporting migration PR #1635; production apply is separate.
    CREATE INDEX IF NOT EXISTS idx_rusty_runtime_terminal_jobs_updated
      ON rusty_runtime_records(updated_at DESC, record_id DESC)
      WHERE record_type='job' AND state IN ('held','completed','failed');
  `);
  let batchTail = Promise.resolve();
  return {
    database,
    prepare(sql) {
      let values = [];
      return {
        bind(...args) { if (args.length > 100) throw new Error('D1_ERROR: too many SQL variables'); values = args; return this; },
        async first() { return database.prepare(sql).get(...values) ?? null; },
        async all() {
          const results = database.prepare(sql).all(...values);
          return { results, meta: { rows_read: results.length, rows_written: 0 } };
        },
        async run() {
          const result = database.prepare(sql).run(...values);
          const changes = Number(result.changes);
          return { meta: { changes, rows_read: 0, rows_written: changes } };
        }
      };
    },
    batch(statements) {
      const execute = async () => {
        database.exec('BEGIN');
        try {
          const results = [];
          for (const statement of statements) results.push(await statement.run());
          database.exec('COMMIT');
          return results;
        } catch (error) {
          database.exec('ROLLBACK');
          throw error;
        }
      };
      const pending = batchTail.then(execute, execute);
      batchTail = pending.catch(() => {});
      return pending;
    }
  };
}
function fixture() {
  const db = sqliteD1();
  const admitted = createMeteredD1Database(db, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  db.batchAdmitted = admitted.batchAdmitted.bind(admitted);
  let current = '2026-12-07T12:00:00.000Z';
  const limits = createLimitTable({
    aiNeurons: { dailyLimit: 10000, workingLimit: 6748, emergencyReserve: 3252 },
    aiVerificationChecks: { dailyLimit: 540, parent: 'aiNeurons' },
    testUsage: { dailyLimit: 10_000, workingLimit: 10_000 },
    aiCalls: { dailyLimit: null },
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const repository = createD1HeartbeatRepository(db, { limits, clock: () => current });
  return { db, ...db, repository: assertD1HeartbeatRepository(repository), limits, setNow(value) { current = value; } };
}
function captureDatabaseQueries(database, predicate) {
  const queries = [];
  const originalPrepare = database.prepare.bind(database);
  database.prepare = sql => {
    const statement = originalPrepare(sql);
    return new Proxy(statement, {
      get(target, property) {
        if (property === 'all') {
          return (...values) => {
            if (predicate(sql)) queries.push({ sql, values: [...values] });
            return target.all(...values);
          };
        }
        const value = target[property];
        return typeof value === 'function' ? value.bind(target) : value;
      }
    });
  };
  return queries;
}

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
  return queries;
}
function explainPlan(database, query) {
  return database.prepare('EXPLAIN QUERY PLAN ' + query.sql).all(...query.values)
    .map(row => row.detail).join('\n');
}
function job(id, kind = 'ordinary-comment', priority = 2) {
  return createJob({
    id, idempotencyKey: `key-${id}`, priority, reason: `reason ${id}`, kind,
    sourceId: id, payload: { text: `hello ${id}` },
    createdAt: '2026-12-07T11:00:00.000Z',
    scheduledAt: '2026-12-07T11:00:00.000Z'
  });
}

test('community action preparation is durable before running and atomic start remains running-only', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:01.000Z';
  f.setNow(at);
  const communityReservationKey = 'community:queued-preparation-owner';
  const owner = createJob({
    ...job('queued-preparation-owner', 'thread-participation', 2),
    payload: { threadId: 'thread-queued-preparation', communityReservationKey }
  });
  await f.repository.saveJob(owner);
  const intent = createPublicActionIntent({
    id: owner.id,
    idempotencyKey: owner.idempotencyKey,
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: { threadId: 'thread-queued-preparation' },
    createdAt: at
  });
  await f.repository.savePublicActionIntent(intent, owner.id, 1);
  const reserved = await f.repository.reserveCommunityAction({
    idempotencyKey: communityReservationKey,
    actionType: 'thread-participation',
    jobId: owner.id,
    now: at
  });
  assert.equal(reserved.ok, true);

  const prepared = await f.repository.savePublicActionPreparation(
    intent.id, at, null, null, communityReservationKey
  );
  assert.equal(prepared.status, 'prepared');
  assert.equal(prepared.submission.communityReservationId, communityReservationKey);
  assert.equal((await f.repository.beginPublicActionSubmission(
    intent.id, at, null, null, communityReservationKey
  )).status, 'job-not-running');

  await f.repository.updateJob({ ...owner, state: 'running', reason: 'submission-prepared' });
  const started = await f.repository.beginPublicActionSubmission(
    intent.id, at, null, null, communityReservationKey
  );
  assert.equal(started.status, 'started');
  assert.equal(started.submission.communityReservationId, communityReservationKey);
});

test('D1 heartbeat repository implements the full repository contract', () => {
  const { repository } = fixture();
  assertD1HeartbeatRepository(repository);
});

test('durable research candidate lookup reads exact source creation evidence by ID', async () => {
  const { repository } = fixture();
  await repository.saveResearchRecord({
    id: 'discussion-candidate:thread-freshness-check',
    kind: 'discussion-candidate',
    lane: 'moltbook',
    subjectId: 'thread-freshness-check',
    createdAt: '2026-12-27T01:20:00.000Z',
    sourceCreatedAt: '2026-12-20T00:00:00.000Z'
  });
  const record = await repository.getResearchRecord('discussion-candidate:thread-freshness-check');
  assert.equal(record.id, 'discussion-candidate:thread-freshness-check');
  assert.equal(record.sourceCreatedAt, '2026-12-20T00:00:00.000Z');
  assert.equal(await repository.getResearchRecord('discussion-candidate:missing'), null);
});


test('exact mixed-state due-job selector uses a bounded candidate index and stable ordering', async () => {
  const f = fixture();
  const insertJob = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,priority,scheduled_at,next_attempt_at,created_at,updated_at,payload_json)
    VALUES ('job',?,?,?,?,NULL,?,?,?)`);
  const insertActionRecord = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,parent_id,state,created_at,updated_at,payload_json)
    VALUES (?,?,?,?,?,?,?)`);
  const now = '2026-12-07T12:00:00.000Z';
  const historicalIds = [];
  for (let index = 0; index < 2500; index += 1) {
    const scheduledAt = new Date(Date.parse('2026-12-01T00:00:00.000Z') + index * 1000).toISOString();
    const record = { ...job(`historical-completed-${index}`, 'ordinary-comment', 4), state: 'completed' };
    historicalIds.push(record.id);
    insertJob.run(record.id, 'completed', record.priority, scheduledAt, scheduledAt, scheduledAt, JSON.stringify(record));
  }

  const expectedIds = [];
  const addJob = (id, state, kind = 'ordinary-comment', reason = 'due-work', priority = 2) => {
    const scheduledAt = '2026-12-07T11:00:00.000Z';
    const record = { ...job(id, kind, priority), state, reason, scheduledAt, createdAt: scheduledAt };
    insertJob.run(id, state, priority, scheduledAt, scheduledAt, scheduledAt, JSON.stringify(record));
    expectedIds.push(id);
    return record;
  };
  for (let index = 0; index < 80; index += 1) {
    addJob(`mixed-queued-${index}`, 'queued', 'ordinary-comment', 'due-work', 1 + index % 3);
    addJob(`mixed-deferred-${index}`, 'deferred', 'post', 'due-work', 1 + index % 3);
    addJob(`mixed-held-readback-${index}`, 'held', 'ordinary-comment', 'public-readback-not-confirmed', 1 + index % 3);
  }
  for (let index = 0; index < 40; index += 1) {
    const record = addJob(`mixed-running-intent-${index}`, 'running', 'ordinary-comment');
    insertActionRecord.run('action_intent', record.id, record.id, 'prepared', record.createdAt, record.createdAt,
      JSON.stringify({ intent: { id: record.id, idempotencyKey: record.idempotencyKey, kind: record.kind } }));
  }
  for (let index = 0; index < 40; index += 1) {
    const record = addJob(`mixed-running-submission-${index}`, 'running', 'ordinary-comment');
    insertActionRecord.run('action_submission', record.id, record.id, 'started', record.createdAt, record.createdAt,
      JSON.stringify({ idempotencyKey: record.idempotencyKey }));
  }
  for (let index = 0; index < 40; index += 1) {
    const record = addJob(`mixed-completed-uncertain-${index}`, 'completed', 'thread-participation');
    insertActionRecord.run('action_intent', record.id, record.id, 'prepared', record.createdAt, record.createdAt,
      JSON.stringify({ intent: { id: record.id, idempotencyKey: record.idempotencyKey, kind: record.kind } }));
    insertActionRecord.run('action_outcome', record.id, record.id, 'uncertain', record.createdAt, record.createdAt,
      JSON.stringify({ actionId: record.id, idempotencyKey: record.idempotencyKey,
        resolution: { state: 'uncertain' }, transportOutcome: 'timeout' }));
  }

  const statements = [];
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    const statement = originalPrepare(sql);
    let values = [];
    return {
      bind(...args) { values = args; statement.bind(...args); return this; },
      async all() {
        statements.push({ sql, values: [...values] });
        return statement.all();
      },
      async first() { return statement.first(); },
      async run() { return statement.run(); }
    };
  };
  const dueJobs = await f.repository.listDueJobs(now, 500);
  assert.equal(dueJobs.length, expectedIds.length,
    'all eligible mixed-state jobs should be returned while historical completed jobs stay excluded');
  const priorityFor = id => {
    if (!/^(?:mixed-queued|mixed-deferred|mixed-held-readback)-/u.test(id)) return 2;
    const suffix = Number(id.slice(id.lastIndexOf('-') + 1));
    return 1 + suffix % 3;
  };
  const isRecovery = id => id.startsWith('mixed-held-readback-') ||
    id.startsWith('mixed-running-intent-') || id.startsWith('mixed-completed-uncertain-');
  const expectedOrder = [...expectedIds].sort((left, right) => {
    const priority = priorityFor(left) - priorityFor(right);
    if (priority) return priority;
    const recovery = Number(isRecovery(left)) - Number(isRecovery(right));
    if (recovery) return recovery;
    return left < right ? -1 : left > right ? 1 : 0;
  });
  assert.deepEqual(dueJobs.map(item => item.id), expectedOrder,
    'both lanes must preserve priority, fresh-before-recovery, and stable ID ordering');
  assert.equal(dueJobs.some(item => historicalIds.includes(item.id)), false);

  const dueQueries = statements.filter(item => item.sql.includes('job.next_attempt_at') &&
    item.sql.includes('FROM candidate_jobs AS job'));
  assert.equal(dueQueries.length, 2, 'mixed fresh and recovery work should use two bounded lanes');
  assert.ok(dueQueries[0].sql.includes('AND NOT ('), 'the first bounded query must select only fresh work');
  assert.ok(dueQueries[1].sql.includes('AND ('), 'the second bounded query must select only recovery work');
  assert.equal(dueQueries[1].values.at(-1), 500,
    'the recovery lane must allow higher-priority recoveries to displace fresh rows');
  for (const query of dueQueries) {
    assert.ok(query.values.length >= 8, 'all recovery-reason and freshness parameters must be bound');
    const plan = explainPlan(f.database, query);
    assert.match(plan, /idx_rusty_runtime_jobs_priority_due/u);
    assert.ok(query.sql.includes('LIMIT 5001'), 'the ordered result is materialized from a finite MAX+1 candidate set');
  }
});

test('due-job recovery uses one indexed latest intent and outcome per candidate owner', async () => {
  const f = fixture();
  const owner = { ...job('due-job-latest-intent-owner', 'thread-participation', 2), state: 'completed' };
  await f.repository.saveJob(owner);
  const insertIntent = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,parent_id,attempt_number,created_at,updated_at,payload_json)
    VALUES ('action_intent',?,?,?,?,?,?)`);
  const insertOutcome = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json)
    VALUES ('action_outcome',?,?,?,?)`);
  for (let attempt = 1; attempt <= 1000; attempt += 1) {
    const actionId = owner.id + ':attempt-' + String(attempt).padStart(4, '0');
    const intent = {
      intent: {
        id: actionId,
        idempotencyKey: owner.idempotencyKey + ':attempt-' + attempt,
        kind: 'thread-participation',
        sourceId: owner.sourceId,
        payload: owner.payload
      },
      jobId: owner.id,
      attemptNumber: attempt
    };
    const outcome = attempt === 1000
      ? { transportOutcome: 'timeout', resolution: { state: 'uncertain', retryable: false } }
      : { transportOutcome: 'not-visible', resolution: { state: 'not-visible', retryable: true } };
    insertIntent.run(actionId, owner.id, attempt, '2026-12-07T12:00:00.000Z',
      '2026-12-07T12:00:00.000Z', JSON.stringify(intent));
    insertOutcome.run(actionId, '2026-12-07T12:00:00.000Z',
      '2026-12-07T12:00:00.000Z', JSON.stringify(outcome));
  }

  const queries = captureQueries(f.db);
  const dueJobs = await f.repository.listDueJobs('2026-12-07T12:00:00.000Z', 10);
  assert.deepEqual(dueJobs.map(item => item.id), [owner.id]);
  const dueQueries = queries.filter(item => item.sql.includes('job.next_attempt_at') &&
    item.sql.includes('FROM candidate_jobs AS job'));
  assert.equal(dueQueries.length, 2, 'the empty fresh lane and populated recovery lane share the bounded selector');
  for (const query of dueQueries) {
    assert.ok(query.sql.includes('WITH candidate_jobs AS MATERIALIZED'));
    assert.ok(query.sql.includes('latest_intents AS MATERIALIZED'));
    assert.ok(query.sql.includes('ORDER BY intent.attempt_number DESC'));
    const plan = explainPlan(f.database, query);
    assert.match(plan, /idx_rusty_runtime_jobs_priority_due/u);
    assert.match(plan, /MATERIALIZE latest_intents/u);
    assert.match(plan, /SEARCH intent USING INDEX idx_rusty_runtime_parent/u);
    assert.match(plan, /SEARCH latest_outcome USING INDEX sqlite_autoindex_rusty_runtime_records_1/u);
    assert.ok(!plan.includes('SCAN intent'), plan);
    assert.ok(!plan.includes('SCAN latest_outcome'), plan);
  }
});

test('due-job limit cannot let an older recovery backlog starve newer fresh work', async () => {
  const { repository } = fixture();
  const olderRecovery = [];
  for (let index = 0; index < 8; index += 1) {
    const item = createJob({
      ...job(`older-recovery-${index}`, 'ordinary-comment', 2),
      state: 'held',
      reason: 'public-readback-not-confirmed',
      nextAttemptAt: null,
      scheduledAt: `2026-12-07T${String(index + 1).padStart(2, '0')}:00:00.000Z`,
      createdAt: `2026-12-07T${String(index + 1).padStart(2, '0')}:00:00.000Z`
    });
    olderRecovery.push(item);
    await repository.saveJob(item);
  }
  const fresh = [];
  for (let index = 0; index < 2; index += 1) {
    const item = createJob({
      ...job(`fresh-after-recovery-backlog-${index}`, 'ordinary-comment', 2),
      state: 'queued',
      reason: 'new-community-comment',
      scheduledAt: `2026-12-07T11:0${index}:00.000Z`,
      createdAt: `2026-12-07T11:0${index}:00.000Z`
    });
    fresh.push(item);
    await repository.saveJob(item);
  }

  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 4);
  assert.deepEqual(
    due.map(item => item.id),
    [...fresh.map(item => item.id), ...olderRecovery.slice(0, 2).map(item => item.id)],
    'fresh work must be selected before an older recovery backlog consumes the bounded result'
  );
});

test('due-job underfilled fresh lane cannot hide higher-priority recovery backlog', async () => {
  const f = fixture();
  const { repository } = f;
  const queries = captureQueries(f.db);
  const recoveries = [0, 1, 2].map(index => createJob({
    ...job(`priority-one-recovery-${index}`, 'ordinary-comment', 1),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    nextAttemptAt: null,
    scheduledAt: `2026-12-07T08:0${index}:00.000Z`,
    createdAt: `2026-12-07T08:0${index}:00.000Z`
  }));
  const fresh = createJob({
    ...job('priority-two-fresh-underfilled', 'ordinary-comment', 2),
    state: 'queued',
    reason: 'new-community-comment',
    scheduledAt: '2026-12-07T11:00:00.000Z',
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  for (const recovery of recoveries) await repository.saveJob(recovery);
  await repository.saveJob(fresh);

  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 3);
  assert.deepEqual(due.map(item => item.id), recoveries.map(item => item.id),
    'three higher-priority recoveries must fill the limit before lower-priority fresh work');
  const dueQueries = queries.filter(item => item.sql.includes('FROM candidate_jobs AS job') &&
    item.sql.includes('job.next_attempt_at'));
  assert.equal(dueQueries.length, 2);
  assert.equal(dueQueries[0].values.at(-1), 3);
  assert.equal(dueQueries[1].values.at(-1), 3,
    'an underfilled fresh lane must still fetch enough higher-priority recovery rows to fill the limit');
});

test('due-job fresh-first lanes retain higher-priority recovery work', async () => {
  const f = fixture();
  const { repository } = f;
  const queries = captureQueries(f.db);
  const highPriorityRecovery = createJob({
    ...job('priority-one-recovery', 'ordinary-comment', 1),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    nextAttemptAt: null,
    scheduledAt: '2026-12-07T08:00:00.000Z',
    createdAt: '2026-12-07T08:00:00.000Z'
  });
  const lowerPriorityFresh = createJob({
    ...job('priority-two-fresh', 'ordinary-comment', 2),
    state: 'queued',
    reason: 'new-community-comment',
    scheduledAt: '2026-12-07T11:00:00.000Z',
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  await repository.saveJob(highPriorityRecovery);
  await repository.saveJob(lowerPriorityFresh);

  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 1);
  assert.deepEqual(due.map(item => item.id), [highPriorityRecovery.id],
    'priority must remain the primary ordering key across the fresh and recovery lanes');
  const dueQueries = queries.filter(item => item.sql.includes('FROM candidate_jobs AS job') &&
    item.sql.includes('job.next_attempt_at'));
  assert.equal(dueQueries.length, 2);
  assert.equal(dueQueries[0].values.at(-1), 1, 'fresh lane is bounded by the requested limit');
  assert.equal(dueQueries[1].values.at(-1), 1, 'higher-priority recovery lane is bounded by the requested limit');
});

test('due-job ordering puts fresh work before same-priority saved-intent recovery', async () => {
  const { repository } = fixture();
  const recovery = createJob({
    ...job('saved-intent-recovery', 'post', 2),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    nextAttemptAt: null,
    scheduledAt: '2026-12-07T09:00:00.000Z',
    createdAt: '2026-12-07T09:00:00.000Z'
  });
  const fresh = createJob({
    ...job('fresh-comment', 'ordinary-comment', 2),
    state: 'queued',
    reason: 'new-community-comment',
    scheduledAt: '2026-12-07T11:00:00.000Z',
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  await repository.saveJob(recovery);
  await repository.saveJob(fresh);
  await repository.saveIntent(createPublicActionIntent({
    id: recovery.id,
    idempotencyKey: recovery.idempotencyKey,
    kind: recovery.kind,
    sourceId: recovery.sourceId,
    payload: recovery.payload,
    createdAt: recovery.createdAt
  }));

  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10);
  assert.deepEqual(due.map(item => item.id), [fresh.id, recovery.id],
    'fresh same-priority work must precede an older saved-intent recovery even when the recovery is scheduled earlier');
});

test('jobs survive repository recreation and due jobs retain priority order', async () => {
  const f = fixture();
  const later = job('job-later', 'ordinary-comment', 3);
  const urgent = job('job-urgent', 'notification-reply', 1);
  await f.repository.saveJob(later);
  await f.repository.saveJob(urgent);
  assert.deepEqual(await f.repository.listDueJobs('2026-12-07T12:00:00.000Z', 10), [urgent, later]);
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:00:00.000Z' });
  assert.deepEqual(await reopened.getJob('job-urgent'), urgent);
});

test('due job listing includes held public-readback recovery jobs but not unrelated or exhausted holds', async () => {
  const { repository } = fixture();
  const dueHeld = createJob({
    ...job('held-readback-due', 'thread-participation'),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    nextAttemptAt: null
  });
  const futureHeld = createJob({
    ...job('held-readback-future', 'notification-reply'),
    state: 'held',
    reason: 'public-readback-unavailable',
    nextAttemptAt: '2026-12-07T12:30:00.000Z'
  });
  const visibleUnverifiedHeld = createJob({
    ...job('held-visible-unverified', 'notification-reply'),
    state: 'held',
    reason: 'comment-visible-verification-pending',
    nextAttemptAt: null
  });
  const legacyVisibleUnverifiedHeld = createJob({
    ...job('held-legacy-visible-unverified', 'thread-participation'),
    state: 'held',
    reason: 'public-readback-confirmed-verification-pending',
    nextAttemptAt: null
  });
  const unrelatedHeld = createJob({
    ...job('held-content-rejected', 'notification-reply'),
    state: 'held',
    reason: 'notification-draft-content-rejected',
    nextAttemptAt: null
  });
  const exhaustedHeld = createJob({
    ...job('held-readback-exhausted', 'post'),
    state: 'held',
    reason: 'public-readback-recovery-exhausted',
    nextAttemptAt: null
  });
  for (const item of [dueHeld, futureHeld, visibleUnverifiedHeld, legacyVisibleUnverifiedHeld, unrelatedHeld, exhaustedHeld]) {
    await repository.saveJob(item);
  }
  assert.deepEqual(await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10), [legacyVisibleUnverifiedHeld, dueHeld, visibleUnverifiedHeld]);
});

test('eligible stale public-action holds remain GET-only after notification expiry while expired new replies stay excluded', async () => {
  const { repository } = fixture();
  const at = '2026-12-24T22:45:00.000Z';
  const scheduledAt = '2026-12-24T20:15:00.000Z';
  const notificationReceivedAt = '2026-12-21T22:24:44.227Z';
  assert.ok(Date.parse(notificationReceivedAt) + 72 * 60 * 60 * 1000 < Date.parse(at));
  const running = {
    ...job('notification-reply:stale-action-recovery', 'notification-reply', 2),
    state: 'running',
    createdAt: scheduledAt,
    scheduledAt,
    payload: { text: 'hello stale action', notificationReceivedAt }
  };
  await repository.saveJob(running);
  const reserved = await repository.reserveUsage('notificationReplies', 1, running.id, at);
  assert.equal(reserved.ok, true);

  const intent = createPublicActionIntent({
    id: running.id,
    idempotencyKey: running.idempotencyKey,
    kind: running.kind,
    sourceId: running.sourceId,
    payload: running.payload,
    createdAt: running.createdAt
  });
  await repository.savePublicActionIntent(intent, running.id, 1);
  const started = await repository.beginPublicActionSubmission(intent.id, at, reserved.reservation.id);
  assert.equal(started.status, 'started');
  await repository.savePublicActionSubmissionReceipt(intent.id, {
    transportOutcome: 'accepted',
    submissionResult: { accepted: true, status: 201, remoteId: 'remote-stale-action' }
  }, at);
  await repository.settleUsage(reserved.reservation.id, 1, { usageSource: 'measured' });
  await repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    submissionEvidence: {
      remoteId: 'remote-stale-action',
      usageReservationId: reserved.reservation.id
    },
    resolution: {
      state: 'uncertain',
      retryable: false,
      reason: 'public-readback-unavailable'
    }
  });
  const held = { ...running, state: 'held', reason: 'stale-action-public-outcome-could-not-be-confirmed' };
  assert.equal(await repository.updateJob(held), true);

  assert.ok(RECOVERABLE_HELD_JOB_REASONS.includes(held.reason));
  assert.equal(READBACK_RECOVERY_HELD_JOB_REASONS.includes(held.reason), false,
    'this reason is admitted only through the stricter saved-intent/outcome predicate');
  assert.deepEqual(
    await repository.listPendingPublicActionSubmissions(10, at),
    [],
    'uncertain held outcomes stay out of the pending-marker shortcut so they cannot starve Profile A work'
  );
  assert.deepEqual(
    (await repository.listDueJobs(at, 10)).map(item => item.id),
    [held.id],
    'Profile A must reselect this exact held action for GET-only readback recovery'
  );
  assert.deepEqual(
    (await repository.listRecoverableHeldJobs(10, at)).map(item => item.id),
    [held.id],
    'held-job diagnostics must classify the stale public-action outcome as recoverable'
  );

  const expiredNewReply = {
    ...job('notification-reply:expired-new-reply', 'notification-reply', 2),
    state: 'queued',
    createdAt: scheduledAt,
    scheduledAt,
    payload: { text: 'a new reply must not be sent after expiry', notificationReceivedAt }
  };
  await repository.saveJob(expiredNewReply);
  assert.deepEqual(
    (await repository.listDueJobs(at, 10)).map(item => item.id),
    [held.id],
    'the saved accepted action remains eligible only for GET readback; a fresh expired reply stays excluded'
  );
  assert.deepEqual(
    (await repository.listRecoverableHeldJobs(10, at)).map(item => item.id),
    [held.id],
    'the exact uncertain saved action remains visible in recovery diagnostics after expiry'
  );
});

test('completed uncertain joined-discussion jobs load for readback-only recovery after the thread freshness window', async () => {
  const { repository } = fixture();
  const uncertain = createJob({
    ...job('completed-uncertain-thread', 'thread-participation', 2),
    state: 'completed',
    reason: 'public-readback-outcome-save-not-confirmed',
    nextAttemptAt: null
  });
  const visible = createJob({
    ...job('completed-visible-thread', 'thread-participation', 2),
    state: 'completed',
    reason: 'public-action-confirmed',
    nextAttemptAt: null
  });
  const noIntent = createJob({
    ...job('completed-thread-without-intent', 'thread-participation', 2),
    state: 'completed',
    reason: 'completed',
    nextAttemptAt: null
  });
  for (const item of [uncertain, visible, noIntent]) await repository.saveJob(item);

  for (const item of [uncertain, visible]) {
    await repository.saveIntent({
      id: item.id,
      idempotencyKey: item.idempotencyKey,
      kind: item.kind,
      sourceId: item.sourceId,
      payload: item.payload,
      createdAt: item.createdAt
    });
  }
  await repository.recordOutcome({
    actionId: uncertain.id,
    idempotencyKey: uncertain.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
  });
  await repository.recordOutcome({
    actionId: visible.id,
    idempotencyKey: visible.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });

  const due = await repository.listDueJobs('2026-12-20T22:30:00.000Z', 10);
  assert.deepEqual(due.map(item => item.id), [uncertain.id],
    'only a completed thread job with a saved uncertain outcome enters the GET-only recovery lane');
});

test('intent-conflict holds are loaded for readback-only recovery, not public resubmission', async () => {
  const f = fixture();
  const held = createJob({
    ...job('held-post-intent-conflict', 'post', 1),
    state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-07T11:30:00.000Z',
    scheduledAt: '2026-12-07T09:00:00.000Z'
  });
  await f.repository.saveJob(held);
  await f.repository.saveIntent({
    id: held.id, idempotencyKey: held.idempotencyKey, kind: held.kind,
    sourceId: held.sourceId, payload: held.payload, createdAt: held.createdAt
  });
  await f.repository.recordOutcome({
    actionId: held.id, idempotencyKey: held.idempotencyKey,
    transportOutcome: 'accepted', publicReadback: 'not-visible',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' }
  });
  const missingIntent = createJob({
    ...job('held-post-conflict-without-intent', 'post', 1),
    state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-07T11:30:00.000Z',
    scheduledAt: '2026-12-07T10:00:00.000Z'
  });
  await f.repository.saveJob(missingIntent);

  assert.ok(RECOVERABLE_HELD_JOB_REASONS.includes('public-action-intent-conflict'),
    'the scheduled runtime must recognise this held reason as eligible for its saved-intent safety gate');
  assert.deepEqual(await f.repository.listHeldJobs(10), [held, missingIntent]);
  assert.deepEqual(await f.repository.listRecoverableHeldJobs(10), [held, missingIntent],
    'held-job diagnostics remain broad; the heartbeat engine must enforce the saved-intent and uncertain-outcome gate before readback or submission');
});

test('recoverable held listing includes editorial and technical scheduled-post retries but excludes future slots', async () => {
  const { repository } = fixture();
  const reasons = [
    'ai-post-ai-provider-error',
    'ai-post-ai-response-output-limited',
    'ai-post-writing-quality-rejected',
    'scheduled-post-slot-expired'
  ];
  const technical = reasons.map((reason, index) => createJob({
    ...job('technical-held-post-' + index, 'post', 1),
    state: 'held',
    reason,
    nextAttemptAt: null
  }));
  const editorial = createJob({
    ...job('editorial-held-post', 'post', 1),
    state: 'held',
    reason: 'ai-post-writing-quality-rejected',
    nextAttemptAt: null
  });
  const future = createJob({
    ...job('future-held-post', 'post', 1),
    state: 'held',
    reason: 'ai-post-ai-provider-error',
    scheduledAt: '2026-12-07T13:00:00.000Z',
    nextAttemptAt: null
  });
  for (const item of [...technical, editorial, future]) await repository.saveJob(item);

  const listed = await repository.listRecoverableHeldJobs(20, '2026-12-07T12:00:00.000Z');
  assert.deepEqual(listed.map(item => item.id).sort(), [...technical, editorial].map(item => item.id).sort());
  assert.equal(RECOVERABLE_HELD_JOB_REASONS.includes('ai-post-writing-quality-rejected'), true);
});

test('open jobs schedule fresh same-priority work before readback-only recovery', async () => {
  const { repository } = fixture();
  const readbackRecovery = createJob({
    ...job('old-readback-recovery', 'thread-participation', 2),
    reason: 'reused-reservation-readback-unavailable-or-not-authoritative',
    scheduledAt: '2026-12-06T09:00:00.000Z',
    createdAt: '2026-12-06T09:00:00.000Z'
  });
  const freshComment = createJob({
    ...job('fresh-thread-comment', 'thread-participation', 2),
    reason: 'join a relevant discussion',
    scheduledAt: '2026-12-13T13:00:00.000Z',
    createdAt: '2026-12-13T13:00:00.000Z'
  });
  const duePost = createJob({
    ...job('due-original-post', 'post', 1),
    reason: 'scheduled-original-post',
    scheduledAt: '2026-12-13T14:00:00.000Z',
    createdAt: '2026-12-13T00:00:00.000Z'
  });

  for (const item of [readbackRecovery, freshComment, duePost]) {
    await repository.saveJob(item);
  }

  // Reproduce the live incident: the old job retains its reservation/readback
  // reason and has a saved uncertain action. It must still rank behind fresh work.
  const intent = createPublicActionIntent({
    id: readbackRecovery.id,
    idempotencyKey: readbackRecovery.idempotencyKey,
    kind: readbackRecovery.kind,
    sourceId: readbackRecovery.sourceId,
    payload: { text: 'The exact previously submitted comment.' },
    createdAt: '2026-12-06T09:00:00.000Z'
  });
  assert.equal(await repository.saveIntent(intent), true);
  await repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'timeout',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'reused-reservation-readback-unavailable-or-not-authoritative' }
  });

  assert.deepEqual(
    (await repository.listOpenJobs(10)).map(item => item.id),
    ['due-original-post', 'fresh-thread-comment', 'old-readback-recovery']
  );
});

test('open-job recovery uses one indexed latest intent and outcome per candidate owner', async () => {
  const f = fixture();
  const owner = { ...job('open-job-latest-intent-owner', 'thread-participation', 2), state: 'completed' };
  await f.repository.saveJob(owner);
  const insertIntent = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,parent_id,attempt_number,created_at,updated_at,payload_json)
    VALUES ('action_intent',?,?,?,?,?,?)`);
  const insertOutcome = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json)
    VALUES ('action_outcome',?,?,?,?)`);
  for (let attempt = 1; attempt <= 1000; attempt += 1) {
    const actionId = owner.id + ':attempt-' + String(attempt).padStart(4, '0');
    const intent = {
      intent: {
        id: actionId,
        idempotencyKey: owner.idempotencyKey + ':attempt-' + attempt,
        kind: 'thread-participation',
        sourceId: owner.sourceId,
        payload: owner.payload
      },
      jobId: owner.id,
      attemptNumber: attempt
    };
    const outcome = attempt === 1000
      ? { transportOutcome: 'timeout', resolution: { state: 'uncertain', retryable: false } }
      : { transportOutcome: 'not-visible', resolution: { state: 'not-visible', retryable: true } };
    insertIntent.run(actionId, owner.id, attempt, '2026-12-07T12:00:00.000Z',
      '2026-12-07T12:00:00.000Z', JSON.stringify(intent));
    insertOutcome.run(actionId, '2026-12-07T12:00:00.000Z',
      '2026-12-07T12:00:00.000Z', JSON.stringify(outcome));
  }

  const queries = captureQueries(f.db);
  const openJobs = await f.repository.listOpenJobs(10);
  assert.deepEqual(openJobs.map(item => item.id), [owner.id]);
  const query = queries.find(item => item.sql.includes('WITH candidate_jobs AS MATERIALIZED'));
  assert.ok(query, 'the admitted open-job query must be captured');
  assert.ok(query.sql.includes('LIMIT 5001'));
  const plan = explainPlan(f.database, query);
  assert.match(plan, /idx_rusty_runtime_jobs_priority_due/u);
  assert.match(plan, /MATERIALIZE latest_intents/u);
  assert.match(plan, /SEARCH intent USING INDEX idx_rusty_runtime_parent/u);
  assert.match(plan, /SEARCH outcome USING INDEX sqlite_autoindex_rusty_runtime_records_1/u);
  assert.ok(!plan.includes('SCAN intent'), plan);
  assert.ok(!plan.includes('SCAN outcome'), plan);
});

test('due jobs schedule fresh same-priority work before held readback recovery', async () => {
  const { repository } = fixture();
  const heldRecovery = createJob({
    ...job('due-held-readback-recovery', 'thread-participation', 2),
    state: 'held',
    reason: 'reused-reservation-readback-unavailable-or-not-authoritative',
    scheduledAt: '2026-12-07T09:00:00.000Z',
    createdAt: '2026-12-07T09:00:00.000Z'
  });
  const freshComment = createJob({
    ...job('due-fresh-thread-comment', 'thread-participation', 2),
    reason: 'join a relevant discussion',
    scheduledAt: '2026-12-07T11:00:00.000Z',
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  const duePost = createJob({
    ...job('due-original-post-before-recovery', 'post', 1),
    reason: 'scheduled-original-post',
    scheduledAt: '2026-12-07T10:00:00.000Z',
    createdAt: '2026-12-07T00:00:00.000Z'
  });
  for (const item of [heldRecovery, freshComment, duePost]) {
    await repository.saveJob(item);
  }

  const intent = createPublicActionIntent({
    id: heldRecovery.id,
    idempotencyKey: heldRecovery.idempotencyKey,
    kind: heldRecovery.kind,
    sourceId: heldRecovery.sourceId,
    payload: { text: 'The exact previously submitted comment.' },
    createdAt: '2026-12-07T09:00:00.000Z'
  });
  assert.equal(await repository.saveIntent(intent), true);
  await repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'timeout',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'reused-reservation-readback-unavailable-or-not-authoritative' }
  });

  assert.deepEqual(
    (await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10)).map(item => item.id),
    [duePost.id, freshComment.id, heldRecovery.id]
  );
});

test('open and due job lists include only held intent conflicts with a saved uncertain public action', async () => {
  const { repository } = fixture();
  const fresh = job('fresh-open-public-work', 'post', 1);
  const heldRecovery = createJob({
    ...job('held-intent-conflict-recovery', 'post', 1),
    state: 'held',
    reason: 'public-action-intent-conflict',
    nextAttemptAt: '2026-12-07T11:59:00.000Z'
  });
  const heldWithoutIntent = createJob({
    ...job('held-intent-conflict-without-intent', 'post', 1),
    state: 'held',
    reason: 'public-action-intent-conflict'
  });
  const heldResolved = createJob({
    ...job('held-intent-conflict-already-resolved', 'post', 1),
    state: 'held',
    reason: 'public-action-intent-conflict'
  });
  for (const item of [fresh, heldRecovery, heldWithoutIntent, heldResolved]) {
    await repository.saveJob(item);
  }

  const uncertainIntent = createPublicActionIntent({
    id: heldRecovery.id,
    idempotencyKey: heldRecovery.idempotencyKey,
    kind: 'post',
    sourceId: heldRecovery.sourceId,
    payload: { text: 'The exact saved public post.' },
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  assert.equal(await repository.saveIntent(uncertainIntent), true);
  await repository.recordOutcome({
    actionId: uncertainIntent.id,
    idempotencyKey: uncertainIntent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'not-visible',
    resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-not-confirmed' },
    recordedAt: '2026-12-07T11:01:00.000Z'
  });

  const resolvedIntent = createPublicActionIntent({
    id: heldResolved.id,
    idempotencyKey: heldResolved.idempotencyKey,
    kind: 'post',
    sourceId: heldResolved.sourceId,
    payload: { text: 'A different saved post already confirmed.' },
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  assert.equal(await repository.saveIntent(resolvedIntent), true);
  await repository.recordOutcome({
    actionId: resolvedIntent.id,
    idempotencyKey: resolvedIntent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false },
    recordedAt: '2026-12-07T11:01:00.000Z'
  });

  assert.deepEqual(
    (await repository.listOpenJobs(10)).map(item => item.id),
    [fresh.id, heldRecovery.id]
  );
  assert.deepEqual(
    (await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10)).map(item => item.id),
    [fresh.id, heldRecovery.id]
  );
  const diagnosticHeld = (await repository.listRecoverableHeldJobs(10)).map(item => item.id);
  assert.ok(diagnosticHeld.includes(heldRecovery.id));
  assert.ok(diagnosticHeld.includes(heldWithoutIntent.id));
  assert.ok(diagnosticHeld.includes(heldResolved.id),
    'the diagnostic held-job listing is broad; listOpenJobs/listDueJobs enforce the execution safety gate');
});

test('due-job listing leaves London-day post expiry and carry-over decisions to the heartbeat engine', async () => {
  const { repository } = fixture();
  const yesterdayHeld = createJob({
    ...job('post-yesterday-held', 'post'),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    scheduledAt: '2026-12-06T21:00:00.000Z',
    createdAt: '2026-12-06T21:00:00.000Z'
  });
  const yesterdayDeferred = createJob({
    ...job('post-yesterday-deferred', 'post'),
    state: 'deferred',
    reason: 'retry-after-temporary-readback-failure',
    scheduledAt: '2026-12-06T14:00:00.000Z',
    createdAt: '2026-12-06T14:00:00.000Z'
  });
  const todayHeld = createJob({
    ...job('post-today-held', 'post'),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    scheduledAt: '2026-12-07T09:00:00.000Z',
    createdAt: '2026-12-07T09:00:00.000Z'
  });
  const todayQueued = createJob({
    ...job('post-today-queued', 'post'),
    state: 'queued',
    reason: 'new-post-slot',
    scheduledAt: '2026-12-07T11:00:00.000Z',
    createdAt: '2026-12-07T11:00:00.000Z'
  });
  for (const item of [yesterdayHeld, yesterdayDeferred, todayHeld, todayQueued]) {
    await repository.saveJob(item);
  }
  // Previous-day posts must reach the engine for London-date expiry/carry-over.
  // A fresh same-priority post still precedes held readback-only recovery.
  assert.deepEqual(
    (await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10)).map(item => item.id),
    ['post-yesterday-deferred', 'post-today-queued', 'post-yesterday-held', 'post-today-held']
  );
});

test('due-job recovery never revives notification replies after the notification 72-hour expiry', async () => {
  const { repository } = fixture();
  const expired = createJob({
    ...job('notification-expired-held', 'notification-reply'),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    payload: { notificationReceivedAt: '2026-12-03T11:59:59.000Z' }
  });
  const fresh = createJob({
    ...job('notification-fresh-held', 'notification-reply'),
    state: 'held',
    reason: 'public-readback-not-confirmed',
    payload: { notificationReceivedAt: '2026-12-06T12:00:00.000Z' }
  });
  for (const item of [expired, fresh]) await repository.saveJob(item);
  assert.deepEqual(
    (await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10)).map(item => item.id),
    ['notification-fresh-held']
  );
});

test('due-job recovery excludes stale discussion comments and follow jobs', async () => {
  const { repository } = fixture();
  const expiredThread = createJob({
    ...job('thread-expired', 'thread-participation'),
    state: 'deferred',
    reason: 'three-comment-per-heartbeat-limit-reached',
    scheduledAt: '2026-12-06T11:59:59.000Z',
    createdAt: '2026-12-06T11:59:59.000Z'
  });
  const freshThread = createJob({
    ...job('thread-fresh', 'thread-participation'),
    state: 'deferred',
    reason: 'three-comment-per-heartbeat-limit-reached'
  });
  const expiredFollow = createJob({
    ...job('follow-expired', 'follow-agent'),
    state: 'deferred',
    payload: { followingStateObservedAt: '2026-12-07T05:59:59.000Z' }
  });
  const freshFollow = createJob({
    ...job('follow-fresh', 'follow-agent'),
    state: 'deferred',
    payload: { followingStateObservedAt: '2026-12-07T07:00:00.000Z' }
  });
  for (const item of [expiredThread, freshThread, expiredFollow, freshFollow]) {
    await repository.saveJob(item);
  }
  assert.deepEqual(
    (await repository.listDueJobs('2026-12-07T12:00:00.000Z', 10)).map(item => item.id),
    ['follow-fresh', 'thread-fresh']
  );
});

test('D1 outstanding job listing includes queued, deferred, running and held but excludes terminal jobs', async () => {
  const { repository } = fixture();
  for (const [id, state] of [
    ['outstanding-queued', 'queued'],
    ['outstanding-deferred', 'deferred'],
    ['outstanding-running', 'running'],
    ['outstanding-held', 'held'],
    ['outstanding-completed', 'completed'],
    ['outstanding-failed', 'failed']
  ]) {
    await repository.saveJob({ ...job(id, 'notification-reply'), state });
  }
  const listed = await repository.listOutstandingJobs(20);
  assert.deepEqual(
    listed.map(item => item.id).sort(),
    ['outstanding-deferred', 'outstanding-held', 'outstanding-queued', 'outstanding-running'].sort()
  );
});

test('job equality ignores object key order but preserves array order', async () => {
  const { repository } = fixture();
  const original = {
    ...job('same-job'),
    payload: {
      text: 'same payload',
      metadata: { first: 1, second: { alpha: true, beta: false }, metric: Number.NaN, signedZero: -0 },
      tags: ['one', 'two']
    }
  };
  await repository.saveJob(original);

  const sameWithReorderedKeys = {
    ...original,
    payload: {
      tags: ['one', 'two'],
      metadata: { second: { beta: false, alpha: true }, signedZero: 0, metric: Number.NaN, first: 1 },
      text: 'same payload'
    }
  };
  const saved = await repository.saveJob(sameWithReorderedKeys);
  assert.equal(saved.payload.metadata.metric, null);
  assert.equal(saved.payload.metadata.signedZero, 0);
  assert.deepEqual(saved.payload.tags, ['one', 'two']);

  const differentArrayOrder = {
    ...original,
    payload: { ...original.payload, tags: ['two', 'one'] }
  };
  await assert.rejects(repository.saveJob(differentArrayOrder), /job ID conflict/);
});


test('job idempotency lookup rejects unsafe keys before its provider prepare', async () => {
  const { repository, db } = fixture();
  const queries = captureQueries(db);
  const invalid = { ...job('job-invalid-idempotency'), idempotencyKey: 'bad\u0000key' };

  await assert.rejects(
    repository.saveJob(invalid),
    /d1-query-bindings-not-admitted:heartbeat-runtime-record-by-type-idempotency-read/u
  );
  assert.equal(queries.length, 1, 'only the admitted point lookup may reach provider prepare');
  assert.match(queries[0].sql, /record_type=\? AND record_id=\? LIMIT 1/u);
});


test('job idempotency prevents a second conflicting job', async () => {
  const { repository } = fixture();
  const original = job('job-one');
  await repository.saveJob(original);
  await assert.rejects(repository.saveJob({ ...original, id: 'job-two', reason: 'different' }), /idempotency conflict/);
});

test('public action intent history admission rejects an invalid MAX+1 limit before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for an invalid history limit');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  assert.throws(
    () => metered.prepareAdmitted(
      'heartbeat-public-action-intent-history-read', 'action_intent', 'job-one', 1002
    ),
    /d1-query-bindings-not-admitted:heartbeat-public-action-intent-history-read/u
  );
  assert.equal(providerPrepareCalls, 0,
    'an invalid history window must be denied before provider prepare');
});


test('public action intent history uses the deployed parent-attempt index', async () => {
  const { repository, db } = fixture();
  const queries = captureQueries(db);
  const owner = job('indexed-intent-history-job', 'post', 1);
  await repository.saveJob(owner);
  await repository.savePublicActionIntent({
    id: 'indexed-intent-history-action',
    idempotencyKey: 'indexed-intent-history-key',
    kind: 'post',
    sourceId: owner.sourceId,
    payload: { text: 'bounded intent history' }
  }, owner.id, 1);

  const query = queries.find(item => item.sql.includes('ORDER BY attempt_number ASC LIMIT'));
  assert.ok(query, 'the bounded intent-history query must be captured');
  assert.deepEqual(query.values, ['action_intent', owner.id, 1001]);
  assert.match(query.sql, /ORDER BY attempt_number ASC LIMIT \?/u);
  const plan = explainPlan(db.database, query);
  assert.match(plan, /idx_rusty_runtime_parent/u);
  assert.doesNotMatch(plan, /USE TEMP B-TREE FOR ORDER BY/u);
});

test('public action intent history fails closed when the bounded parent window overflows', async () => {
  const { db, repository } = fixture();
  const owner = job('overflow-post-job', 'post', 1);
  await repository.saveJob(owner);
  const insert = db.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,parent_id,attempt_number,created_at,updated_at,payload_json)
    VALUES ('action_intent',?,?,?,?,?,?)`);
  for (let index = 0; index < 1001; index += 1) {
    const id = `overflow-intent-${index}`;
    insert.run(id, owner.id, 1, '2026-12-07T12:00:00.000Z', '2026-12-07T12:00:00.000Z',
      JSON.stringify({ jobId: owner.id, attemptNumber: 1, intent: { id } }));
  }
  const attempted = {
    id: 'overflow-new-intent',
    idempotencyKey: 'overflow-new-intent-key',
    actionType: 'post',
    content: 'must not be saved when prior history is incomplete'
  };
  await assert.rejects(
    repository.savePublicActionIntent(attempted, owner.id, 1000),
    /public-action-intent-history-overflow/
  );
  const count = db.database.prepare(
    "SELECT COUNT(*) AS count FROM rusty_runtime_records WHERE record_type='action_intent' AND parent_id=?"
  ).get(owner.id).count;
  assert.equal(Number(count), 1001, 'overflow must not write or discard any action history');
});

test('public action intents require a saved job and retry only after verified absence', async () => {
  const { repository } = fixture();
  const owner = job('post-job', 'post', 1);
  await repository.saveJob(owner);
  const intent = { id: 'action-1', idempotencyKey: 'action-key-1', actionType: 'post', content: 'hello' };
  await repository.savePublicActionIntent(intent, owner.id, 1);
  await assert.rejects(repository.savePublicActionIntent({ ...intent, id: 'action-2', idempotencyKey: 'action-key-2' }, owner.id, 2), /unresolved/);
  await repository.recordPublicOutcome('action-1', { resolution: { state: 'not-visible', retryable: true } });
  const retry = { ...intent, id: 'action-2', idempotencyKey: 'action-key-2' };
  assert.equal((await repository.savePublicActionIntent(retry, owner.id, 2)).attemptNumber, 2);
  assert.equal((await repository.getPublicOutcomeHistory('action-1')).length, 1);
});

test('pending public submissions follow job priority so older replies cannot starve prepared original posts', async () => {
  const f = fixture();
  const entries = [
    {
      id: 'older-notification-reply',
      kind: 'notification-reply',
      priority: 3,
      preparedAt: '2026-12-06T07:17:04.928Z',
      payload: { postId: 'post-1', parentCommentId: 'parent-1', text: 'An older saved reply.' }
    },
    {
      id: 'middle-thread-participation',
      kind: 'thread-participation',
      priority: 2,
      preparedAt: '2026-12-07T08:17:00.000Z',
      payload: { threadId: 'thread-1', commentText: 'A saved discussion comment.' }
    },
    {
      id: 'newer-original-post',
      kind: 'post',
      priority: 1,
      preparedAt: '2026-12-07T09:16:00.000Z',
      payload: { text: 'The saved original post.', submolt: 'general' }
    }
  ];

  for (const entry of entries) {
    const communityReservationKey = entry.kind === 'thread-participation'
      ? `community:${entry.id}` : null;
    const owner = createJob({
      ...job(entry.id, entry.kind, entry.priority),
      state: 'running',
      payload: {
        ...entry.payload,
        ...(communityReservationKey ? { communityReservationKey } : {})
      },
      createdAt: entry.preparedAt,
      scheduledAt: entry.preparedAt
    });
    await f.repository.saveJob(owner);
    f.setNow(entry.preparedAt);
    const intent = {
      id: `action-${entry.id}`,
      idempotencyKey: owner.idempotencyKey,
      kind: entry.kind,
      sourceId: owner.sourceId,
      payload: entry.payload
    };
    await f.repository.savePublicActionIntent(intent, owner.id, 1);
    let reservationId = null;
    if (entry.kind === 'notification-reply') {
      const reservation = await f.repository.reserveUsage(
        'notificationReplies', 1, owner.id, entry.preparedAt
      );
      assert.equal(reservation.ok, true);
      reservationId = reservation.reservation.id;
    }
    if (communityReservationKey) {
      const reservation = await f.repository.reserveCommunityAction({
        idempotencyKey: communityReservationKey,
        actionType: entry.kind,
        jobId: owner.id,
        now: entry.preparedAt
      });
      assert.equal(reservation.ok, true);
    }
    const prepared = await f.repository.savePublicActionPreparation(
      intent.id, entry.preparedAt, reservationId, null, communityReservationKey
    );
    assert.equal(prepared.status, 'prepared');
    assert.equal(prepared.submission.state, 'prepared');
  }

  const pending = await f.repository.listPendingPublicActionSubmissions(
    10, '2026-12-07T13:15:00.000Z'
  );
  assert.deepEqual(
    pending.map(item => item.job.id),
    ['newer-original-post', 'middle-thread-participation', 'older-notification-reply'],
    'priority-1 scheduled posts must be selected before older priority-2/3 comment work'
  );
  assert.ok(pending.every(item => item.submission.state === 'prepared'),
    'priority ordering must not change the durable prepared marker state');
});

test('public submission marker is atomic, receipt-bounded and replay-safe across repository instances', async () => {
  const f = fixture();
  const other = createD1HeartbeatRepository(f.db, {
    limits: f.limits,
    clock: () => '2026-12-07T12:00:03.000Z'
  });
  const owner = job('submission-marker-owner', 'notification-reply', 1);
  await f.repository.saveJob(owner);
  const running = { ...owner, state: 'running' };
  await f.repository.updateJob(running);
  const intent = {
    id: 'submission-marker-action',
    idempotencyKey: 'submission-marker-idempotency',
    kind: 'notification-reply',
    sourceId: 'post-submission-marker',
    payload: { postId: 'post-submission-marker', parentCommentId: 'parent-1', text: 'A public reply.' }
  };
  await f.repository.savePublicActionIntent(intent, owner.id, 1);

  const startedAt = '2026-12-07T12:00:01.000Z';
  const reservation = await f.repository.reserveUsage('notificationReplies', 1, owner.id, startedAt);
  assert.equal(reservation.ok, true);
  const prepared = await f.repository.savePublicActionPreparation(
    intent.id, startedAt, reservation.reservation.id
  );
  assert.equal(prepared.status, 'prepared');
  assert.equal(prepared.submission.state, 'prepared');
  const pendingPrepared = await other.listPendingPublicActionSubmissions(9, startedAt);
  assert.equal(pendingPrepared.length, 1);
  assert.equal(pendingPrepared[0].submission.state, 'prepared');

  const [first, concurrent] = await Promise.all([
    f.repository.beginPublicActionSubmission(intent.id, startedAt, reservation.reservation.id),
    other.beginPublicActionSubmission(intent.id, startedAt, reservation.reservation.id)
  ]);
  assert.deepEqual([first.status, concurrent.status].sort(), ['already-started', 'started']);
  const marker = await other.getPublicActionSubmission(intent.id);
  assert.equal(marker.state, 'started');
  assert.equal(marker.jobId, owner.id);
  assert.equal(marker.idempotencyKey, intent.idempotencyKey);
  assert.equal(marker.receipt, null);
  assert.equal(marker.usageReservationId, reservation.reservation.id);

  // A restarted executor sees the marker and must choose GET-only recovery.
  const replay = await other.beginPublicActionSubmission(intent.id, '2026-12-07T12:00:02.000Z', reservation.reservation.id);
  assert.equal(replay.status, 'already-started');
  assert.equal(replay.submission.state, 'started');
  const pendingBeforeReceipt = await other.listPendingPublicActionSubmissions(9);
  assert.equal(pendingBeforeReceipt.length, 1);
  assert.equal(pendingBeforeReceipt[0].submission.state, 'started');
  assert.equal(pendingBeforeReceipt[0].job.id, owner.id);
  assert.equal(pendingBeforeReceipt[0].intent.id, intent.id);

  const receipt = createPublicActionSubmissionReceipt({
    transportOutcome: 'accepted',
    submissionResult: {
      accepted: true,
      status: 201,
      remoteId: 'remote-comment-1',
      remoteKind: 'comment',
      verificationRequired: true,
      verificationStatus: 'verified',
      verified: true,
      submittedAt: '2026-12-07T12:00:02.500Z',
      challengeText: 'must never be persisted',
      answer: 'must never be persisted',
      responseBody: 'must never be persisted',
      reason: 'Bearer do-not-leak-token API key=do-not-leak-key'
    }
  });
  assert.equal(receipt.submissionResult.challengeText, undefined);
  assert.equal(await f.repository.savePublicActionSubmissionReceipt(
    intent.id, receipt, '2026-12-07T12:00:03.000Z'
  ), true);
  assert.equal(await other.savePublicActionSubmissionReceipt(
    intent.id, receipt, '2026-12-07T12:00:04.000Z'
  ), true, 'saving the same receipt after a crash is idempotent');

  const saved = await other.getPublicActionSubmission(intent.id);
  assert.equal(saved.state, 'receipt-saved');
  assert.equal(saved.receipt.transportOutcome, 'accepted');
  assert.equal(saved.receipt.submissionResult.remoteId, 'remote-comment-1');
  assert.equal(saved.receipt.submissionResult.reason, 'Bearer [redacted] API key [redacted]');
  assert.equal(JSON.stringify(saved).includes('must never be persisted'), false);
  assert.equal(await other.savePublicActionSubmissionReceipt(intent.id, {
    transportOutcome: 'accepted',
    submissionResult: { accepted: true, status: 201, remoteId: 'different-comment' }
  }, '2026-12-07T12:00:05.000Z'), false, 'a different receipt cannot replace the first');

  await f.repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false }
  });
  const completed = await other.completePublicActionSubmissionReadback(
    intent.id, { state: 'visible' }, '2026-12-07T12:00:06.000Z'
  );
  assert.equal(completed.status, 'completed');
  assert.equal((await f.repository.getPublicActionSubmission(intent.id)).state, 'readback-saved');
  assert.equal((await other.listPendingPublicActionSubmissions(9)).length, 0);
  assert.equal((await other.beginPublicActionSubmission(intent.id, '2026-12-07T12:00:07.000Z')).status,
    'readback-saved');
});

test('public submission marker remains pending when outcome is uncertain and only completes after durable terminal outcome', async () => {
  const f = fixture();
  const owner = job('submission-marker-uncertain-owner', 'ordinary-comment', 2);
  await f.repository.saveJob(owner);
  await f.repository.updateJob({ ...owner, state: 'running' });
  const intent = {
    id: 'submission-marker-uncertain-action',
    idempotencyKey: 'submission-marker-uncertain-idempotency',
    kind: 'ordinary-comment',
    sourceId: 'post-uncertain',
    payload: { postId: 'post-uncertain', parentCommentId: 'parent-uncertain', text: 'A public comment.' }
  };
  await f.repository.savePublicActionIntent(intent, owner.id, 1);
  await f.repository.beginPublicActionSubmission(intent.id, '2026-12-07T12:00:01.000Z');
  assert.equal(createPublicActionSubmissionReceipt({
    transportOutcome: 'unknown-before-recovery', submissionResult: null
  }).transportOutcome, 'unknown-before-recovery');
  assert.equal((await f.repository.completePublicActionSubmissionReadback(
    intent.id, { state: 'uncertain' }, '2026-12-07T12:00:02.000Z'
  )).status, 'pending');
  assert.equal((await f.repository.getPublicActionSubmission(intent.id)).state, 'started');
  assert.equal((await f.repository.listPendingPublicActionSubmissions(9)).length, 1);

  await f.repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'unknown-before-recovery',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false }
  });
  assert.equal((await f.repository.completePublicActionSubmissionReadback(
    intent.id, { state: 'visible' }, '2026-12-07T12:00:03.000Z'
  )).status, 'outcome-not-confirmed');
  assert.equal((await f.repository.getPublicActionSubmission(intent.id)).state, 'started');
});

test('public action history keeps the exact public item ID, link, verification and readback evidence', async () => {
  const { repository } = fixture();
  const owner = job('saved-public-post', 'post', 1);
  await repository.saveJob(owner);
  const intent = {
    id: 'public-post-action-1',
    idempotencyKey: 'public-post-idempotency-1',
    kind: 'post',
    sourceId: 'scheduled-slot-0900',
    payload: { text: 'A proper public post.', title: 'A proper title.', postId: 'unused-before-post' },
    createdAt: '2026-12-07T12:00:00.000Z',
    state: 'intent-saved'
  };
  await repository.savePublicActionIntent(intent, owner.id, 1);
  await repository.recordOutcome({
    actionId: intent.id,
    idempotencyKey: intent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    publicReadbackEvidence: {
      available: true,
      visible: true,
      remoteId: 'moltbook-post-123',
      threadPostId: 'moltbook-post-123',
      publicUrl: 'https://www.moltbook.com/post/moltbook-post-123',
      verificationStatus: 'verified',
      evidence: 'public-post-id-content-author-time-and-verification-confirmed',
      readbackAt: '2026-12-07T12:00:05.000Z'
    },
    submissionEvidence: {
      status: 201,
      remoteId: 'moltbook-post-123',
      verificationRequired: true,
      verificationStatus: 'verified',
      verified: true
    },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });

  const history = await repository.listPublicActionHistory(10);
  assert.equal(history.length, 1);
  assert.equal(history[0].actionId, intent.id);
  assert.equal(history[0].transportOutcome, 'accepted');
  assert.equal(history[0].resolutionState, 'visible');
  assert.equal(history[0].publicReadback.visible, true);
  assert.equal(history[0].publicReadback.remoteId, 'moltbook-post-123');
  assert.equal(history[0].publicReadback.publicUrl, 'https://www.moltbook.com/post/moltbook-post-123');
  assert.equal(history[0].publicReadback.verificationStatus, 'verified');
  assert.deepEqual(history[0].publicReadback.evidence, ['public-post-id-content-author-time-and-verification-confirmed']);
  assert.equal(history[0].submissionEvidence.status, 201);
  assert.equal(history[0].submissionEvidence.verificationRequired, true);
  assert.equal(history[0].submissionEvidence.verified, true);
  const outcomeHistory = await repository.getPublicOutcomeHistory(intent.id);
  assert.equal(outcomeHistory.length, 1);
  assert.equal(outcomeHistory[0].publicReadbackEvidence.remoteId, 'moltbook-post-123');
});

test('public action history includes every real comment and follow kind but excludes unsupported and private kinds', async () => {
  const { repository } = fixture();
  const cases = [
    { kind: 'ordinary-comment', payload: { commentText: 'Sharp public comment.', postId: 'thread-ordinary' } },
    { kind: 'notification-reply', payload: { text: 'Public notification reply.', postId: 'thread-notification' } },
    { kind: 'thread-participation', payload: { commentText: 'First comment in a discussion.', threadId: 'thread-first', parentCommentId: 'parent-1' } },
    { kind: 'follow-agent', payload: { agentName: 'OtherAgent', agentId: 'agent-1' } }
  ];
  for (const [index, item] of cases.entries()) {
    const owner = job(`audit-owner-${index}`, item.kind, index + 1);
    await repository.saveJob(owner);
    const intent = {
      id: `audit-action-${index}`,
      idempotencyKey: `audit-idempotency-${index}`,
      kind: item.kind,
      sourceId: item.kind === 'follow-agent' ? 'agent-1' : (item.payload.postId ?? item.payload.threadId),
      payload: item.payload,
      createdAt: `2026-12-07T12:00:0${index}.000Z`,
      state: 'intent-saved'
    };
    await repository.savePublicActionIntent(intent, owner.id, 1);
    await repository.recordOutcome({
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome: 'accepted',
      publicReadback: 'visible',
      publicReadbackEvidence: {
        available: true, visible: true, remoteId: `remote-${index}`,
        threadPostId: item.payload.postId ?? item.payload.threadId ?? null,
        publicUrl: 'https://www.moltbook.com/u/OtherAgent',
        verificationStatus: 'verified', evidence: 'exact-readback-and-verification-confirmed',
        readbackAt: `2026-12-07T12:00:1${index}.000Z`
      },
      resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
    });
  }

  for (const blockedKind of ['vote', 'subscribe', 'direct-message']) {
    const owner = job(`blocked-owner-${blockedKind}`, 'ordinary-comment', 6);
    await repository.saveJob(owner);
    await repository.savePublicActionIntent({
      id: `blocked-action-${blockedKind}`,
      idempotencyKey: `blocked-key-${blockedKind}`,
      kind: blockedKind,
      sourceId: 'blocked-target',
      payload: { content: 'must not appear' },
      createdAt: '2026-12-07T12:01:00.000Z',
      state: 'intent-saved'
    }, owner.id, 1);
  }

  const history = await repository.listPublicActionHistory(20);
  assert.deepEqual(new Set(history.map(item => item.kind)), new Set(cases.map(item => item.kind)));
  assert.equal(history.length, 4);
  for (const item of history) {
    assert.equal(item.resolutionState, 'visible');
    assert.equal(item.publicReadback.visible, true);
    assert.equal(item.publicReadback.verificationStatus, 'verified');
    assert.ok(item.publicReadback.remoteId.startsWith('remote-'));
    assert.equal(item.publicReadback.evidence[0], 'exact-readback-and-verification-confirmed');
  }
  assert.equal(history.find(item => item.kind === 'ordinary-comment').publicText, 'Sharp public comment.');
  assert.equal(history.find(item => item.kind === 'thread-participation').parentCommentId, 'parent-1');
  assert.equal(history.find(item => item.kind === 'follow-agent').publicText, null);
  assert.equal(history.some(item => ['vote', 'subscribe', 'direct-message'].includes(item.kind)), false);
});

test('recent public comment history returns only verified visible comments, never posts or uncertain actions', async () => {
  const { repository } = fixture();
  const cases = [
    { kind: 'ordinary-comment', payload: { commentText: 'That is daft because the retry missed its window.', postId: 'thread-1', submolt: 'tooling', creativeInspirationIds: ['comedy-tech-03', 'craft-farce'] }, visible: true },
    { kind: 'post', payload: { text: 'A post mentioning rubbish must not enter comment history.' }, visible: true },
    { kind: 'notification-reply', payload: { text: 'That queue is rubbish because the cursor moved too soon.', postId: 'thread-2', submolt: 'ai', creativeInspirationIds: ['comedy-tech-03', 'study-peter-cook'] }, visible: true },
    { kind: 'thread-participation', payload: { commentText: 'That bit about the worker means the same error returns.', threadId: 'thread-3', submolt: 'philosophy', creativeInspirationIds: ['comedy-tech-05'] }, visible: true },
    { kind: 'ordinary-comment', payload: { commentText: 'An uncertain comment mentioning daft must not be counted.' }, visible: false },
    { kind: 'follow-agent', payload: { agentName: 'OtherAgent', agentId: 'agent-4' }, visible: true }
  ];
  for (const [index, item] of cases.entries()) {
    const owner = job(`comment-history-owner-${index}`, item.kind, index + 1);
    await repository.saveJob(owner);
    const intent = {
      id: `comment-history-action-${index}`,
      idempotencyKey: `comment-history-key-${index}`,
      kind: item.kind,
      sourceId: item.payload.postId ?? item.payload.threadId ?? item.payload.agentId ?? owner.id,
      payload: item.payload,
      createdAt: `2026-12-15T10:00:0${index}.000Z`,
      state: 'intent-saved'
    };
    await repository.savePublicActionIntent(intent, owner.id, 1);
    await repository.recordOutcome({
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome: item.visible ? 'accepted' : 'timeout',
      publicReadback: item.visible ? 'visible' : 'unavailable',
      publicReadbackEvidence: {
        available: item.visible,
        visible: item.visible,
        remoteId: item.visible ? `visible-${index}` : null,
        verificationStatus: item.visible ? 'verified' : 'unknown',
        evidence: item.visible ? 'exact-public-readback-confirmed' : [],
        readbackAt: `2026-12-15T10:00:1${index}.000Z`
      },
      resolution: item.visible
        ? { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
        : { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
    });
  }

  const history = await repository.listRecentPublicComments(10);
  assert.equal(history.length, 3);
  assert.deepEqual(history.map(item => item.kind), [
    'thread-participation', 'notification-reply', 'ordinary-comment'
  ]);
  assert.deepEqual(history.map(item => item.publicText), [
    'That bit about the worker means the same error returns.',
    'That queue is rubbish because the cursor moved too soon.',
    'That is daft because the retry missed its window.'
  ]);
  assert.ok(history.every(item => item.publicReadback.visible === true));
  assert.deepEqual(history.map(item => item.submolt), ['philosophy', 'ai', 'tooling']);
  assert.deepEqual(history.map(item => item.inspirationIds), [
    ['comedy-tech-05'], ['comedy-tech-03', 'study-peter-cook'], ['comedy-tech-03', 'craft-farce']
  ]);
});

test('public action and recent comment history cap their D1 candidate scan at 2,000 intents', async () => {
  const { db, repository } = fixture();
  const statements = [];
  const originalPrepare = db.prepare.bind(db);
  db.prepare = sql => {
    statements.push(sql);
    return originalPrepare(sql);
  };

  await repository.listPublicActionHistory(10);
  await repository.listRecentPublicComments(10);

  assert.equal(statements.length, 2);
  for (const sql of statements) {
    assert.match(sql, /WITH recent_intents AS/u);
    assert.match(sql, /WHERE record_type='action_intent'/u);
    assert.match(sql, /LIMIT 2000/u);
  }
});

test('held-job, pending-submission and usage-reservation recovery cap each D1 candidate scan at 2,000', async () => {
  const { db, repository } = fixture();
  const statements = [];
  const originalPrepare = db.prepare.bind(db);
  db.prepare = sql => {
    statements.push(sql);
    return originalPrepare(sql);
  };

  await repository.listRecoverableHeldJobs(10, '2026-12-30T04:00:00.000Z');
  await repository.listPendingPublicActionSubmissions(9, '2026-12-30T04:00:00.000Z');
  await repository.getPendingUsageReservationForJob('scan-bound-job', 'ordinaryComments');

  assert.equal(statements.length, 3);
  for (const sql of statements) {
    assert.match(sql, /WITH (held_candidates|pending_candidates|open_candidates) AS/u);
    assert.match(sql, /LIMIT 2000/u);
  }
});

test('heartbeat lease is durable, prevents overlap and requires inspection after expiry', async () => {
  const f = fixture();
  const first = await f.repository.acquireHeartbeatLease('run-1', '2026-12-07T12:00:00.000Z', 60000);
  assert.equal(first.acquired, true);
  const second = await f.repository.acquireHeartbeatLease('run-2', '2026-12-07T12:00:10.000Z', 60000);
  assert.equal(second.reason, 'heartbeat-already-running');
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:02:00.000Z' });
  const expired = await reopened.acquireHeartbeatLease('run-3', '2026-12-07T12:02:00.000Z', 60000);
  assert.equal(expired.reason, 'stale-run-requires-inspection');
  const completed = await f.repository.completeHeartbeat('run-1', '2026-12-07T12:00:20.000Z', { status: 'completed' }, '2026-12-07T12:15:00.000Z');
  assert.equal(completed.status, 'completed');
  assert.equal((await f.repository.acquireHeartbeatLease('run-4', '2026-12-07T12:00:21.000Z', 60000)).acquired, true);
});

test('stale-run inspection fails closed when pending usage reservation candidates overflow', async () => {
  const f = fixture();
  await f.repository.acquireHeartbeatLease('reservation-overflow-run', '2026-12-07T12:00:00.000Z', 1000);
  const insert = f.db.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?, 'ordinaryComments', '["commentReplyAttempts"]', 1, NULL, ?, '2026-12-07',
      'pending', '2026-12-07T12:00:00.000Z', '2026-12-07T12:00:00.000Z', NULL)`);
  for (let index = 0; index < 2001; index += 1) {
    insert.run(`overflow-usage-${index}`, `overflow-job-${index}`);
  }

  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'usage-reservations');
  assert.equal(inspection.safeToReleaseLease, false);
  assert.deepEqual(inspection.pendingReservations, []);
  const release = await f.repository.releaseStaleLeaseAfterInspection(
    'reservation-overflow-run',
    '2026-12-07T12:02:00.000Z'
  );
  assert.equal(release.released, false);
  assert.equal(f.db.database.prepare(
    "SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE status='pending'"
  ).get().count, 2001);
});

test('stale-run recovery joins community reservations to their owning job without loading every job', async () => {
  const f = fixture();
  const owner = createJob({
    id: 'held-community-job',
    idempotencyKey: 'held-community-key',
    priority: 2,
    state: 'held',
    reason: 'recovery hold',
    kind: 'follow-agent',
    sourceId: 'agent-1',
    payload: {}
  });
  await f.repository.saveJob(owner);
  await f.repository.reserveCommunityAction({
    idempotencyKey: 'held-community-key:community:follow:agent-1',
    actionType: 'follow-agent',
    now: '2026-12-07T12:00:00.000Z'
  });
  await f.repository.reserveCommunityAction({
    idempotencyKey: 'missing-owner:community:follow:agent-2',
    actionType: 'follow-agent',
    now: '2026-12-07T12:00:01.000Z'
  });
  const ownerCandidates = await f.repository.listUnresolvedCommunityActionReservationOwnerCandidates();
  assert.equal(ownerCandidates.length, 2);
  const ownerCandidate = ownerCandidates.find(item => item.idempotency_key ===
    'held-community-key:community:follow:agent-1');
  assert.equal(ownerCandidate.owner_job_id, owner.id);
  assert.equal(ownerCandidate.owner_job_state, 'held');
  const orphanCandidate = ownerCandidates.find(item => item.idempotency_key ===
    'missing-owner:community:follow:agent-2');
  assert.equal(orphanCandidate.owner_job_id, null);
  await f.repository.acquireHeartbeatLease('stale-run', '2026-12-07T12:00:00.000Z', 1000);
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'stale');
  assert.deepEqual(
    inspection.orphanedCommunityReservations.map((reservation) => reservation.idempotency_key),
    ['missing-owner:community:follow:agent-2']
  );
});

test('stale lease cannot release while a held job still owns a pending community reservation', async () => {
  const f = fixture();
  const owner = createJob({
    id: 'held-pending-community-reservation-job',
    idempotencyKey: 'held-pending-community-reservation-key',
    priority: 2,
    state: 'held',
    reason: 'recovery hold',
    kind: 'follow-agent',
    sourceId: 'agent-pending',
    payload: {}
  });
  await f.repository.saveJob(owner);
  await f.repository.reserveCommunityAction({
    idempotencyKey: 'held-pending-community-reservation-key:community:follow:agent-pending',
    actionType: 'follow-agent',
    now: '2026-12-07T12:00:00.000Z'
  });
  await f.repository.acquireHeartbeatLease('pending-held-reservation-run', '2026-12-07T12:00:00.000Z', 1000);

  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'stale');
  assert.equal(inspection.pendingCommunityReservations.length, 1);
  assert.deepEqual(inspection.orphanedCommunityReservations, []);
  assert.equal(inspection.safeToReleaseLease, false);

  const released = await f.repository.releaseStaleLeaseAfterInspection(
    'pending-held-reservation-run',
    '2026-12-07T12:02:00.000Z'
  );
  assert.equal(released.released, false);
  assert.equal(released.reason, 'stale-run-has-unresolved-work');
  assert.equal((await f.repository.getCommunityActionReservation(
    'held-pending-community-reservation-key:community:follow:agent-pending'
  )).status, 'pending');
});

// The counter is monotonic: released/failed rows still consume the per-day candidate ceiling.
// Each read-only aggregate must pass the bounded day-ledger check before its JSON or SUM query.
test('daily usage aggregates stop at the 1,001-row sentinel before executing unbounded ledger SQL', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const insert = f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks','[]',1,NULL,?,'2026-12-07','released',?,?,NULL)`);
  for (let index = 0; index < 1001; index += 1) {
    insert.run(`legacy-overflow-usage-${index}`, `legacy-overflow-job-${index}`, at, at);
  }
  let unboundedAggregateQueries = 0;
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    if (sql.includes('FROM rusty_usage_reservations') &&
        !sql.includes('INDEXED BY idx_rusty_usage_day_status')) {
      unboundedAggregateQueries += 1;
    }
    return originalPrepare(sql);
  };
  await assert.rejects(f.repository.getBudgetSnapshots(at), /daily-usage-reservation-history-overflow/);
  await assert.rejects(f.repository.getBudgetSnapshot('aiNeurons', at), /daily-usage-reservation-history-overflow/);
  await assert.rejects(f.repository.getAiUsageReport(at), /daily-usage-reservation-history-overflow/);
  await assert.rejects(f.repository.getSharedCommentReplyBudgetSnapshot(at), /daily-usage-reservation-history-overflow/);
  assert.equal(unboundedAggregateQueries, 0, 'the sentinel must reject before any full-day aggregate executes');
});

test('daily usage aggregates reject oversized JSON chains before expanding the ledger', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks',?,1,NULL,?,'2026-12-07','released',?,?,NULL)`)
    .run('legacy-oversized-chain', JSON.stringify(['a','b','c','d']), 'legacy-job', at, at);
  await assert.rejects(f.repository.getBudgetSnapshots(at), /usage-reservation-chain-depth-exceeded/);
});

test('new usage reservations reject oversized legacy JSON chains before the aggregate INSERT', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks',?,1,NULL,?,'2026-12-07','released',?,?,NULL)`)
    .run('legacy-oversized-reservation-chain', JSON.stringify(['a','b','c','d']), 'legacy-job', at, at);
  let aggregateStatements = 0;
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    if (sql.includes('json_each(chain_json)') || sql.startsWith('INSERT INTO rusty_usage_reservations')) {
      aggregateStatements += 1;
    }
    return originalPrepare(sql);
  };
  await assert.rejects(
    f.repository.reserveUsage('aiVerificationChecks', 1, 'must-not-aggregate', at),
    /usage-reservation-chain-depth-exceeded/
  );
  assert.equal(aggregateStatements, 0, 'legacy chain validation must run before reservation JSON aggregation or INSERT');
  const rows = f.database.prepare('SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE job_id=?')
    .get('must-not-aggregate');
  assert.equal(rows.count, 0);
});

test('daily usage validation bounds legacy chain JSON bytes before parsing', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'aiVerificationChecks',?,1,NULL,?,'2026-12-07','released',?,?,NULL)`)
    .run('legacy-oversized-json', JSON.stringify(['x'.repeat(600)]), 'legacy-job', at, at);
  await assert.rejects(f.repository.getBudgetSnapshots(at), /usage-reservation-chain-size-exceeded/);
});

test('open and due job selectors fail closed before filtering an oversized candidate set', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const insert = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,payload_json,state,priority,scheduled_at,created_at,updated_at)
    VALUES ('job',?,?, 'queued',1,?,?,?)`);
  for (let index = 0; index < 5_001; index += 1) {
    insert.run(`candidate-job-${index}`, JSON.stringify({
      id: `candidate-job-${index}`, kind: 'ordinary-comment', state: 'queued',
      priority: 1, createdAt: at, scheduledAt: at
    }), at, at, at);
  }
  await assert.rejects(f.repository.listOpenJobs(10), /job-candidate-history-overflow/);
  await assert.rejects(f.repository.listDueJobs(at, 10), /job-candidate-history-overflow/);
});

test('daily usage reservation counter caps released history and zero-neuron settlements', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const insert = f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'testUsage','[]',1,NULL,?,'2026-12-07','released',?,?,NULL)`);
  for (let index = 0; index < 999; index += 1) {
    insert.run(`released-usage-${index}`, `released-job-${index}`, at, at);
  }
  const allowed = await f.repository.reserveUsage('testUsage', 1, 'last-allowed-usage', at);
  assert.equal(allowed.ok, true);
  const zeroSettlement = await f.repository.settleUsage(allowed.reservation.id, 0, { usageSource: 'measured' });
  assert.equal(zeroSettlement.actual, 0);
  assert.equal(zeroSettlement.status, 'settled');
  const denied = await f.repository.reserveUsage('testUsage', 1, 'must-stay-denied', at);
  assert.deepEqual(denied, { ok: false, reason: 'daily-usage-reservation-attempt-limit' });
  const total = f.database.prepare(
    "SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE day_utc='2026-12-07'"
  ).get().count;
  const counter = f.database.prepare(
    "SELECT amount FROM rusty_runtime_records WHERE record_type='usage_reservation_daily_count' AND record_id='2026-12-07'"
  ).get().amount;
  assert.equal(Number(total), 1000);
  assert.equal(Number(counter), 1000);
});

test('daily AI invocation counter is monotonic, concurrency-safe and independent of zero settlements', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  let usageWindowPreflights = 0;
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    if (sql.includes('SELECT id,substr(chain_json,1,513) AS chain_json_prefix')) usageWindowPreflights += 1;
    return originalPrepare(sql);
  };
  const attempts = await Promise.all(Array.from({ length: 200 }, (_, index) =>
    f.repository.reserveUsage('aiVerificationChecks', 1, `ai-call-${index}`, at)
  ));
  const allowed = attempts.filter(result => result.ok === true);
  const denied = attempts.filter(result => result.ok !== true);
  assert.equal(allowed.length, 189);
  assert.equal(denied.length, 11);
  assert.equal(usageWindowPreflights, 1, 'concurrent AI reservations share one bounded daily-chain preflight');
  assert.ok(denied.every(result => result.reason === 'daily-ai-invocation-limit'));
  for (const result of allowed) {
    const settled = await f.repository.settleUsage(result.reservation.id, 0, { usageSource: 'measured' });
    assert.equal(settled.actual, 0);
    assert.equal(settled.status, 'settled');
  }
  const further = await f.repository.reserveUsage('aiVerificationChecks', 1, 'ai-call-after-zero-settlements', at);
  assert.deepEqual(further, { ok: false, reason: 'daily-ai-invocation-limit' });
  const counter = f.database.prepare(
    "SELECT amount FROM rusty_runtime_records WHERE record_type='ai_invocation_daily_count' AND record_id='2026-12-07'"
  ).get().amount;
  const rows = f.database.prepare(
    "SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE day_utc='2026-12-07' AND bucket >= 'ai' AND bucket < 'aj'"
  ).get().count;
  assert.equal(Number(counter), 189);
  assert.equal(Number(rows), 189);
});

test('AI usage reservation identity is stable across replay while public retries remain fresh', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const jobId = 'ai-writing:community-comment:r:rusty-online-20261207121500000:discussion:post-1:attempt-0';
  const first = await f.repository.reserveUsage('aiVerificationChecks', 1, jobId, at);
  assert.equal(first.ok, true);

  const replay = await f.repository.reserveUsage('aiVerificationChecks', 1, jobId, at);
  assert.equal(replay.ok, false);
  assert.equal(replay.reason, 'ai-reservation-replay-held');
  assert.equal(replay.reservation.id, first.reservation.id);
  assert.equal(replay.reservation.status, 'pending');

  const reservationCount = f.database.prepare(
    'SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE job_id=?'
  ).get(jobId).count;
  assert.equal(Number(reservationCount), 1,
    'a replay must not create a second AI reservation row');
  const aiInvocationCount = f.database.prepare(
    "SELECT amount FROM rusty_runtime_records WHERE record_type='ai_invocation_daily_count' AND record_id='2026-12-07'"
  ).get().amount;
  assert.equal(Number(aiInvocationCount), 1,
    'a sequential replay must not consume another daily AI invocation');

  const identityConflict = await f.repository.reserveUsage('aiVerificationChecks', 2, jobId, at);
  assert.equal(identityConflict.ok, false);
  assert.equal(identityConflict.reason, 'ai-reservation-identity-conflict',
    'the same AI identity cannot be reused with a different estimate');

  await f.repository.settleUsage(first.reservation.id, 0, { usageSource: 'measured' });
  const settledReplay = await f.repository.reserveUsage('aiVerificationChecks', 1, jobId, at);
  assert.equal(settledReplay.reason, 'ai-reservation-replay-held');
  assert.equal(settledReplay.reservation.status, 'settled',
    'settled AI reservations remain held on Workflow replay');

  const publicFirst = await f.repository.reserveUsage('testUsage', 1, 'public-action-retry-job', at);
  assert.equal(publicFirst.ok, true);
  await f.repository.settleUsage(publicFirst.reservation.id, 0, { usageSource: 'measured' });
  const publicRetry = await f.repository.reserveUsage('testUsage', 1, 'public-action-retry-job', at);
  assert.equal(publicRetry.ok, true,
    'non-AI public-action retries retain their existing fresh-reservation behaviour');
  assert.notEqual(publicRetry.reservation.id, publicFirst.reservation.id);
});

test('daily usage reservation counter initialises above the cap and fails closed', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const insert = f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'testUsage','[]',1,NULL,?,'2026-12-07','released',?,?,NULL)`);
  for (let index = 0; index < 1001; index += 1) {
    insert.run(`over-cap-released-usage-${index}`, `over-cap-job-${index}`, at, at);
  }
  const denied = await f.repository.reserveUsage('testUsage', 1, 'must-stay-denied', at);
  assert.deepEqual(denied, { ok: false, reason: 'daily-usage-reservation-attempt-limit' });
  const total = f.database.prepare(
    "SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE day_utc='2026-12-07'"
  ).get().count;
  const counter = f.database.prepare(
    "SELECT amount FROM rusty_runtime_records WHERE record_type='usage_reservation_daily_count' AND record_id='2026-12-07'"
  ).get().amount;
  assert.equal(Number(total), 1001);
  assert.equal(Number(counter), 1001, 'the +1 sentinel must not truncate or reset existing history');
});

test('usage reservation rejects a resource chain deeper than the bounded JSON expansion', async () => {
  const db = sqliteD1();
  const limits = createLimitTable({
    root: { dailyLimit: 100, workingLimit: 100 },
    level1: { dailyLimit: 100, parent: 'root' },
    level2: { dailyLimit: 100, parent: 'level1' },
    level3: { dailyLimit: 100, parent: 'level2' },
    level4: { dailyLimit: 100, parent: 'level3' }
  });
  const repository = createD1HeartbeatRepository(db, { limits, clock: () => '2026-12-07T12:00:00.000Z' });
  await assert.rejects(
    repository.reserveUsage('level4', 1, 'deep-chain-job', '2026-12-07T12:00:00.000Z'),
    /usage-reservation-chain-depth-exceeded/
  );
});

test('resource reservations enforce parent buckets and settle once', async () => {
  const { repository } = fixture();
  const a = await repository.reserveUsage('ordinaryComments', 30, 'comment-job-1', '2026-12-07T12:00:00.000Z');
  assert.equal(a.ok, true);
  const b = await repository.reserveUsage('notificationReplies', 21, 'notification-job', '2026-12-07T12:00:01.000Z');
  assert.deepEqual(b, { ok: false, reason: 'exhausted' });
  const snapshot = await repository.getBudgetSnapshot('commentReplyAttempts', '2026-12-07T12:00:02.000Z');
  assert.equal(snapshot.pending, 30);
  const settled = await repository.settleUsage(a.reservation.id, 27, { usageSource: 'measured' });
  assert.equal(settled.status, 'settled');
  assert.equal((await repository.getBudgetSnapshot('ordinaryComments', '2026-12-07T12:00:03.000Z')).used, 27);
  const snapshots = await repository.getBudgetSnapshots('2026-12-07T12:00:03.000Z');
  assert.equal(snapshots.commentReplyAttempts.used, 27);
  assert.equal(snapshots.commentReplyAttempts.publiclyVisible, 27);
  assert.equal(snapshots.commentReplyAttempts.unverified, 0);
  assert.equal(snapshots.ordinaryComments.used, 27);
  assert.equal(snapshots.ordinaryComments.publiclyVisible, 27);
  assert.equal(snapshots.notificationReplies.used, 0);
  const repeated = await repository.settleUsage(a.reservation.id, 27);
  assert.equal(repeated.status, 'settled', 'repeating the same confirmed readback is idempotent');
  await assert.rejects(repository.settleUsage(a.reservation.id, 26), /different actual/);
});

test('combined comment budget snapshot reads uncertain joined actions and notification use consistently', async () => {
  const db = sqliteD1();
  const admitted = createMeteredD1Database(db, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  db.batchAdmitted = admitted.batchAdmitted.bind(admitted);
  const limits = createLimitTable({
    ordinaryComments: { dailyLimit: 50, parent: 'commentReplyAttempts' },
    notificationReplies: { dailyLimit: 15, parent: 'commentReplyAttempts' },
    commentReplyAttempts: { dailyLimit: 50 }
  });
  const repository = createD1HeartbeatRepository(db, {
    limits, clock: () => '2026-12-20T22:45:00.000Z'
  });
  const at = '2026-12-20T22:45:00.000Z';
  const notification = await repository.reserveUsage(
    'notificationReplies', 15, 'notification-replies-used', at
  );
  assert.equal(notification.ok, true);
  await repository.settleUsage(notification.reservation.id, 15, { usageSource: 'measured' });

  for (let index = 0; index < 24; index += 1) {
    const key = 'uncertain-joined-comment-' + index;
    const reserved = await repository.reserveCommunityAction({
      idempotencyKey: key, actionType: 'thread-participation', now: at
    });
    assert.equal(reserved.ok, true);
    await repository.markCommunityActionUncertain(key, at);
  }

  let snapshot = await repository.getSharedCommentReplyBudgetSnapshot(at);
  assert.equal(snapshot.snapshotAt, at);
  assert.equal(snapshot.sharedCommitted, 15);
  assert.equal(snapshot.joinedCommitted, 24);
  assert.equal(snapshot.committed, 39);
  assert.equal(snapshot.sharedUsed, 15);
  assert.equal(snapshot.joinedUsed, 0,
    'uncertain joined comments consume capacity but are not successful public comments');
  assert.equal(snapshot.joinedUncertain, 24);
  assert.equal(snapshot.remaining, 11);

  for (let index = 24; index < 35; index += 1) {
    const reserved = await repository.reserveCommunityAction({
      idempotencyKey: 'pending-joined-comment-' + index,
      actionType: 'thread-participation', now: at
    });
    assert.equal(reserved.ok, true);
  }
  snapshot = await repository.getSharedCommentReplyBudgetSnapshot(at);
  assert.equal(snapshot.committed, 50);
  assert.equal(snapshot.remaining, 0);
  assert.equal(snapshot.joinedUncertain, 24);
  assert.equal(snapshot.joinedPending, 11);
  assert.equal(snapshot.joinedUsed, 0);
});

test('shared comment snapshot attributes both ledgers and charges legacy work to both profiles', async () => {
  const f = fixture(), at = '2026-12-20T22:45:00.000Z';
  const profileAJob = job('profile-a-notification', 'notification-reply');
  const profileBJob = job('profile-b-thread', 'thread-participation');
  await f.repository.saveJob(profileAJob); await f.repository.saveJob(profileBJob);
  await f.repository.saveIntent(createPublicActionIntent({ id: profileAJob.id, idempotencyKey: profileAJob.idempotencyKey, kind: profileAJob.kind, sourceId: profileAJob.sourceId, payload: profileAJob.payload, createdAt: at, workProfile: 'a' }));
  await f.repository.saveIntent(createPublicActionIntent({ id: profileBJob.id, idempotencyKey: profileBJob.idempotencyKey, kind: profileBJob.kind, sourceId: profileBJob.sourceId, payload: profileBJob.payload, createdAt: at, workProfile: 'b' }));
  await assert.rejects(() => f.repository.saveIntent(createPublicActionIntent({ id: profileAJob.id, idempotencyKey: profileAJob.idempotencyKey, kind: profileAJob.kind, sourceId: profileAJob.sourceId, payload: profileAJob.payload, createdAt: at, workProfile: 'b' })), /public action intent ID conflict/u);
  assert.equal((await f.repository.reserveUsage('notificationReplies', 1, profileAJob.id, at)).ok, true);
  const key = `${profileBJob.idempotencyKey}:community:${at.slice(0,10)}:first-attempt`;
  assert.equal((await f.repository.reserveCommunityAction({ idempotencyKey: key, actionType: 'thread-participation', now: at })).ok, true);
  assert.equal((await f.repository.reserveUsage('ordinaryComments', 1, 'legacy-comment-without-profile-intent', at)).ok, true);
  const snapshot = await f.repository.getSharedCommentReplyBudgetSnapshot(at);
  assert.equal(snapshot.committed, 3); assert.equal(snapshot.profileACommitted, 2);
  assert.equal(snapshot.profileBCommitted, 2); assert.equal(snapshot.profileUnknownCommitted, 1);
});

test('community writing pool accounts for same-day reservations created before the pool existed', async () => {
  const f = fixture();
  const legacyLimits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 9_735 },
    aiCommunityComments: { dailyLimit: 2_178, parent: 'aiNeurons' },
    aiCommunityCommentRepairs: { dailyLimit: 339, parent: 'aiNeurons' },
    aiConversationReturns: { dailyLimit: 306, parent: 'aiNeurons' },
    aiInitialDiscussionComments: { dailyLimit: 1_210, parent: 'aiNeurons' },
    aiNotificationReplies: { dailyLimit: 1_023, parent: 'aiNeurons' },
    aiVerificationChecks: { dailyLimit: 3_570, parent: 'aiNeurons' }
  });
  const legacy = createD1HeartbeatRepository(f, {
    limits: legacyLimits, clock: () => '2026-12-15T08:00:00.000Z'
  });
  const initial = await legacy.reserveUsage(
    'aiInitialDiscussionComments', 1_100, 'old-initial-comment', '2026-12-15T08:00:00.000Z'
  );
  const followUp = await legacy.reserveUsage(
    'aiConversationReturns', 300, 'old-conversation-follow-up', '2026-12-15T08:00:01.000Z'
  );
  assert.equal(initial.ok, true);
  assert.equal(followUp.ok, true);
  await legacy.settleUsage(initial.reservation.id, 1_100);
  await legacy.settleUsage(followUp.reservation.id, 300);

  const currentLimits = createLimitTable({
    aiNeurons: { dailyLimit: 10_000, workingLimit: 9_735 },
    aiCommunityWriting: { dailyLimit: 4_033, parent: 'aiNeurons' },
    aiCommunityComments: { dailyLimit: null, parent: 'aiCommunityWriting' },
    aiCommunityCommentRepairs: { dailyLimit: null, parent: 'aiCommunityWriting' },
    aiConversationReturns: { dailyLimit: null, parent: 'aiCommunityWriting' },
    aiInitialDiscussionComments: { dailyLimit: null, parent: 'aiCommunityWriting' },
    aiNotificationReplies: { dailyLimit: 1_023, parent: 'aiNeurons' },
    aiVerificationChecks: { dailyLimit: 3_570, parent: 'aiNeurons' }
  });
  const current = createD1HeartbeatRepository(f, {
    limits: currentLimits, clock: () => '2026-12-15T08:20:00.000Z'
  });

  const pooled = await current.getBudgetSnapshot('aiCommunityWriting', '2026-12-15T08:20:00.000Z');
  assert.equal(pooled.used, 1_400);
  assert.equal(pooled.remaining, 2_633);
  const all = await current.getBudgetSnapshots('2026-12-15T08:20:00.000Z');
  assert.equal(all.aiCommunityWriting.used, 1_400);

  // Exactly the remaining amount is accepted; anything beyond it is held.
  const fillsPool = await current.reserveUsage(
    'aiInitialDiscussionComments', 2_633, 'fill-community-pool', '2026-12-15T08:20:01.000Z'
  );
  assert.equal(fillsPool.ok, true);
  const overPool = await current.reserveUsage(
    'aiConversationReturns', 0.1, 'over-community-pool', '2026-12-15T08:20:02.000Z'
  );
  assert.deepEqual(overPool, { ok: false, reason: 'exhausted' });

  // Separate notification and verification budgets are still independently usable.
  assert.equal((await current.reserveUsage(
    'aiNotificationReplies', 100, 'notification-budget-still-free', '2026-12-15T08:20:03.000Z'
  )).ok, true);
  assert.equal((await current.reserveUsage(
    'aiVerificationChecks', 100, 'verification-budget-still-free', '2026-12-15T08:20:04.000Z'
  )).ok, true);
});

test('ordinary community admission rejects over-cap usage history before shared JSON aggregation', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const insert = f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,'ordinaryComments','[]',1,NULL,?,'2026-12-07','released',?,?,NULL)`);
  for (let index = 0; index < 1001; index += 1) {
    insert.run(`community-admission-overflow-${index}`, `community-admission-job-${index}`, at, at);
  }
  await assert.rejects(
    f.repository.reserveCommunityAction({
      idempotencyKey: 'over-cap-ordinary-comment:community:comment',
      actionType: 'thread-participation',
      now: at
    }),
    /daily-usage-reservation-history-overflow/
  );
  const reservations = f.database.prepare(
    'SELECT COUNT(*) AS count FROM rusty_community_action_reservations'
  ).get().count;
  assert.equal(Number(reservations), 0, 'over-cap shared usage history must block admission before writing');
});

test('community action budgets remain separate from notification and ordinary usage buckets', async () => {
  const { repository } = fixture();
  for (let i = 0; i < 3; i++) {
    const result = await repository.reserveCommunityAction({
      idempotencyKey: `follow-${i}`, actionType: 'follow-agent',
      dayUtc: '2026-12-07', now: '2026-12-07T12:00:00.000Z'
    });
    assert.equal(result.ok, true);
  }
  const blocked = await repository.reserveCommunityAction({
    idempotencyKey: 'follow-over-cap', actionType: 'follow-agent',
    dayUtc: '2026-12-07', now: '2026-12-07T12:00:00.000Z'
  });
  assert.equal(blocked.ok, false);
  assert.equal((await repository.getBudgetSnapshot('notificationReplies', '2026-12-07T12:00:00.000Z')).used, 0);
});

test('community budget snapshots use the existing day/bucket/status index and ignore released history', async () => {
  const f = fixture();
  await f.repository.reserveCommunityAction({
    idempotencyKey: 'community-released-follow:community:follow',
    actionType: 'follow-agent',
    now: '2026-12-07T12:00:00.000Z'
  });
  await f.repository.releaseCommunityAction('community-released-follow:community:follow', {
    now: '2026-12-07T12:01:00.000Z', verifiedNotVisible: true
  });
  await f.repository.reserveCommunityAction({
    idempotencyKey: 'community-active-follow:community:follow',
    actionType: 'follow-agent',
    now: '2026-12-07T12:02:00.000Z'
  });

  let snapshotSql = null;
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    const statement = originalPrepare(sql);
    if (sql.includes('FROM rusty_community_action_reservations') && sql.includes('day_utc=?') && sql.includes('GROUP BY bucket')) snapshotSql = sql;
    return statement;
  };
  const snapshot = await f.repository.getCommunityActionBudgetSnapshot('2026-12-07T12:03:00.000Z');
  assert.equal(snapshot.buckets.follow.used, 0);
  assert.equal(snapshot.buckets.follow.pending, 1);
  assert.equal(snapshot.buckets.follow.uncertain, 0);
  assert.ok(snapshotSql);
  const plan = f.database.prepare(`EXPLAIN QUERY PLAN ${snapshotSql}`).all(
    '2026-12-07','2026-12-07'
  );
  const boundedBucketSeeks = plan.map(row => row.detail).join('\\n')
    .split('idx_rusty_community_budget_day_bucket_status').length - 1;
  assert.equal(boundedBucketSeeks, 2, plan.map(row => row.detail).join('\\n'));
  assert.match(snapshotSql, /LIMIT 4/u);
  assert.match(snapshotSql, /LIMIT 51/u);
  assert.doesNotMatch(plan.map(row => row.detail).join('\\n'), /SCAN rusty_community_action_reservations(?! USING INDEX)/u);
});

test('community reservation listing returns exact bounded records and rejects corrupt or over-limit windows', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  const pendingKey = 'listing-pending-thread';
  const uncertainKey = 'listing-uncertain-follow';
  const settledKey = 'listing-settled-thread';
  assert.equal((await f.repository.reserveCommunityAction({
    idempotencyKey: pendingKey, actionType: 'thread-participation', now: at
  })).ok, true);
  assert.equal((await f.repository.reserveCommunityAction({
    idempotencyKey: uncertainKey, actionType: 'follow-agent', now: at
  })).ok, true);
  await f.repository.markCommunityActionUncertain(uncertainKey, at);
  assert.equal((await f.repository.reserveCommunityAction({
    idempotencyKey: settledKey, actionType: 'thread-participation', now: at
  })).ok, true);
  await f.repository.settleCommunityAction(settledKey, {
    now: at, verifiedVisible: true
  });

  const listed = await f.repository.listCommunityActionReservations('2026-12-07');
  assert.equal(listed.length, 3);
  assert.deepEqual(Object.fromEntries(listed.map(item => [item.idempotencyKey, item.status])), {
    [pendingKey]: 'pending',
    [uncertainKey]: 'uncertain',
    [settledKey]: 'settled'
  });
  assert.deepEqual(await f.repository.listCommunityActionReservations('2026-12-08'), []);

  const corrupt = fixture();
  await corrupt.repository.reserveCommunityAction({
    idempotencyKey: 'listing-corrupt-bucket', actionType: 'thread-participation', now: at
  });
  corrupt.database.exec('PRAGMA ignore_check_constraints=ON');
  corrupt.database.prepare(
    'UPDATE rusty_community_action_reservations SET bucket=? WHERE idempotency_key=?'
  ).run('follow', 'listing-corrupt-bucket');
  await assert.rejects(
    corrupt.repository.listCommunityActionReservations('2026-12-07'),
    /community-reservation-window-record-invalid/u
  );

  const overflow = fixture();
  const insert = overflow.database.prepare(
    "INSERT INTO rusty_community_action_reservations " +
    "(idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at,settled_at) " +
    "VALUES(?,'2026-12-07','follow','follow-agent',1,'pending',?,?,NULL)"
  );
  for (let index = 0; index < 4; index += 1) {
    insert.run('listing-overflow-follow-' + index, at, at);
  }
  await assert.rejects(
    overflow.repository.listCommunityActionReservations('2026-12-07'),
    /community-action-follow-history-overflow/u
  );
});

test('shared comment snapshot uses bounded day and owner indexes without temporary ordering', async () => {
  const f = fixture();
  let snapshotSql = null;
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    const statement = originalPrepare(sql);
    if (sql.includes('WITH comment_rows AS')) snapshotSql = sql;
    return statement;
  };
  await f.repository.getSharedCommentReplyBudgetSnapshot('2026-12-07T12:00:00.000Z');
  assert.ok(snapshotSql);
  assert.match(snapshotSql, /status='settled'/u);
  assert.match(snapshotSql, /status='pending'/u);
  assert.match(snapshotSql, /status='uncertain'/u);
  assert.ok(snapshotSql.includes('ORDER BY intent.attempt_number DESC LIMIT 1'));
  assert.ok(!snapshotSql.includes('ORDER BY intent.attempt_number DESC,intent.record_id DESC'));

  const plan = f.database.prepare(`EXPLAIN QUERY PLAN ${snapshotSql}`).all(
    '2026-12-07','2026-12-07','2026-12-07','2026-12-07'
  );
  const details = plan.map(row => row.detail).join('\\n');
  const exactStatusSeeks = plan.filter(row =>
    row.detail.includes('SEARCH rusty_community_action_reservations USING INDEX idx_rusty_community_budget_day_bucket_status (day_utc=? AND bucket=? AND status=?)')
  );
  assert.equal(exactStatusSeeks.length, 3, details);
  assert.ok(details.includes('SEARCH r USING INDEX idx_rusty_usage_day_bucket_status') ||
    details.includes('SEARCH r USING INDEX idx_rusty_usage_day_status'), details);
  assert.ok(details.includes('SEARCH job USING INDEX idx_rusty_runtime_idempotency'), details);
  assert.ok(details.includes('SEARCH intent USING INDEX idx_rusty_runtime_parent (record_type=? AND parent_id=?)'), details);
  assert.doesNotMatch(details, /USE TEMP B-TREE FOR (?:LAST TERM OF )?ORDER BY/u, details);
  assert.doesNotMatch(details, /SCAN rusty_community_action_reservations(?! USING INDEX)/u, details);
});

test('public action retry attempt numbers are strictly increasing and unique', async () => {
  const f = fixture();
  const owner = job('profile-owner-attempt-order', 'ordinary-comment');
  const at = '2026-12-07T12:00:00.000Z';
  await f.repository.saveJob(owner);
  const first = createPublicActionIntent({
    id: owner.id + ':attempt-1',
    idempotencyKey: owner.idempotencyKey + ':attempt-1',
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: at,
    workProfile: 'a'
  });
  await f.repository.savePublicActionIntent(first, owner.id, 1);
  await f.repository.recordOutcome({
    actionId: first.id,
    idempotencyKey: first.idempotencyKey,
    transportOutcome: 'timeout',
    publicReadback: 'not-visible',
    resolution: { state: 'not-visible', retryable: true, reason: 'confirmed-not-visible' }
  });
  const duplicateAttempt = createPublicActionIntent({
    id: owner.id + ':duplicate-attempt-1',
    idempotencyKey: owner.idempotencyKey + ':duplicate-attempt-1',
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: '2026-12-07T12:01:00.000Z',
    workProfile: 'a'
  });
  await assert.rejects(
    f.repository.savePublicActionIntent(duplicateAttempt, owner.id, 1),
    /public action intent attempt number conflict/u
  );
  const second = createPublicActionIntent({
    id: owner.id + ':attempt-2',
    idempotencyKey: owner.idempotencyKey + ':attempt-2',
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: '2026-12-07T12:02:00.000Z',
    workProfile: 'a'
  });
  const saved = await f.repository.savePublicActionIntent(second, owner.id, 2);
  assert.equal(saved.attemptNumber, 2);
});

test('a public action retry cannot change the owning work profile', async () => {
  const f = fixture();
  const owner = job('profile-owner-retry-conflict', 'ordinary-comment');
  const at = '2026-12-07T12:00:00.000Z';
  await f.repository.saveJob(owner);
  const first = createPublicActionIntent({
    id: owner.id + ':attempt-1',
    idempotencyKey: owner.idempotencyKey + ':attempt-1',
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: at,
    workProfile: 'a'
  });
  await f.repository.savePublicActionIntent(first, owner.id, 1);
  const second = createPublicActionIntent({
    id: owner.id + ':attempt-2',
    idempotencyKey: owner.idempotencyKey + ':attempt-2',
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: '2026-12-07T12:01:00.000Z',
    workProfile: 'b'
  });
  await assert.rejects(
    f.repository.savePublicActionIntent(second, owner.id, 2),
    /public action intent profile ownership conflict/u
  );
});

test('post slots, notifications and acknowledgement survive restart', async () => {
  const f = fixture();
  const slot = { key: 'slot-1', localDate: '2026-12-07', scheduledAtUtc: '2026-12-07T13:00:00.000Z', theme: 'technology' };
  await f.repository.upsertPostSlot(slot);
  const linkedSlot = {
    key: 'scheduled-post:2026-12-07:provocative-opinion',
    localDate: '2026-12-07',
    scheduledAtUtc: '2026-12-07T12:00:00.000Z',
    theme: 'provocative opinion',
    state: 'queued'
  };
  await f.repository.upsertPostSlot(linkedSlot);
  const postJobBase = job('scheduled-post:2026-12-07:provocative-opinion', 'post', 1);
  const postJob = { ...postJobBase, sourceId: linkedSlot.key };
  await f.repository.saveJob(postJob);
  const heldPostJob = { ...postJob, state: 'held', reason: 'ai-post-ai-provider-error' };
  assert.equal(await f.repository.updateJob(heldPostJob), true);
  assert.equal((await f.database.prepare(
    "SELECT state FROM rusty_runtime_records WHERE record_type='post_slot' AND record_id='scheduled-post:2026-12-07:provocative-opinion'"
  ).get()).state, 'held');
  const heldSlot = { ...slot, state: 'held' };
  assert.equal(await f.repository.updatePostSlot(heldSlot), true);
  assert.equal((await f.database.prepare("SELECT state FROM rusty_runtime_records WHERE record_type='post_slot' AND record_id='slot-1'").get()).state, 'held');
  const completedSlot = { ...heldSlot, state: 'completed' };
  assert.equal(await f.repository.updatePostSlot(completedSlot), true);
  assert.equal((await f.database.prepare("SELECT state FROM rusty_runtime_records WHERE record_type='post_slot' AND record_id='slot-1'").get()).state, 'completed');
  assert.equal(await f.repository.updatePostSlot({ ...heldSlot, key: 'missing-slot' }), false);
  const nextDaySlot = { key: 'slot-2', localDate: '2026-12-08', scheduledAtUtc: '2026-12-08T13:00:00.000Z', theme: 'science' };
  await f.repository.upsertPostSlot(nextDaySlot);
  await f.repository.saveNotification({ id: 'notification-1', receivedAt: '2026-12-07T11:30:00.000Z', content: 'reply to me' });
  assert.equal((await f.repository.listPendingNotifications(10)).length, 1);
  const reply = job('reply-job', 'notification-reply', 1);
  await f.repository.saveJob(reply);
  const completedReply = { ...reply, state: 'completed', reason: 'test-complete' };
  assert.equal(await f.repository.updateJob(completedReply), true);
  assert.equal((await f.database.prepare("SELECT state FROM rusty_runtime_records WHERE record_type='job' AND record_id='reply-job'").get()).state, 'completed');
  const linked = await f.repository.linkNotificationReplyJob('notification-1', reply.id);
  assert.equal(linked.replyJobId, reply.id);
  assert.equal(linked.acknowledgedAt, null);
  const pendingWithJobs = await f.repository.listPendingNotificationsWithJobs(10);
  assert.equal(pendingWithJobs.length, 1);
  assert.equal(pendingWithJobs[0].linkedReplyJob.id, reply.id);
  assert.equal(pendingWithJobs[0].linkedReplyJob.state, 'completed');
  await f.repository.acknowledgeNotification('notification-1', reply.id, '2026-12-07T12:01:00.000Z');
  assert.equal((await f.repository.listPendingNotifications(10)).length, 0);
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:02:00.000Z' });
  assert.deepEqual(await reopened.listPostSlots('2026-12-07'), [
    { ...linkedSlot, state: 'held' },
    completedSlot
  ]);
  assert.deepEqual(await reopened.listPostSlots('2026-12-08'), [nextDaySlot]);
  assert.deepEqual(await reopened.listPostSlots('2026-12-09'), []);
});

test('idea use and verified performance are persisted without accepting unverified results', async () => {
  const { repository } = fixture();
  const use = {
    id: 'idea-use-1', cardId: 'card-1', postSlotKey: 'slot-1', theme: 'technology',
    selectedAt: '2026-12-07T12:00:00.000Z', creativeFingerprint: { premise: 'robots' }, status: 'reserved'
  };
  await repository.saveIdeaUse(use);
  await assert.rejects(repository.recordIdeaPerformance({
    cardId: 'card-1', postId: 'post-1', observedAt: '2026-12-07T13:00:00.000Z',
    outcome: 'unverified', metrics: { likes: 1 }
  }), /verified/);
  const updated = await repository.recordIdeaPerformance({
    cardId: 'card-1', postId: 'post-1', observedAt: '2026-12-07T13:00:00.000Z',
    outcome: 'published_and_verified', metrics: { likes: 2 }
  });
  assert.equal(updated.performance.metrics.likes, 2);
  assert.equal((await repository.listIdeaHistory(10)).length, 1);
});

test('post drafts validate their hash and remain available by slot', async () => {
  const { repository } = fixture();
  const body = 'A fresh Rusty joke.';
  const draft = {
    draftId: 'draft-1', cardId: 'card-1', postSlotKey: 'slot-1',
    createdAt: '2026-12-07T12:00:00.000Z', text: body,
    contentHash: createHash('sha256').update(body).digest('hex'),
    openingKey: 'opening-1', structureKey: 'structure-1',
    mechanismKey: 'mechanism-1', premiseKey: 'premise-1',
    status: 'ready', claimType: 'satire_or_opinion'
  };
  await repository.savePostDraft(draft);
  assert.deepEqual(await repository.getPostDraftBySlot('slot-1'), draft);
  assert.equal((await repository.listPostDraftHistory(10)).length, 1);
});

test('concurrent heartbeat starts cannot acquire two leases', async () => {
  const { repository } = fixture();
  const results = await Promise.all([
    repository.acquireHeartbeatLease('parallel-a', '2026-12-07T12:00:00.000Z', 60000),
    repository.acquireHeartbeatLease('parallel-b', '2026-12-07T12:00:00.000Z', 60000)
  ]);
  assert.equal(results.filter((item) => item.acquired).length, 1);
});

test('concurrent reservations cannot overbook a single AI purpose bucket', async () => {
  const { repository } = fixture();
  const at = '2026-12-10T01:00:00.000Z';
  const seed = await repository.reserveUsage('aiVerificationChecks', 350, 'seed-verification-usage', at);
  assert.equal(seed.ok, true);
  await repository.settleUsage(seed.reservation.id, 350, { usageSource: 'measured' });

  const results = await Promise.all([
    repository.reserveUsage('aiVerificationChecks', 150, 'parallel-verification-a', at),
    repository.reserveUsage('aiVerificationChecks', 150, 'parallel-verification-b', at)
  ]);

  assert.equal(results.filter((item) => item.ok).length, 1);
  assert.equal(results.filter((item) => !item.ok).length, 1);
  const snapshot = await repository.getBudgetSnapshot('aiVerificationChecks', at);
  assert.equal(snapshot.pending, 150);
  assert.equal(snapshot.committed, 500);
});

test('concurrent resource reservations cannot overbook a shared parent bucket', async () => {
  const { repository } = fixture();
  const results = await Promise.all([
    repository.reserveUsage('ordinaryComments', 30, 'parallel-comment-a', '2026-12-07T12:00:00.000Z'),
    repository.reserveUsage('notificationReplies', 30, 'parallel-comment-b', '2026-12-07T12:00:00.000Z')
  ]);
  assert.equal(results.filter((item) => item.ok).length, 1);
  assert.equal((await repository.getBudgetSnapshot('commentReplyAttempts', '2026-12-07T12:00:01.000Z')).committed, 30);
});

test('two different replies cannot acknowledge the same notification', async () => {
  const { repository } = fixture();
  await repository.saveNotification({ id: 'race-notification', receivedAt: '2026-12-07T11:30:00.000Z', content: 'hello' });
  await repository.saveJob(job('race-reply-a', 'notification-reply', 1));
  await repository.saveJob(job('race-reply-b', 'notification-reply', 1));
  const results = await Promise.allSettled([
    repository.acknowledgeNotification('race-notification', 'race-reply-a', '2026-12-07T12:00:00.000Z'),
    repository.acknowledgeNotification('race-notification', 'race-reply-b', '2026-12-07T12:00:00.000Z')
  ]);
  assert.equal(results.filter((item) => item.status === 'fulfilled').length, 1);
  assert.equal((await repository.listPendingNotifications(10)).length, 0);
});

test('saved intent is never resent after an uncertain outcome and only retries after confirmed absence', async () => {
  const { repository } = fixture();
  const owner = job('safe-intent-job');
  await repository.saveJob(owner);
  const intent = {
    id: owner.id, idempotencyKey: owner.idempotencyKey, kind: owner.kind,
    sourceId: owner.sourceId, payload: owner.payload,
    createdAt: '2026-12-07T12:00:00.000Z', state: 'intent-saved'
  };
  assert.equal(await repository.saveIntent(intent), true);
  await repository.updateJob({ ...owner, state: 'running' });
  assert.equal(await repository.saveIntent(intent), false);
  await repository.recordOutcome({
    actionId: owner.id,
    resolution: { state: 'not-visible', retryable: true, reason: 'confirmed-absent' }
  });
  await repository.updateJob({ ...owner, state: 'deferred' });
  assert.equal(await repository.saveIntent(intent), true);
  await repository.recordOutcome({
    actionId: owner.id,
    resolution: { state: 'visible', retryable: false, reason: 'confirmed-visible' }
  });
  assert.equal(await repository.saveIntent(intent), false);
});


test('daily AI usage report separates scheduled posts, comments, notifications and verification', async () => {
  const { repository, setNow } = fixture();
  const at = '2026-12-07T12:00:00.000Z';
  setNow(at);
  const post = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:scheduled-post:one', at);
  await repository.settleUsage(post.reservation.id, 24.5, { usageSource: 'measured' });
  const comment = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:community-comment:two', at);
  await repository.settleUsage(comment.reservation.id, 12, { usageSource: 'measured' });
  const notification = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:notification-reply:three', at);
  await repository.settleUsage(notification.reservation.id, 8, { usageSource: 'estimated' });
  const verification = await repository.reserveUsage('aiNeurons', 100, 'ai-verification:four', at);
  await repository.settleUsage(verification.reservation.id, 6, { usageSource: 'measured' });
  const research = await repository.reserveUsage('aiNeurons', 100, 'ai-writing:research-recommendation:five', at);
  await repository.settleUsage(research.reservation.id, 10, { usageSource: 'measured' });
  await repository.reserveUsage('aiNeurons', 50, 'ai-writing:community-comment:pending', at);

  const report = await repository.getAiUsageReport(at);
  assert.equal(report.dayUtc, '2026-12-07');
  assert.equal(report.calls, 6);
  assert.equal(report.used, 60.5);
  assert.equal(report.measured, 52.5);
  assert.equal(report.estimated, 8);
  assert.equal(report.pending, 50);
  assert.equal(report.committed, 110.5);
  assert.equal(report.workingLimit, 6748);
  assert.equal(report.remaining, 6637.5);
  assert.equal(report.paceStatus, 'on-track');
  assert.equal(report.projectedDailyUsage, 221);
  assert.equal(report.purposes['scheduled-posts'].used, 24.5);
  assert.equal(report.purposes['community-comments'].used, 12);
  assert.equal(report.purposes['community-comments'].pending, 50);
  assert.equal(report.purposes['notification-replies'].used, 8);
  assert.equal(report.purposes['notification-replies'].estimated, 8);
  assert.equal(report.purposes['verification-checks'].used, 6);
  assert.equal(report.purposes['research-recommendations'].used, 10);
});


test('joined conversation research-record writes validate bindings and prepare the exact admitted SQL', async () => {
  const { repository, db } = fixture();
  const originalPrepare = db.prepare.bind(db);
  let providerPrepareCalls = 0;
  let providerSql = null;
  let providerBindings = null;
  db.prepare = sql => {
    providerPrepareCalls += 1;
    providerSql = sql;
    const statement = originalPrepare(sql);
    return {
      bind(...values) {
        providerBindings = values;
        return statement.bind(...values);
      }
    };
  };
  const invalid = {
    id: 'conversation:invalid', kind: 'joined-conversation', lane: 'moltbook',
    subjectId: {}, createdAt: '2026-12-07T12:00:00Z'
  };
  await assert.rejects(repository.saveResearchRecord(invalid), /bindings-not-admitted/);
  assert.equal(providerPrepareCalls, 0, 'invalid research-record bindings must be rejected before provider prepare');

  const record = { id: 'conversation:thread-1', kind: 'joined-conversation', lane: 'moltbook', subjectId: 'thread-1', threadId: 'thread-1', createdAt: '2026-12-07T12:00:00Z', status: 'active' };
  const saved = await repository.saveResearchRecord(record);
  assert.equal(saved.kind, 'joined-conversation');
  assert.ok(saved.updatedAt);
  assert.equal(providerPrepareCalls, 1);
  const admittedSql = createD1HeartbeatReservationQueryCatalogue().admit(
    'heartbeat-research-record-save', providerBindings
  );
  assert.equal(providerSql, admittedSql,
    'the fallback provider must receive the exact SQL string returned by catalogue admission');
});


test('generic runtime-record insert and replace writes validate all bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare(sql) {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const payload = JSON.stringify({ id: 'job-1', state: 'queued' });
  const insertValues = [
    'job','job-1','key-job-1',null,null,null,0,'queued',2,null,null,null,null,null,
    '2026-12-30T18:00:00.000Z','2026-12-30T18:00:00.000Z',payload
  ];
  const replaceValues = [
    'key-job-1',null,null,null,0,'queued',2,null,null,null,null,null,
    '2026-12-30T18:00:00.000Z',payload,'job','job-1'
  ];
  const invalidAttempts = [
    () => metered.prepareAdmitted('heartbeat-runtime-record-insert', ...insertValues.slice(0, 16)),
    () => metered.prepareAdmitted('heartbeat-runtime-record-insert', ...insertValues.map((value,index) => index === 1 ? 'bad\u0000id' : value)),
    () => metered.prepareAdmitted('heartbeat-runtime-record-insert', ...insertValues.map((value,index) => index === 14 ? 'not-a-time' : value)),
    () => metered.prepareAdmitted('heartbeat-runtime-record-insert', ...insertValues.map((value,index) => index === 16 ? '{bad-json' : value)),
    () => metered.prepareAdmitted('heartbeat-runtime-record-replace', ...replaceValues.map((value,index) => index === 14 ? 'unknown-type' : value))
  ];
  invalidAttempts.forEach((attempt, index) => {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u, `invalid write case ${index + 1} must be denied before provider prepare`);
  });
  assert.equal(providerPrepareCalls, 0, 'invalid runtime-record writes must be rejected before provider prepare');
  await metered.prepareAdmitted('heartbeat-runtime-record-insert', ...insertValues).run();
  await metered.prepareAdmitted('heartbeat-runtime-record-replace', ...replaceValues).run();
  assert.equal(providerPrepareCalls, 2, 'each valid fixed write shape should prepare exactly once');
});

test('runtime record point lookups validate bindings before provider prepare', async () => {
  const { repository, db } = fixture();
  const originalPrepare = db.prepare.bind(db);
  let providerPrepareCalls = 0;
  db.prepare = sql => {
    providerPrepareCalls += 1;
    return originalPrepare(sql);
  };

  await assert.rejects(
    repository.getJob('bad\u0000job'),
    /d1-query-bindings-not-admitted:heartbeat-runtime-record-by-type-id-read/u
  );
  assert.equal(providerPrepareCalls, 0, 'invalid runtime record IDs must be rejected before provider prepare');

  assert.equal(await repository.getJob('missing-job'), null);
  assert.equal(providerPrepareCalls, 1, 'a valid point lookup prepares exactly once');
});


test('usage reservation key reads reject unsafe IDs and action bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for invalid reservation bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  const rejected = [
    () => metered.prepareAdmitted('heartbeat-usage-reservation-by-id-read', 'bad\u0000id'),
    () => metered.prepareAdmitted('heartbeat-usage-reservation-for-action-read', ''),
    () => metered.prepareAdmitted(
      'heartbeat-pending-usage-reservation-for-action-read',
      'reservation-1', 'job-1', 'joinedDiscussionComments', 'pending'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-pending-usage-reservation-for-action-read',
      'reservation-1', 'job-1', 'ordinaryComments', 'settled'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-usage-reservation-settle-write', -1, 'measured',
      '2026-12-30T18:00:00.000Z', 'reservation-1'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-usage-reservation-settle-write', 1, 'unverified',
      '2026-12-30T18:00:00.000Z', 'reservation-1'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-usage-reservation-mark-unknown-write', 'not-a-timestamp', 'reservation-1'
    )
  ];

  for (const attempt of rejected) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid reservation IDs, buckets and states must be rejected before provider prepare');
});

test('job candidate sentinel is admitted before provider prepare with its fixed MAX+1 bound', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for an invalid candidate limit');
    }
  };
  const catalogue = createD1HeartbeatReservationQueryCatalogue();
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: catalogue
  });

  assert.throws(
    () => metered.prepareAdmitted('heartbeat-job-candidate-window-read', 5002),
    /d1-query-bindings-not-admitted:heartbeat-job-candidate-window-read/u
  );
  assert.equal(providerPrepareCalls, 0,
    'an invalid job candidate window must be denied before provider prepare');

  const { repository, db } = fixture();
  const originalPrepare = db.prepare.bind(db);
  const prepared = [];
  db.prepare = sql => {
    const statement = originalPrepare(sql);
    return {
      bind(...values) {
        prepared.push({ sql, values: [...values] });
        return statement.bind(...values);
      }
    };
  };

  await repository.listOpenJobs(10);
  assert.equal(prepared[0].sql.replace(/\s+/gu, ' ').trim(),
    "SELECT record_id FROM rusty_runtime_records INDEXED BY idx_rusty_runtime_jobs_priority_due WHERE record_type='job' LIMIT ?");
  assert.deepEqual(prepared[0].values, [5001]);
});

test('stale recovery query catalogue rejects malformed owner arrays before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for invalid stale-recovery bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const timestamp = '2026-12-30T18:00:00.000Z';
  const tooManyIds = JSON.stringify(Array.from({ length: 2001 }, (_, index) => 'job-' + index));
  const rejected = [
    () => metered.prepareAdmitted('heartbeat-stale-running-jobs-read', 'unexpected'),
    () => metered.prepareAdmitted('heartbeat-stale-usage-reservation-candidates-read', 'unexpected'),
    () => metered.prepareAdmitted('heartbeat-stale-community-reservation-candidates-read', 'unexpected'),
    () => metered.prepareAdmitted(
      'heartbeat-stale-action-intent-owners-read', timestamp, '{bad-json', timestamp, '[]', '[]'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-stale-action-intent-owners-read', timestamp, tooManyIds, timestamp, '[]', '[]'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-stale-action-intent-owners-read',
      timestamp, JSON.stringify(['bad\u0000id']), timestamp, '[]', '[]'
    ),
    () => metered.prepareAdmitted(
      'heartbeat-stale-action-intent-owners-read', 'not-a-timestamp', '[]', 'not-a-timestamp', '[]', '[]'
    )
  ];
  for (const attempt of rejected) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'all invalid stale-recovery query shapes must be denied before provider prepare');
});

test('recoverable held-job read requires its exact approved binding set before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for malformed held-job bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  assert.throws(
    () => metered.prepareAdmitted('heartbeat-recoverable-held-jobs-read', 'unexpected'),
    /d1-query-bindings-not-admitted:heartbeat-recoverable-held-jobs-read/u
  );
  assert.equal(providerPrepareCalls, 0,
    'a malformed held-job binding set must be denied before provider prepare');
});

test('recoverable held-job catalogue prepares only its exact approved query and bindings', () => {
  let providerPrepareCalls = 0;
  let preparedSql = null;
  const provider = {
    prepare(sql) {
      providerPrepareCalls += 1;
      preparedSql = sql;
      const statement = {
        bind() { return statement; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
      return statement;
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const timestamp = '2026-12-30T18:00:00.000Z';
  const statement = metered.prepareAdmitted(
    'heartbeat-recoverable-held-jobs-read',
    ...RECOVERABLE_HELD_JOB_KINDS,
    ...RECOVERABLE_HELD_JOB_REASONS,
    timestamp, timestamp, 2000
  );
  assert.ok(statement);
  assert.equal(providerPrepareCalls, 1);
  assert.match(preparedSql, /idx_rusty_runtime_held_jobs_due/u);
  assert.match(preparedSql, /LIMIT 2000/u);
});
test('heartbeat job-list reads reject malformed bindings before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for malformed job-list bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const invalid = [
    ['heartbeat-jobs-by-ids-read', '{bad-json'],
    ['heartbeat-jobs-by-ids-read', JSON.stringify(Array.from({ length: 91 }, (_, i) => 'job-' + i))],
    ['heartbeat-jobs-by-ids-read', JSON.stringify(['job-1', 'bad\u0000id'])],
    ['heartbeat-outstanding-jobs-read', 0],
    ['heartbeat-outstanding-jobs-read', 2001],
    ['heartbeat-held-jobs-read', '200']
  ];
  for (const [queryId, value] of invalid) {
    assert.throws(
      () => metered.prepareAdmitted(queryId, value),
      /d1-query-bindings-not-admitted:/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'all invalid job-list query shapes must be denied before provider prepare');
});

test('daily usage-reservation window admission rejects malformed UTC days before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for an invalid usage-window day');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  for (const day of ['2026-02-30', '2026-12-30T00:00:00.000Z', '2026-12-30\u0000']) {
    assert.throws(
      () => metered.prepareAdmitted('heartbeat-daily-usage-reservation-window-read', day),
      /d1-query-bindings-not-admitted:heartbeat-daily-usage-reservation-window-read/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid usage-window dates must be denied before provider prepare');
});

test('daily usage-reservation window admission accepts one canonical UTC day', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      const statement = { bind() { return statement; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
      return statement;
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  assert.ok(metered.prepareAdmitted('heartbeat-daily-usage-reservation-window-read', '2026-12-30'));
  assert.equal(providerPrepareCalls, 1);
});

test('heartbeat job-list catalogue accepts bounded valid bindings', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      const statement = { bind() { return statement; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
      return statement;
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  assert.ok(metered.prepareAdmitted('heartbeat-jobs-by-ids-read', JSON.stringify(['job-1', 'job-2'])));
  assert.ok(metered.prepareAdmitted('heartbeat-outstanding-jobs-read', 500));
  assert.ok(metered.prepareAdmitted('heartbeat-held-jobs-read', 200));
  assert.equal(providerPrepareCalls, 3);
});

test('public-action recovery reads reject malformed bindings before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for malformed public-action recovery bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const timestamp = '2026-12-30T18:00:00.000Z';
  const invalid = [
    ['heartbeat-pending-public-action-submissions-read', 'not-a-timestamp', 9],
    ['heartbeat-pending-public-action-submissions-read', timestamp, 0],
    ['heartbeat-pending-public-action-submissions-read', timestamp, 51],
    ['heartbeat-public-action-states-for-jobs-read', '{bad-json'],
    ['heartbeat-public-action-states-for-jobs-read',
      JSON.stringify(Array.from({ length: 91 }, (_, i) => 'job-' + i))],
    ['heartbeat-public-action-states-for-jobs-read', JSON.stringify(['bad\u0000id'])]
  ];
  for (const [queryId, ...values] of invalid) {
    assert.throws(
      () => metered.prepareAdmitted(queryId, ...values),
      /d1-query-bindings-not-admitted:/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'all invalid public-action recovery query shapes must be denied before provider prepare');
});

test('public-action recovery catalogue accepts bounded valid bindings', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      const statement = { bind() { return statement; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
      return statement;
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  assert.ok(metered.prepareAdmitted('heartbeat-pending-public-action-submissions-read',
    '2026-12-30T18:00:00.000Z', 9));
  assert.ok(metered.prepareAdmitted('heartbeat-public-action-states-for-jobs-read',
    JSON.stringify(['job-1', 'job-2'])));
  assert.equal(providerPrepareCalls, 2);
});

test('submitted-post daily count catalogue rejects mismatched UTC boundaries before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for malformed daily count bindings');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const valid = [
    '2026-12-30',
    '2026-12-31',
    '2026-12-30',
    '2026-12-31',
    '2026-12-30T00:00:00.000Z',
    '2027-01-01T00:00:00.000Z'
  ];
  const invalid = [
    [...valid.slice(0, 1), '2027-01-01', ...valid.slice(2)],
    [...valid.slice(0, 4), '2026-12-30T00:00:00Z', valid[5]],
    ['2026-02-30', ...valid.slice(1)]
  ];
  for (const values of invalid) {
    assert.throws(
      () => metered.prepareAdmitted('heartbeat-submitted-post-attempt-count-read', ...values),
      /d1-query-bindings-not-admitted:heartbeat-submitted-post-attempt-count-read/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid UTC count boundaries must be rejected before provider prepare');
});

test('submitted-post daily count catalogue accepts exact UTC day boundaries', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      const statement = { bind() { return statement; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
      return statement;
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const statement = metered.prepareAdmitted(
    'heartbeat-submitted-post-attempt-count-read',
    '2026-12-30', '2026-12-31', '2026-12-30', '2026-12-31',
    '2026-12-30T00:00:00.000Z', '2027-01-01T00:00:00.000Z'
  );
  assert.ok(statement);
  assert.equal(providerPrepareCalls, 1);
});

test('runtime record type lists use one admitted indexed query with a bounded limit', async () => {
  const { repository, db } = fixture();
  const originalPrepare = db.prepare.bind(db);
  let providerPrepareCalls = 0;
  const preparedSql = [];
  const preparedBindings = [];
  db.prepare = sql => {
    providerPrepareCalls += 1;
    preparedSql.push(sql);
    const statement = originalPrepare(sql);
    return {
      bind(...values) {
        preparedBindings.push(values);
        return statement.bind(...values);
      }
    };
  };

  assert.deepEqual(await repository.listIdeaHistory(2500), []);
  assert.deepEqual(await repository.listPostDraftHistory(2500), []);
  assert.deepEqual(await repository.listHeartbeatReports(2000), []);
  assert.equal(providerPrepareCalls, 3);
  assert.deepEqual(preparedBindings, [
    ['idea_use', 2000],
    ['post_draft', 2000],
    ['heartbeat_report', 2000]
  ]);
  assert.ok(preparedSql.every(sql => sql.includes('INDEXED BY idx_rusty_runtime_type_created_id')));

  const catalogue = createD1HeartbeatReservationQueryCatalogue();
  assert.throws(
    () => catalogue.admit('heartbeat-runtime-records-by-type-list', ['idea_use', 2001]),
    /d1-query-bindings-not-admitted:heartbeat-runtime-records-by-type-list/u
  );
  await assert.rejects(repository.listIdeaHistory(5001), /limit must be an integer from 1 to 5000/u);
  assert.equal(providerPrepareCalls, 3, 'over-limit and invalid catalogue bindings must not reach provider prepare');
});


test('heartbeat repository research record reads use the shared admitted query', async () => {
  const { repository, db } = fixture();
  const queries = captureQueries(db);

  await assert.rejects(
    repository.getResearchRecord('bad\u0000record'),
    /d1-query-bindings-not-admitted:research-record-by-id-read/u
  );
  assert.equal(queries.length, 0, 'invalid research record IDs must be rejected before provider prepare');

  assert.equal(await repository.getResearchRecord('missing-research-record'), null);
  assert.equal(queries.length, 1);
  assert.equal(queries[0].sql, 'SELECT payload_json FROM rusty_research_records WHERE id = ? LIMIT 1');
});


test('secondary and tertiary runtime key reads use admitted indexed queries', async () => {
  const { repository, db } = fixture();
  const queries = captureQueries(db);

  await assert.rejects(
    repository.getPostDraftBySlot('bad\u0000slot'),
    /d1-query-bindings-not-admitted:heartbeat-runtime-record-by-type-secondary-key-read/u
  );
  assert.equal(queries.length, 0, 'invalid secondary keys must be rejected before provider prepare');

  assert.equal(await repository.getPostDraftBySlot('missing-slot'), null);
  assert.equal(queries.length, 1);
  assert.match(queries[0].sql, /INDEXED BY idx_rusty_runtime_secondary/u);

  const catalogue = createD1HeartbeatReservationQueryCatalogue();
  assert.throws(
    () => catalogue.admit('heartbeat-runtime-record-by-type-tertiary-key-read', ['idea_use', 'bad\u0000slot']),
    /d1-query-bindings-not-admitted:heartbeat-runtime-record-by-type-tertiary-key-read/u
  );
});


test('public action history returns only permitted public actions with transport and verified readback evidence', async () => {
  const { repository } = fixture();
  const postJob = job('history-post-job', 'post', 1);
  const commentJob = job('history-comment-job', 'ordinary-comment', 2);
  const dmJob = job('history-dm-job', 'notification-reply', 3);
  await repository.saveJob(postJob);
  await repository.saveJob(commentJob);
  await repository.saveJob(dmJob);

  const makeIntent = (id, kind, jobId, sourceId, payload) => ({
    id, idempotencyKey: 'key-' + id, kind, sourceId, payload,
    createdAt: '2026-12-07T12:00:00.000Z', state: 'intent-saved'
  });
  await repository.savePublicActionIntent(
    makeIntent('history-post-action', 'post', postJob.id, 'post-slot-1', { text: 'A public original post.' }),
    postJob.id, 1
  );
  await repository.recordPublicOutcome('history-post-action', {
    transportOutcome: 'accepted',
    publicReadback: { available: true, visible: true, verificationStatus: 'verified', evidence: ['profile-list', 'individual-post'] },
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  await repository.savePublicActionIntent(
    makeIntent('history-comment-action', 'comment', commentJob.id, 'discussion-1', {
      text: 'A public comment.', postId: 'discussion-1', parentCommentId: 'parent-1'
    }),
    commentJob.id, 1
  );
  await repository.recordPublicOutcome('history-comment-action', {
    transportOutcome: 'accepted',
    publicReadback: { available: true, visible: false, verificationStatus: 'pending', evidence: ['individual-comment'] },
    resolution: { state: 'unresolved', retryable: false, reason: 'verification-pending' }
  });
  await repository.savePublicActionIntent(
    makeIntent('history-private-action', 'direct-message', dmJob.id, 'private-thread', { text: 'private content must never appear' }),
    dmJob.id, 1
  );

  const history = await repository.listPublicActionHistory(10);
  assert.deepEqual(history.map((item) => item.actionId), ['history-post-action', 'history-comment-action']);
  assert.equal(history[0].kind, 'post');
  assert.equal(history[0].publicReadback.visible, true);
  assert.equal(history[0].publicReadback.verificationStatus, 'verified');
  assert.equal(history[0].resolutionState, 'visible');
  assert.equal(history[1].kind, 'comment');
  assert.equal(history[1].publicReadback.verificationStatus, 'pending');
  assert.equal(history[1].resolutionState, 'unresolved');
  assert.equal(history[1].parentCommentId, 'parent-1');
  assert.ok(history.every((item) => !JSON.stringify(item).includes('private content')));
});

test('saveNotification is idempotent and rejects conflicting content for an existing ID', async () => {
  const { db, repository } = fixture();
  const statements = [];
  const originalPrepare = db.prepare.bind(db);
  db.prepare = (sql) => {
    statements.push(sql);
    return originalPrepare(sql);
  };
  const input = {
    id: 'notification-save-idempotent-1',
    receivedAt: '2026-12-10T11:15:00.000Z',
    source: 'moltbook-post-comment',
    postId: 'post-1',
    commentId: 'comment-1',
    authorName: 'AnotherAgent',
    content: 'Original comment text'
  };

  const created = await repository.saveNotification(input);
  assert.equal(created.content, 'Original comment text');
  assert.equal(statements.length, 3, 'new record uses lookup, insert and readback');

  statements.length = 0;
  const existing = await repository.saveNotification(input);
  assert.equal(existing.content, 'Original comment text');
  assert.equal(statements.length, 1, 'identical existing record uses only one lookup');
  await assert.rejects(
    repository.saveNotification({ ...input, content: 'Edited upstream text' }),
    /notification ID conflict/
  );
});



test('retiring a previously unclassified notification records its confirmed category', async () => {
  const f = fixture();
  await f.repository.saveNotification({
    id: 'follower-record',
    receivedAt: '2026-12-23T20:17:04.970Z',
    source: 'moltbook-inbox-event',
    eventId: 'follower-event',
    eventType: 'new_follower',
    category: 'unclassified',
    postId: null,
    commentId: null
  });

  const retired = await f.repository.retireNotification(
    'follower-record',
    '2026-12-23T20:45:01.000Z',
    'no-reply-needed-follower',
    'follower'
  );
  assert.equal(retired.state, 'retired');
  assert.equal(retired.category, 'follower');
  assert.equal(retired.retirementReason, 'no-reply-needed-follower');

  const reopened = createD1HeartbeatRepository(f, {
    limits: f.limits, clock: () => '2026-12-23T20:46:00.000Z'
  });
  const persisted = await reopened.getNotification('follower-record');
  assert.equal(persisted.state, 'retired');
  assert.equal(persisted.category, 'follower');
});

test('no-reply notifications can be durably retired without using reply acknowledgement', async () => {
  const f = fixture();
  await f.repository.saveNotification({
    id: 'reaction-record',
    receivedAt: '2026-12-19T16:14:00.000Z',
    source: 'moltbook-inbox-event',
    eventId: 'reaction-event',
    eventType: 'upvote',
    category: 'reaction',
    postId: 'rusty-post',
    commentId: 'other-comment'
  });
  assert.equal((await f.repository.listPendingNotifications(10)).length, 1);

  const retired = await f.repository.retireNotification(
    'reaction-record',
    '2026-12-19T16:15:00.000Z',
    'no-reply-needed-reaction'
  );
  assert.equal(retired.state, 'retired');
  assert.equal(retired.retiredAt, '2026-12-19T16:15:00.000Z');
  assert.equal(retired.retirementReason, 'no-reply-needed-reaction');
  assert.equal((await f.repository.listPendingNotifications(10)).length, 0);

  const repeated = await f.repository.retireNotification(
    'reaction-record',
    '2026-12-19T16:16:00.000Z',
    'no-reply-needed-reaction'
  );
  assert.equal(repeated.retiredAt, '2026-12-19T16:15:00.000Z');
  assert.equal((await f.repository.expireNotification(
    'reaction-record',
    '2026-12-19T16:17:00.000Z',
    'late-expiry'
  )).state, 'retired');

  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-19T16:18:00.000Z' });
  const persisted = await reopened.getNotification('reaction-record');
  assert.equal(persisted.state, 'retired');
  assert.equal(persisted.retirementReason, 'no-reply-needed-reaction');
  await assert.rejects(
    reopened.acknowledgeNotification('reaction-record', 'missing-reply-job', '2026-12-19T16:19:00.000Z'),
    /terminal-notification/
  );
});


test('D1 expires a large stale-notification batch in one atomic request and preserves readback-only reply jobs', async () => {
  const f = fixture();
  const checkedAt = '2026-12-27T01:45:00.000Z';
  const expiryReason = 'notification-older-than-72-hours';
  const count = 149;

  for (let index = 0; index < count; index += 1) {
    const id = 'expiry-batch-job-' + index;
    const replyJob = {
      ...job(id, 'notification-reply'),
      ...(index === count - 1 ? {
        state: 'held',
        reason: 'public-readback-not-confirmed'
      } : {})
    };
    await f.repository.saveJob(replyJob);
    const notificationId = 'expiry-batch-notification-' + index;
    await f.repository.saveNotification({
      id: notificationId,
      receivedAt: '2026-12-20T00:00:00.000Z',
      source: 'moltbook-post-comment',
      postId: 'expiry-batch-post',
      commentId: 'expiry-batch-comment-' + index,
      authorName: 'OldAgent',
      content: 'A stale notification that must not be drafted.',
      acknowledgedAt: null
    });
    await f.repository.linkNotificationReplyJob(notificationId, id);
  }

  const pending = await f.repository.listPendingNotificationsWithJobs(count);
  assert.equal(pending.length, count);
  const entries = pending.map(notification => {
    const expectedReplyJob = notification.linkedReplyJob;
    const replyJobUpdate = expectedReplyJob &&
      ['queued', 'deferred', 'held'].includes(expectedReplyJob.state) &&
      expectedReplyJob.reason !== 'public-readback-not-confirmed'
      ? {
          ...expectedReplyJob,
          state: 'failed',
          reason: 'notification-reply-expired',
          nextAttemptAt: null,
          payload: {
            ...(expectedReplyJob.payload ?? {}),
            expiredAt: checkedAt,
            expiryReason
          }
        }
      : null;
    return { notification, at: checkedAt, reason: expiryReason, expectedReplyJob, replyJobUpdate };
  });

  let batchCalls = 0;
  const originalBatch = f.db.batch.bind(f.db);
  f.db.batch = async statements => {
    batchCalls += 1;
    return originalBatch(statements);
  };

  const results = await f.repository.expireNotifications(entries);
  assert.equal(batchCalls, 1, '149 notifications and linked jobs must be expired in one D1 batch');
  assert.equal(results.filter(item => item.notificationExpired).length, count);
  assert.equal(results.filter(item => item.replyJobExpired).length, count - 1);
  assert.equal((await f.repository.listPendingNotifications(count)).length, 0);

  const expiredJob = await f.repository.getJob('expiry-batch-job-0');
  assert.equal(expiredJob.state, 'failed');
  assert.equal(expiredJob.reason, 'notification-reply-expired');
  assert.equal(expiredJob.payload.expiryReason, expiryReason);

  const protectedJob = await f.repository.getJob('expiry-batch-job-' + (count - 1));
  assert.equal(protectedJob.state, 'held');
  assert.equal(protectedJob.reason, 'public-readback-not-confirmed');
  const protectedNotification = await f.repository.getNotification('expiry-batch-notification-' + (count - 1));
  assert.equal(protectedNotification.state, 'expired');
  assert.equal(protectedNotification.expiredAt, checkedAt);
});

function holdNextD1Update(db, sqlFragment) {
  const originalPrepare = db.prepare.bind(db);
  let held = false;
  let signalReached;
  let releaseUpdate;
  const reached = new Promise(resolve => { signalReached = resolve; });
  const gate = new Promise(resolve => { releaseUpdate = resolve; });
  db.prepare = sql => {
    const statement = originalPrepare(sql);
    if (!held && sql.includes(sqlFragment)) {
      held = true;
      return {
        bind(...values) {
          statement.bind(...values);
          return this;
        },
        async run() {
          signalReached();
          await gate;
          return statement.run();
        }
      };
    }
    return statement;
  };
  return { reached, release: releaseUpdate };
}

test('concurrent notification retirement and reply linking cannot overwrite each other', async () => {
  // Force the reply link to win after retirement has read the old pending row.
  const linkWins = fixture();
  await linkWins.repository.saveNotification({
    id: 'notification-link-wins',
    receivedAt: '2026-12-19T16:14:00.000Z',
    source: 'moltbook-post-comment',
    content: 'A comment that needs a reply'
  });
  const firstReply = job('notification-link-wins-reply', 'notification-reply', 1);
  await linkWins.repository.saveJob(firstReply);
  const retirementGate = holdNextD1Update(
    linkWins.db, "SET payload_json=?,state='retired'"
  );
  const retirementAttempt = linkWins.repository.retireNotification(
    'notification-link-wins', '2026-12-19T16:15:00.000Z', 'no-reply-needed'
  );
  await retirementGate.reached;
  const linked = await linkWins.repository.linkNotificationReplyJob(
    'notification-link-wins', firstReply.id
  );
  assert.equal(linked.replyJobId, firstReply.id);
  retirementGate.release();
  await assert.rejects(retirementAttempt, /already-linked-to-reply-or-terminal-state/);
  const linkWinsSaved = await linkWins.repository.getNotification('notification-link-wins');
  assert.equal(linkWinsSaved.replyJobId, firstReply.id);
  assert.equal(linkWinsSaved.retiredAt, undefined);

  // Force retirement to win after the reply linker has read the old pending row.
  const retirementWins = fixture();
  await retirementWins.repository.saveNotification({
    id: 'notification-retirement-wins',
    receivedAt: '2026-12-19T16:14:00.000Z',
    source: 'moltbook-inbox-event',
    content: 'A notification that needs no reply'
  });
  const secondReply = job('notification-retirement-wins-reply', 'notification-reply', 1);
  await retirementWins.repository.saveJob(secondReply);
  const linkGate = holdNextD1Update(
    retirementWins.db, "SET payload_json=?,state='pending'"
  );
  const linkAttempt = retirementWins.repository.linkNotificationReplyJob(
    'notification-retirement-wins', secondReply.id
  );
  await linkGate.reached;
  const retired = await retirementWins.repository.retireNotification(
    'notification-retirement-wins', '2026-12-19T16:16:00.000Z', 'no-reply-needed'
  );
  assert.equal(retired.state, 'retired');
  linkGate.release();
  await assert.rejects(linkAttempt, /terminal-notification-cannot-be-linked-to-reply/);
  const retirementWinsSaved = await retirementWins.repository.getNotification('notification-retirement-wins');
  assert.equal(retirementWinsSaved.retiredAt, '2026-12-19T16:16:00.000Z');
  assert.equal(retirementWinsSaved.replyJobId, null);
});

test('notification API page and post cursors persist and can be reset safely', async () => {
  const { repository } = fixture();
  await repository.setNotificationPageCursor('page-2-token');
  assert.equal(await repository.getNotificationPageCursor(), 'page-2-token');
  await repository.setNotificationScanCursor('post-7', {
    pageCursor: 'page-2-token',
    pagePostIds: ['post-5', 'post-6', 'post-7', 'post-8']
  });
  const savedScan = await repository.getNotificationScanCursor();
  assert.equal(savedScan.postId, 'post-7');
  assert.equal(savedScan.pageCursor, 'page-2-token');
  assert.deepEqual(savedScan.pagePostIds, ['post-5', 'post-6', 'post-7', 'post-8']);
  await repository.setNotificationScanCursor(null);
  const clearedScan = await repository.getNotificationScanCursor();
  assert.equal(clearedScan.postId, null);
  assert.equal(clearedScan.pageCursor, null);
  assert.deepEqual(clearedScan.pagePostIds, []);
  await repository.setNotificationPageCursor(null);
  assert.equal(await repository.getNotificationPageCursor(), null);
});


test('page cursor compare-and-set preserves the independent post scan cursor', async () => {
  const { repository } = fixture();
  await repository.setNotificationPageCursor('tail-page');
  await repository.setNotificationScanCursor('post-7', {
    pageCursor: 'tail-page',
    pagePostIds: ['post-6', 'post-7', 'post-8']
  });

  const retained = await repository.setNotificationPageCursor('tail-page', {
    expectedCursor: 'tail-page'
  });
  assert.equal(retained.cursor, 'tail-page');
  assert.equal(await repository.getNotificationPageCursor(), 'tail-page');
  assert.equal((await repository.getNotificationScanCursor()).postId, 'post-7');

  const stale = await repository.setNotificationPageCursor('wrong-page', {
    expectedCursor: 'stale-page'
  });
  assert.equal(stale, false);
  assert.equal(await repository.getNotificationPageCursor(), 'tail-page');
  assert.equal((await repository.getNotificationScanCursor()).postId, 'post-7');
});

test('notification comment-page cursors survive repository recreation and clear safely', async () => {
  const first = fixture();
  await first.repository.setNotificationCommentPageState('post-comment-pages', {
    cursor: 'comments-page-2',
    processedCommentIds: ['comment-1', 'comment-2'],
    retry: true
  });
  assert.equal((await first.repository.getNotificationCommentPageState('post-comment-pages')).cursor, 'comments-page-2');
  assert.equal((await first.repository.getNotificationCommentPageState('post-comment-pages')).retry, true);
  const reopened = createD1HeartbeatRepository(first.db, {
    limits: first.limits,
    clock: () => '2026-12-07T12:01:00.000Z'
  });
  assert.deepEqual((await reopened.getNotificationCommentPageState('post-comment-pages')).processedCommentIds,
    ['comment-1', 'comment-2']);
  assert.deepEqual((await reopened.listPendingNotificationCommentPageStates()).map(item => item.postId),
    ['post-comment-pages']);
  await reopened.setNotificationCommentPageState('post-comment-pages-second', {
    cursor: 'comments-page-3', processedCommentIds: ['comment-3'], retry: true
  });
  const batchStates = await reopened.getNotificationCommentPageStates([
    'post-comment-pages-second', 'missing-comment-page-state', 'post-comment-pages'
  ]);
  assert.deepEqual(batchStates.map(item => item.postId), ['post-comment-pages-second', 'post-comment-pages']);
  assert.equal(batchStates[0].cursor, 'comments-page-3');
  assert.deepEqual(batchStates[0].processedCommentIds, ['comment-3']);
  await reopened.setNotificationCommentPageState('post-comment-pages-second', null);
  await reopened.setNotificationCommentPageState('post-comment-pages', {
    cursor: 'comments-page-2',
    processedCommentIds: ['comment-1', 'comment-2'],
    retry: false
  });
  assert.deepEqual(await reopened.listPendingNotificationCommentPageStates(), []);
  await reopened.setNotificationCommentPageState('post-comment-pages', null);
  assert.equal(await reopened.getNotificationCommentPageState('post-comment-pages'), null);
});


test('D1 persists the complete notification comment checkpoint needed for cursor commit', async () => {
  const first = fixture();
  const pageState = {
    cursor: 'comments-page-1',
    limit: 50,
    processedCommentIds: ['comment-page-1'],
    pendingCommentIds: ['comment-page-1'],
    nextCursor: 'comments-page-2',
    hasMoreSelected: false,
    hasMorePages: true,
    retry: true,
    readFailed: true
  };
  await first.repository.setNotificationCommentPageState('post-page-checkpoint', pageState);

  const reopened = createD1HeartbeatRepository(first.db, {
    limits: first.limits,
    clock: () => '2026-12-07T12:01:00.000Z'
  });
  const saved = await reopened.getNotificationCommentPageState('post-page-checkpoint');
  assert.equal(saved.cursor, pageState.cursor);
  assert.equal(saved.limit, 50);
  assert.deepEqual(saved.processedCommentIds, pageState.processedCommentIds);
  assert.deepEqual(saved.pendingCommentIds, pageState.pendingCommentIds);
  assert.equal(saved.nextCursor, pageState.nextCursor);
  assert.equal(saved.hasMoreSelected, false);
  assert.equal(saved.hasMorePages, true);
  assert.equal(saved.retry, true);
  assert.equal(saved.readFailed, true);

  const recovered = await reopened.setNotificationCommentPageState('post-page-checkpoint', {
    readFailed: false,
    retry: false
  });
  assert.equal(recovered.readFailed, false);
  assert.equal(recovered.cursor, pageState.cursor);
  assert.deepEqual(recovered.pendingCommentIds, pageState.pendingCommentIds);

  const committed = await commitNotificationPostCommentPageWorkUnit({
    repository: reopened,
    postId: 'post-page-checkpoint',
    expectedCursor: 'comments-page-1'
  });
  assert.equal(committed.status, 'committed');
  assert.equal(committed.cursor, 'comments-page-2');
  const afterCommit = await reopened.getNotificationCommentPageState('post-page-checkpoint');
  assert.equal(afterCommit.cursor, 'comments-page-2');
  assert.deepEqual(afterCommit.pendingCommentIds, []);
  assert.equal(afterCommit.nextCursor, null);
  assert.equal(afterCommit.hasMorePages, false);
  assert.equal(afterCommit.retry, true);
  assert.equal(afterCommit.readFailed, false);
});

test('notification draft pacing persists across D1 repository recreation and never moves backwards', async () => {
  const f = fixture();
  assert.equal(await f.repository.getNotificationDraftPacing(), null);
  const first = await f.repository.setNotificationDraftPacing({
    lastDraftAt: '2026-12-07T12:00:00.000Z',
    nextDraftAt: '2026-12-07T12:55:00.000Z'
  });
  assert.equal(first.reserved, true);
  assert.equal(first.lastDraftAt, '2026-12-07T12:00:00.000Z');
  const reopened = createD1HeartbeatRepository(f, { limits: f.limits, clock: () => '2026-12-07T12:10:00.000Z' });
  assert.deepEqual(await reopened.getNotificationDraftPacing(), {
    lastDraftAt: '2026-12-07T12:00:00.000Z',
    nextDraftAt: '2026-12-07T12:55:00.000Z',
    updatedAt: '2026-12-07T12:00:00.000Z'
  });
  const stale = await reopened.setNotificationDraftPacing({
    lastDraftAt: '2026-12-07T11:59:00.000Z',
    nextDraftAt: '2026-12-07T12:54:00.000Z'
  });
  assert.equal(stale.reserved, false);
  assert.equal(stale.lastDraftAt, '2026-12-07T12:00:00.000Z');
  const next = await reopened.setNotificationDraftPacing({
    lastDraftAt: '2026-12-07T13:00:00.000Z',
    nextDraftAt: '2026-12-07T13:55:00.000Z'
  });
  assert.equal(next.reserved, true);
  assert.equal((await reopened.getNotificationDraftPacing()).nextDraftAt, '2026-12-07T13:55:00.000Z');
});


test('notification draft pacing rollback deletes only the reservation owned by the failed attempt', async () => {
  const f = fixture();
  const first = {
    lastDraftAt: '2026-12-07T12:00:00.000Z',
    nextDraftAt: '2026-12-07T12:20:00.000Z'
  };
  await f.repository.setNotificationDraftPacing(first);

  assert.equal(await f.repository.releaseNotificationDraftPacing({
    lastDraftAt: '2026-12-07T11:59:00.000Z'
  }), false, 'an older failed wake must not release another wake\'s reservation');
  assert.equal((await f.repository.getNotificationDraftPacing()).lastDraftAt, first.lastDraftAt);

  assert.equal(await f.repository.releaseNotificationDraftPacing(first), true);
  assert.equal(await f.repository.getNotificationDraftPacing(), null);

  const newer = {
    lastDraftAt: '2026-12-07T12:30:00.000Z',
    nextDraftAt: '2026-12-07T12:50:00.000Z'
  };
  await f.repository.setNotificationDraftPacing(newer);
  assert.equal(await f.repository.releaseNotificationDraftPacing(first), false,
    'a stale rollback cannot delete a newer heartbeat reservation');
  assert.equal((await f.repository.getNotificationDraftPacing()).lastDraftAt, newer.lastDraftAt);
  assert.equal(await f.repository.releaseNotificationDraftPacing(newer), true);
  assert.equal(await f.repository.getNotificationDraftPacing(), null);
});

test('D1 preserves 1,000 notifications across bounded pending windows and batches ID lookups under the 100-bind limit', async () => {
  const f = fixture();
  const preparedSql = [];
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    preparedSql.push(sql);
    return originalPrepare(sql);
  };

  const jobs = Array.from({ length: 100 }, (_, index) => job(`large-job-${index}`));
  for (const item of jobs) await f.repository.saveJob(item);
  assert.equal((await f.repository.listJobsByIds(jobs.map(item => item.id))).length, 100);

  const notifications = Array.from({ length: 1_000 }, (_, index) => ({
    id: `large-notification-${index}`,
    receivedAt: `2026-12-07T12:00:${String(index % 60).padStart(2, '0')}.000Z`,
    kind: 'comment',
    content: `notification ${index}`
  }));
  for (const item of notifications) await f.repository.saveNotification(item);
  assert.equal((await f.repository.getNotificationsByIds(notifications.map(item => item.id))).length, 1_000);

  const firstPendingWindow = await f.repository.listPendingNotificationsWithJobs(500);
  assert.equal(firstPendingWindow.length, 500);
  const firstWindowIds = new Set(firstPendingWindow.map(item => item.id));
  for (const item of firstPendingWindow) {
    await f.repository.expireNotification(item.id, '2026-12-07T12:01:00.000Z', 'overflow-regression-window-complete');
  }
  const secondPendingWindow = await f.repository.listPendingNotificationsWithJobs(500);
  assert.equal(secondPendingWindow.length, 500);
  assert.ok(secondPendingWindow.every(item => !firstWindowIds.has(item.id)));
  assert.equal(new Set([...firstWindowIds, ...secondPendingWindow.map(item => item.id)]).size, 1_000);

  const events = Array.from({ length: 26 }, (_, index) => ({
    id: `large-event-${index}`,
    heartbeatId: 'large-heartbeat',
    at: '2026-12-07T12:00:00.000Z',
    type: 'regression-test',
    description: `event ${index}`
  }));
  const saved = await f.repository.recordHeartbeatEvents(events);
  assert.equal(saved.length, 26);
  assert.ok(saved.every(item => item.saved === true));
  const bulkInsertSql = preparedSql.filter(sql =>
    sql.includes('INSERT INTO rusty_runtime_records') &&
    sql.includes('FROM json_each(?)') &&
    sql.includes("ON CONFLICT(record_type,record_id) DO NOTHING")
  );
  assert.equal(bulkInsertSql.length, 2,
    '26 events should be written as two fixed JSON-array chunks (18 + 8)');
  assert.equal((await f.repository.listHeartbeatEvents('large-heartbeat', 100)).length, 26);
});


test('heartbeat event history is read once per repository instance and rehydrates after restart', async () => {
  const f = fixture();
  const queries = [];
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    queries.push(sql);
    return originalPrepare(sql);
  };
  const eventListQueryCount = () => queries.filter(sql =>
    /WHERE record_type='heartbeat_event' AND parent_id=/u.test(sql)
  ).length;
  const first = {
    id: 'cache-event-1',
    heartbeatId: 'cache-heartbeat',
    at: '2026-12-07T12:00:00.000Z',
    type: 'worker-step-started',
    description: 'first event'
  };
  const second = {
    id: 'cache-event-2',
    heartbeatId: 'cache-heartbeat',
    at: '2026-12-07T12:00:01.000Z',
    type: 'worker-step-finished',
    description: 'second event'
  };
  const earlier = {
    id: 'cache-event-0',
    heartbeatId: 'cache-heartbeat',
    at: '2026-12-07T11:59:59.000Z',
    type: 'late-readback',
    description: 'an older event discovered after the cache was populated'
  };

  await f.repository.recordHeartbeatEvent(first);
  assert.deepEqual((await f.repository.listHeartbeatEvents('cache-heartbeat')).map(item => item.id), [first.id]);
  assert.equal(eventListQueryCount(), 1);

  await f.repository.recordHeartbeatEvent(second);
  await f.repository.recordHeartbeatEvent(earlier);
  const expected = [earlier.id, first.id, second.id];
  assert.deepEqual((await f.repository.listHeartbeatEvents('cache-heartbeat')).map(item => item.id), expected);
  assert.equal(eventListQueryCount(), 1, 'same-instance continuation should use the confirmed append-only cache');

  const reopened = createD1HeartbeatRepository(f.db, { limits: f.limits, clock: () => '2026-12-07T12:00:02.000Z' });
  assert.deepEqual((await reopened.listHeartbeatEvents('cache-heartbeat')).map(item => item.id), expected);
  assert.equal(eventListQueryCount(), 2, 'a new Worker instance must rehydrate from D1');
});

test('heartbeat event cache preserves the oldest bounded D1 readback window', async () => {
  const f = fixture();
  const events = [
    { id: 'bounded-event-1', heartbeatId: 'bounded-heartbeat', at: '2026-12-07T12:00:00.000Z', type: 'first' },
    { id: 'bounded-event-2', heartbeatId: 'bounded-heartbeat', at: '2026-12-07T12:00:01.000Z', type: 'second' },
    { id: 'bounded-event-3', heartbeatId: 'bounded-heartbeat', at: '2026-12-07T12:00:02.000Z', type: 'third' }
  ];

  await f.repository.recordHeartbeatEvent(events[0]);
  assert.deepEqual((await f.repository.listHeartbeatEvents('bounded-heartbeat', 2)).map(item => item.id), [events[0].id]);
  await f.repository.recordHeartbeatEvent(events[1]);
  await f.repository.recordHeartbeatEvent(events[2]);

  const expected = [events[0].id, events[1].id];
  assert.deepEqual((await f.repository.listHeartbeatEvents('bounded-heartbeat', 2)).map(item => item.id), expected);
  const restarted = createD1HeartbeatRepository(f.db, { limits: f.limits, clock: () => '2026-12-07T12:00:03.000Z' });
  assert.deepEqual((await restarted.listHeartbeatEvents('bounded-heartbeat', 2)).map(item => item.id), expected,
    'cached and rehydrated reads must return the same oldest bounded window');
});

test('stale recovery batches action-intent lookups for more than 100 running jobs', async () => {
  const f = fixture();
  const count = 150;
  for (let index = 0; index < count; index += 1) {
    const owner = { ...job(`large-running-job-${index}`, 'ordinary-comment', 2), state: 'running' };
    await f.repository.saveJob(owner);
    await f.repository.savePublicActionIntent({
      id: `large-running-action-${index}`,
      idempotencyKey: `large-running-idempotency-${index}`,
      kind: 'ordinary-comment',
      sourceId: owner.id,
      payload: { commentText: 'A bounded recovery lookup regression.' },
      state: 'intent-saved'
    }, owner.id, 1);
  }

  const lease = await f.repository.acquireHeartbeatLease(
    'large-stale-recovery-run', '2026-12-07T12:00:00.000Z', 1_000
  );
  assert.equal(lease.acquired, true);
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');

  assert.equal(inspection.status, 'stale');
  assert.equal(inspection.runningJobs.length, count);
  assert.equal(inspection.actions.length, count);
  assert.deepEqual(
    inspection.actions.map(action => action.actionId),
    Array.from({ length: count }, (_, index) => `large-running-action-${index}`).sort()
  );
  assert.equal(inspection.unresolvedActions.length, count);
  assert.equal(inspection.safeToReleaseLease, false,
    'unresolved public intents must remain protected after batched lookup');
});

// Keep the query-plan check beside the overflow regressions: the limit is only useful when the partial indexes drive the candidate windows.
test('stale recovery candidate windows use the existing pending partial indexes', async () => {
  const f = fixture();
  const captured = {};
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    const statement = originalPrepare(sql);
    return {
      bind(...values) {
        if (sql.includes('WITH reservation_candidates AS')) captured.usage = sql;
        if (sql.includes('WITH community_candidates AS')) captured.community = sql;
        statement.bind(...values);
        return this;
      },
      async first() { return statement.first(); },
      async all() { return statement.all(); },
      async run() { return statement.run(); }
    };
  };
  await f.repository.acquireHeartbeatLease('candidate-index-plan-run', '2026-12-07T12:00:00.000Z', 1000);
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'stale');
  assert.ok(captured.usage);
  assert.ok(captured.community);
  const usagePlan = f.database.prepare(`EXPLAIN QUERY PLAN ${captured.usage}`).all();
  const communityPlan = f.database.prepare(`EXPLAIN QUERY PLAN ${captured.community}`).all();
  assert.ok(usagePlan.some(row => row.detail.includes('idx_rusty_usage_pending_created')),
    usagePlan.map(row => row.detail).join('\\n'));
  assert.ok(communityPlan.some(row => row.detail.includes('idx_rusty_community_pending_created')),
    communityPlan.map(row => row.detail).join('\\n'));
});

test('stale recovery fails closed when pending usage reservations exceed the candidate window', async () => {
  const f = fixture();
  await f.repository.acquireHeartbeatLease('usage-reservation-overflow-run', '2026-12-07T12:00:00.000Z', 1000);
  const insert = f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at)
    VALUES (?, 'ordinaryComments', '[]', 1, NULL, ?, '2026-12-07', 'pending', ?, ?)`);
  for (let index = 0; index < 2001; index += 1) {
    const at = '2026-12-07T11:00:00.000Z';
    insert.run(`usage-overflow-${index}`, `missing-job-${index}`, at, at);
  }
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'usage-reservations');
  assert.equal(inspection.safeToReleaseLease, false);
  assert.deepEqual(inspection.pendingReservations, []);
  const release = await f.repository.releaseStaleLeaseAfterInspection(
    'usage-reservation-overflow-run', '2026-12-07T12:02:00.000Z'
  );
  assert.equal(release.released, false);
});

test('stale recovery fails closed when pending community reservations exceed the candidate window', async () => {
  const f = fixture();
  await f.repository.acquireHeartbeatLease('community-reservation-overflow-run', '2026-12-07T12:00:00.000Z', 1000);
  const insert = f.database.prepare(`INSERT INTO rusty_community_action_reservations
    (idempotency_key,day_utc,bucket,action_type,amount,status,created_at,updated_at)
    VALUES (?, '2026-12-07', 'ordinary_comment', 'thread-participation', 1, 'pending', ?, ?)`);
  for (let index = 0; index < 2001; index += 1) {
    const at = '2026-12-07T11:00:00.000Z';
    insert.run(`missing-job-${index}:community:comment`, at, at);
  }
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'community-reservations');
  assert.equal(inspection.safeToReleaseLease, false);
  assert.deepEqual(inspection.pendingCommunityReservations, []);
  const release = await f.repository.releaseStaleLeaseAfterInspection(
    'community-reservation-overflow-run', '2026-12-07T12:02:00.000Z'
  );
  assert.equal(release.released, false);
});

test('stale-run intent recovery probes the parent index from bounded owners instead of scanning intent history', async () => {
  const f = fixture();
  const runningOwner = { ...job('stale-intent-query-plan-running-owner', 'ordinary-comment', 2), state: 'running' };
  const heldOwner = { ...job('stale-intent-query-plan-held-owner', 'ordinary-comment', 2), state: 'held' };
  await f.repository.saveJob(runningOwner);
  await f.repository.saveJob(heldOwner);
  const runningIntent = {
    id: 'stale-intent-query-plan-running-action',
    idempotencyKey: 'stale-intent-query-plan-running-key',
    kind: 'ordinary-comment', sourceId: runningOwner.id,
    payload: { commentText: 'bounded running owner fixture' },
    createdAt: '2026-12-07T12:00:00.000Z'
  };
  const heldIntent = {
    id: 'stale-intent-query-plan-held-action',
    idempotencyKey: 'stale-intent-query-plan-held-key',
    kind: 'ordinary-comment', sourceId: heldOwner.id,
    payload: { commentText: 'bounded held owner fixture' },
    createdAt: '2026-12-07T12:00:00.000Z'
  };
  await f.repository.savePublicActionIntent(runningIntent, runningOwner.id, 1);
  await f.repository.savePublicActionIntent(heldIntent, heldOwner.id, 1);
  await f.repository.recordPublicOutcome(heldIntent.id, {
    resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' },
    publicReadback: 'unavailable',
    publicReadbackEvidence: { staleRecoveryReadback: false }
  });
  const captured = captureDatabaseQueries(
    f.database, sql => sql.includes('terminal_job_candidates AS MATERIALIZED')
  );

  await f.repository.acquireHeartbeatLease(
    'stale-intent-query-plan-run', '2026-12-07T12:00:00.000Z', 1_000
  );
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'stale');
  const capturedIntentLookup = captured[0];
  assert.ok(capturedIntentLookup, 'the stale-run intent-owner query must execute');

  // EXPLAIN is evaluated against the repository's local in-memory SQLite
  // fixture and the exact captured SQL/parameters; no production D1 is queried.
  const plan = f.database.prepare(
    `EXPLAIN QUERY PLAN ${capturedIntentLookup.sql}`
  ).all(...capturedIntentLookup.values);
  const details = plan.map(row => row.detail);
  const latestAttemptLookups = details.filter(detail =>
    detail.includes('SEARCH candidate USING INDEX idx_rusty_runtime_parent (record_type=? AND parent_id=?)')
  );
  assert.ok(latestAttemptLookups.length >= 3,
    `each bounded owner path must seek the parent/attempt index:\n${details.join('\n')}`);
  const exactIntentRows = details.filter(detail =>
    detail.includes('SEARCH intent USING INDEX sqlite_autoindex_rusty_runtime_records_1 (record_type=? AND record_id=?)')
  );
  assert.ok(exactIntentRows.length >= 2,
    `terminal and bounded-owner latest intent rows must use their exact primary key:\n${details.join('\n')}`);
  assert.ok(details.some(detail =>
    detail.includes('SEARCH intent USING INDEX idx_rusty_runtime_type_created_id (record_type=? AND created_at>?)')
  ), `the current-run intent source must use its created-at range index:\n${details.join('\n')}`);
  assert.ok(details.some(detail => detail.includes('MATERIALIZE terminal_job_candidates')),
    `the terminal-job source window must be materialized once:\n${details.join('\n')}`);
  assert.ok(details.some(detail =>
    /USING (?:COVERING )?INDEX idx_rusty_runtime_terminal_jobs_updated \(updated_at>\?\)/u.test(detail)
  ), `terminal jobs must use the partial updated-at index:\n${details.join('\n')}`);
  assert.equal(details.some(detail =>
    detail.includes('SEARCH intent USING INDEX sqlite_autoindex_rusty_runtime_records_1 (record_type=?)')
  ), false, `owner-driven intent lookups must not scan the primary index by record type alone:\n${details.join('\n')}`);
  assert.equal(details.some(detail =>
    /SCAN (?:intent|candidate)\\b/u.test(detail)
  ), false, `no full action_intent history scan is allowed:\n${details.join('\n')}`);
  assert.ok(details.some(detail => detail.includes('SCAN latest_action_intents')),
    `the materialized bounded latest-intent set must drive exact primary-key reads:\n${details.join('\n')}`);
});

test('stale recovery fails closed when the combined owner set exceeds 2,000', async () => {
  const f = fixture();
  await f.repository.acquireHeartbeatLease(
    'action-owner-overflow-run', '2026-12-07T12:00:00.000Z', 1_000
  );
  const at = '2026-12-07T12:01:00.000Z';
  const insertJob = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,priority,created_at,updated_at,payload_json)
    VALUES ('job',?,'running',2,?,?,?)`);
  for (let index = 0; index < 2000; index += 1) {
    const id = `owner-overflow-running-${index}`;
    const payload = {
      id, idempotencyKey: `owner-overflow-key-${index}`,
      kind: 'ordinary-comment', priority: 2, state: 'running',
      createdAt: at, updatedAt: at, reason: 'owner overflow fixture'
    };
    insertJob.run(id, at, at, JSON.stringify(payload));
  }
  f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at)
    VALUES ('owner-overflow-reservation','ordinaryComments','[]',1,NULL,
      'additional-reservation-owner','2026-12-07','pending',?,?)`).run(at, at);

  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'action-intent-owners');
  assert.equal(inspection.safeToReleaseLease, false);
  const release = await f.repository.releaseStaleLeaseAfterInspection(
    'action-owner-overflow-run', '2026-12-07T12:02:00.000Z'
  );
  assert.equal(release.released, false);
});

test('stale recovery fails closed when the terminal source window reaches 2,001 rows even if only one owner is uncertain', async () => {
  const f = fixture();
  await f.repository.acquireHeartbeatLease(
    'terminal-owner-overflow-run', '2026-12-07T12:00:00.000Z', 1_000
  );
  const updatedAt = '2026-12-07T12:00:00.500Z';
  const insertJob = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,priority,created_at,updated_at,payload_json)
    VALUES ('job',?,'held',2,?,?,?)`);
  const insertIntent = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,parent_id,attempt_number,created_at,updated_at,payload_json)
    VALUES ('action_intent',?,?,1,?,?,?)`);
  const insertOutcome = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json)
    VALUES ('action_outcome',?,?,?,?)`);
  for (let index = 0; index < 2001; index += 1) {
    const jobId = `terminal-owner-overflow-${index}`;
    const actionId = `terminal-owner-overflow-action-${index}`;
    const jobPayload = {
      id: jobId, idempotencyKey: `terminal-owner-overflow-key-${index}`,
      kind: 'ordinary-comment', priority: 2, state: 'held',
      createdAt: updatedAt, updatedAt, reason: 'terminal owner overflow fixture'
    };
    const intentPayload = {
      intent: {
        id: actionId, idempotencyKey: jobPayload.idempotencyKey,
        kind: 'ordinary-comment', sourceId: jobId,
        payload: { commentText: 'terminal owner overflow fixture' }, createdAt: updatedAt
      },
      jobId, attemptNumber: 1, savedAt: updatedAt
    };
    const outcomePayload = {
      resolution: {
        state: index === 0 ? 'uncertain' : 'visible',
        retryable: false,
        reason: index === 0 ? 'readback-pending' : 'already-resolved'
      },
      publicReadback: index === 0 ? 'unavailable' : 'visible',
      publicReadbackEvidence: { staleRecoveryReadback: index !== 0 }
    };
    insertJob.run(jobId, updatedAt, updatedAt, JSON.stringify(jobPayload));
    insertIntent.run(actionId, jobId, updatedAt, updatedAt, JSON.stringify(intentPayload));
    insertOutcome.run(actionId, updatedAt, updatedAt, JSON.stringify(outcomePayload));
  }

  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'overflow');
  assert.equal(inspection.overflowSource, 'action-intent-owners');
  assert.equal(inspection.safeToReleaseLease, false);
  const release = await f.repository.releaseStaleLeaseAfterInspection(
    'terminal-owner-overflow-run', '2026-12-07T12:02:00.000Z'
  );
  assert.equal(release.released, false);
});

test('stale recovery reads only the latest intent for an owner with a long retry history', async () => {
  const f = fixture();
  const owner = { ...job('latest-action-intent-owner', 'ordinary-comment', 2), state: 'running' };
  await f.repository.saveJob(owner);
  const at = '2026-12-07T12:01:00.000Z';
  const insertIntent = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,parent_id,attempt_number,created_at,updated_at,payload_json)
    VALUES ('action_intent',?,?,?,?,?,?)`);
  const insertOutcome = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,created_at,updated_at,payload_json)
    VALUES ('action_outcome',?,?,?,?)`);
  for (let index = 1; index <= 1000; index += 1) {
    const actionId = index === 1000 ? 'aaa-latest-attempt' : 'zzz-old-attempt-' + String(index).padStart(4, '0');
    const intent = {
      intent: {
        id: actionId, idempotencyKey: 'latest-attempt-key-' + index,
        kind: 'ordinary-comment', sourceId: owner.id,
        payload: { commentText: 'bounded retry history fixture' }, createdAt: at
      },
      jobId: owner.id, attemptNumber: index, savedAt: at
    };
    const outcome = index === 1000
      ? { resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' },
          publicReadbackEvidence: { staleRecoveryReadback: false } }
      : { resolution: { state: 'not-visible', retryable: true, reason: 'confirmed-not-visible' },
          publicReadbackEvidence: { staleRecoveryReadback: false } };
    insertIntent.run(actionId, owner.id, index, at, at, JSON.stringify(intent));
    insertOutcome.run(actionId, at, at, JSON.stringify(outcome));
  }
  const queries = captureDatabaseQueries(
    f.database, sql => sql.includes('terminal_job_candidates AS MATERIALIZED')
  );
  await f.repository.acquireHeartbeatLease(
    'latest-action-intent-recovery-run', '2026-12-07T12:00:00.000Z', 1_000
  );
  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'stale');
  assert.equal(inspection.actions.length, 1);
  assert.equal(inspection.actions[0].actionId, 'aaa-latest-attempt');
  assert.equal(inspection.actions[0].resolution.state, 'uncertain');
  assert.equal(inspection.unresolvedActions.length, 1);
  assert.equal(inspection.safeToReleaseLease, false,
    'the latest uncertain action must keep the stale lease protected');
  const query = queries.find(item => item.sql.includes('terminal_job_candidates AS MATERIALIZED'));
  assert.ok(query, 'stale recovery must execute the bounded owner/intent query');
  assert.match(query.sql, /ORDER BY candidate\.attempt_number DESC LIMIT 1/u);
  assert.match(query.sql, /idx_rusty_runtime_parent/u);
  const plan = explainPlan(f.database, query);
  assert.match(plan, /idx_rusty_runtime_parent/u, plan);
  assert.match(plan, /idx_rusty_runtime_terminal_jobs_updated/u, plan);
  assert.match(plan, /SEARCH intent USING INDEX sqlite_autoindex_rusty_runtime_records_1/u, plan);
  assert.match(plan, /SEARCH outcome USING INDEX sqlite_autoindex_rusty_runtime_records_1/u, plan);
  assert.doesNotMatch(plan, /SCAN candidate/u, plan);
  assert.doesNotMatch(plan, /SCAN intent/u, plan);
  assert.doesNotMatch(plan, /SCAN outcome/u, plan);
});
test('stale-run inspection includes only terminal uncertain intents updated during the expired run', async () => {
  const f = fixture();
  const makeUncertainOwner = async (id, staleRecoveryReadback = false) => {
    const owner = { ...job(id, 'ordinary-comment', 2), state: 'running' };
    await f.repository.saveJob(owner);
    const intent = createPublicActionIntent({
      id: owner.id,
      idempotencyKey: owner.idempotencyKey,
      kind: owner.kind,
      sourceId: owner.sourceId,
      payload: owner.payload,
      createdAt: owner.createdAt
    });
    await f.repository.savePublicActionIntent(intent, owner.id, 1);
    await f.repository.recordOutcome({
      actionId: intent.id,
      idempotencyKey: intent.idempotencyKey,
      transportOutcome: 'accepted',
      publicReadback: 'unavailable',
      ...(staleRecoveryReadback ? { publicReadbackEvidence: { staleRecoveryReadback: true } } : {}),
      resolution: { state: 'uncertain', retryable: false, reason: 'public-readback-unavailable' }
    });
    return owner;
  };

  f.setNow('2026-12-07T11:59:00.000Z');
  const historical = await makeUncertainOwner('historical-terminal-uncertain');
  const current = await makeUncertainOwner('current-run-terminal-uncertain');
  const alreadyReadBack = await makeUncertainOwner('current-run-already-read-back', true);
  await f.repository.updateJob({
    ...historical, state: 'held', reason: 'stale-action-public-outcome-could-not-be-confirmed'
  });

  await f.repository.acquireHeartbeatLease(
    'terminal-uncertain-owner-run', '2026-12-07T12:00:00.000Z', 1_000
  );
  f.setNow('2026-12-07T12:00:00.500Z');
  for (const owner of [current, alreadyReadBack]) {
    await f.repository.updateJob({
      ...owner, state: 'held', reason: 'stale-action-public-outcome-could-not-be-confirmed'
    });
  }

  const inspection = await f.repository.inspectStaleRun('2026-12-07T12:02:00.000Z');
  assert.equal(inspection.status, 'stale');
  assert.deepEqual(inspection.actions.map(item => item.jobId), [current.id],
    'only the terminal uncertain action updated during this expired run is selected');
  assert.deepEqual(inspection.unresolvedActions.map(item => item.jobId), [current.id],
    'the selected uncertain action remains a hard lease-release blocker');
  assert.equal(inspection.safeToReleaseLease, false);
});

test('D1 OFFLINE lock can be persisted with one version-checked write and no readback', async () => {
  const f = fixture();
  const initial = await f.repository.getOperationModeState();
  const created = await f.repository.saveOperationModeState(initial, 0);
  assert.equal(created.saved, true);

  const statements = [];
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    statements.push(sql);
    return originalPrepare(sql);
  };
  const locked = {
    ...created.state,
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    stoppedAt: '2026-12-15T18:00:00.000Z',
    offUntil: '2026-12-16T00:00:00.000Z'
  };
  const result = await f.repository.saveOperationModeStateAfterReadLimit(locked, created.state.version);

  assert.equal(result.saved, true);
  assert.equal(result.readbackPerformed, false);
  assert.equal(result.state.mode, 'offline');
  assert.equal(result.state.version, created.state.version + 1);
  assert.equal(statements.length, 1, 'the exhausted path performs exactly one SQL statement');
  assert.match(statements[0], /^UPDATE rusty_runtime_records/iu);

  const persisted = JSON.parse(f.database.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='operation_mode' AND record_id='singleton'"
  ).get().payload_json);
  assert.equal(persisted.mode, 'offline');
  assert.equal(persisted.resource, 'Cloudflare D1 daily row-read allowance');
  assert.equal(persisted.offUntil, '2026-12-16T00:00:00.000Z');
});

test('daily AI quota lock persists across repository recreation and is immutable for that UTC day', async () => {
  const f = fixture();
  const lock = {
    dayUtc: '2026-12-12',
    lockedAt: '2026-12-12T16:17:00.000Z',
    resetAt: '2026-12-13T00:00:00.000Z',
    reason: 'cloudflare-daily-neuron-quota-exhausted',
    model: '@cf/google/gemma-4-26b-a4b-it'
  };
  const first = await f.repository.saveAiQuotaLock(lock);
  assert.equal(first.saved, true);
  assert.equal(first.duplicate, false);
  assert.deepEqual(await f.repository.getAiQuotaLock('2026-12-12'), lock);

  const reopened = createD1HeartbeatRepository(f.db, {
    limits: f.limits,
    clock: () => '2026-12-12T17:00:00.000Z'
  });
  assert.deepEqual(await reopened.getAiQuotaLock('2026-12-12'), lock);
  const duplicate = await reopened.saveAiQuotaLock({ ...lock, model: '@cf/openai/gpt-oss-120b' });
  assert.equal(duplicate.duplicate, true);
  assert.deepEqual(duplicate.lock, lock, 'the first confirmed quota lock remains authoritative');
  assert.equal(await reopened.getAiQuotaLock('2026-12-13'), null);
});



test('AI Neuron reservations start a fresh UTC-day allowance at midnight and retain prior-day audit rows', async () => {
  const f = fixture();
  const beforeMidnight = await f.repository.reserveUsage(
    'aiNeurons', 500, 'ai-before-midnight', '2026-12-14T23:59:59.000Z'
  );
  assert.equal(beforeMidnight.ok, true);
  await f.repository.settleUsage(beforeMidnight.reservation.id, 480);

  const atMidnight = await f.repository.reserveUsage(
    'aiNeurons', 300, 'ai-at-midnight', '2026-12-15T00:00:00.000Z'
  );
  assert.equal(atMidnight.ok, true);

  const yesterday = await f.repository.getBudgetSnapshots('2026-12-14T23:59:59.999Z');
  const today = await f.repository.getBudgetSnapshots('2026-12-15T00:00:00.000Z');
  assert.equal(yesterday.aiNeurons.used, 480);
  assert.equal(yesterday.aiNeurons.pending, 0);
  assert.equal(today.aiNeurons.used, 0);
  assert.equal(today.aiNeurons.pending, 300);

  const retained = f.database.prepare(
    'SELECT day_utc, status FROM rusty_usage_reservations ORDER BY created_at ASC'
  ).all();
  assert.deepEqual(retained.map(row => [row.day_utc, row.status]), [
    ['2026-12-14', 'settled'],
    ['2026-12-15', 'pending']
  ]);
});


test('notification checkpoint catalogue admits only its two fixed singleton record types', () => {
  const catalogue = createD1HeartbeatReservationQueryCatalogue();
  const timestamp = '2026-12-07T12:00:00.000Z';
  assert.doesNotThrow(() => catalogue.admit('heartbeat-notification-page-checkpoint', [
    'notification_page_cursor', timestamp, timestamp, JSON.stringify({ cursor: 'page-1', updatedAt: timestamp })
  ]));
  assert.doesNotThrow(() => catalogue.admit('heartbeat-notification-scan-checkpoint', [
    'notification_scan_cursor', timestamp, timestamp, JSON.stringify({ postId: null, updatedAt: timestamp })
  ]));
  assert.throws(() => catalogue.admit('heartbeat-notification-page-checkpoint', [
    'notification_scan_cursor', timestamp, timestamp, JSON.stringify({ cursor: 'wrong-lane' })
  ]), /d1-query-bindings-not-admitted/u);
  assert.throws(() => catalogue.admit('heartbeat-notification-scan-checkpoint', [
    'notification_scan_cursor', timestamp, '2026-12-07T12:00:01.000Z', JSON.stringify({ postId: null })
  ]), /d1-query-bindings-not-admitted/u);
});

test('notification expiry catalogue admits bounded notification and reply-job updates only', () => {
  const catalogue = createD1HeartbeatReservationQueryCatalogue();
  const timestamp = '2026-12-07T12:00:00.000Z';
  assert.doesNotThrow(() => catalogue.admit('heartbeat-notification-expiry-record', [
    timestamp, JSON.stringify({ id: 'notification-1', state: 'expired' }), 'notification-1'
  ]));
  assert.doesNotThrow(() => catalogue.admit('heartbeat-notification-expiry-job', [
    'reply-key', 'failed', 2, timestamp, timestamp,
    JSON.stringify({ id: 'job-1', state: 'failed', reason: 'notification-reply-expired' }),
    'job-1', 'queued', null
  ]));
  assert.throws(() => catalogue.admit('heartbeat-notification-expiry-job', [
    'reply-key', 'queued', 2, timestamp, timestamp, JSON.stringify({ id: 'job-1' }),
    'job-1', 'queued', null
  ]), /d1-query-bindings-not-admitted/u);
  assert.throws(() => catalogue.admit('heartbeat-notification-expiry-record', [
    timestamp, '[]', 'notification-1'
  ]), /d1-query-bindings-not-admitted/u);
});

test('notification page and post cursors commit as one durable checkpoint across repository restart', async () => {
  const f = fixture();
  await f.repository.setNotificationPageCursor('page-before');
  await f.repository.setNotificationScanCursor('post-before');

  const saved = await f.repository.setNotificationContinuationCheckpoint({
    pageCursor: 'page-after',
    scanCursor: null,
    expectedPageCursor: 'page-before'
  });
  assert.deepEqual(saved, {
    pageCursor: 'page-after',
    scanCursor: null,
    updatedAt: '2026-12-07T12:00:00.000Z'
  });

  const reopened = createD1HeartbeatRepository(f, {
    limits: f.limits,
    clock: () => '2026-12-07T12:00:00.000Z'
  });
  assert.equal(await reopened.getNotificationPageCursor(), 'page-after');
  const clearedScan = await reopened.getNotificationScanCursor();
  assert.equal(clearedScan.postId, null);
  assert.equal(clearedScan.pageCursor, null);
  assert.deepEqual(clearedScan.pagePostIds, []);

  const stale = await reopened.setNotificationContinuationCheckpoint({
    pageCursor: 'stale-page',
    scanCursor: null,
    expectedPageCursor: 'page-before'
  });
  assert.equal(stale, false, 'a stale page cursor must not overwrite a newer checkpoint');
  assert.equal(await reopened.getNotificationPageCursor(), 'page-after');
  assert.equal((await reopened.getNotificationScanCursor()).postId, null);
});


test('bulk public action state lookup returns only the latest indexed intent and outcome per job', async () => {
  const { repository, db, setNow } = fixture();
  const queries = captureQueries(db);
  const owner = job('bulk-public-state-owner', 'ordinary-comment', 2);
  await repository.saveJob(owner);

  setNow('2026-12-07T12:00:00.000Z');
  const olderIntent = createPublicActionIntent({
    id: owner.id + ':z-old',
    idempotencyKey: owner.idempotencyKey + ':z-old',
    kind: 'ordinary-comment',
    sourceId: 'bulk-public-state-thread',
    payload: owner.payload,
    createdAt: '2026-12-07T12:00:00.000Z'
  });
  await repository.savePublicActionIntent(olderIntent, owner.id, 1);
  await repository.recordOutcome({
    actionId: olderIntent.id,
    idempotencyKey: olderIntent.idempotencyKey,
    transportOutcome: 'timeout',
    publicReadback: 'not-visible',
    resolution: { state: 'not-visible', retryable: true, reason: 'first-attempt-not-visible' }
  });

  setNow('2026-12-07T12:00:00.000Z');
  const latestIntent = createPublicActionIntent({
    id: owner.id + ':a-new',
    idempotencyKey: owner.idempotencyKey + ':a-new',
    kind: 'ordinary-comment',
    sourceId: 'bulk-public-state-thread',
    payload: owner.payload,
    createdAt: '2026-12-07T12:01:00.000Z'
  });
  await repository.savePublicActionIntent(latestIntent, owner.id, 2);
  await repository.recordOutcome({
    actionId: latestIntent.id,
    idempotencyKey: latestIntent.idempotencyKey,
    transportOutcome: 'timeout',
    publicReadback: 'unavailable',
    resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' }
  });

  const states = await repository.listPublicActionStatesForJobs([owner.id, 'job-without-intent']);
  assert.equal(states.length, 1);
  assert.equal(states[0].jobId, owner.id);
  assert.deepEqual(states[0].intent, latestIntent);
  assert.equal(states[0].outcome.transportOutcome, 'timeout');
  assert.equal(states[0].outcome.resolution.state, 'uncertain');
  assert.equal(Object.hasOwn(states[0].outcome, '_history'), false);
  assert.deepEqual(states[0].outcomeHistory, [{
    actionId: latestIntent.id,
    idempotencyKey: latestIntent.idempotencyKey,
    kind: null,
    transportOutcome: 'timeout',
    resolution: { state: 'uncertain', retryable: false, reason: 'readback-pending' },
    communityReservationReleased: false,
    recordedAt: '2026-12-07T12:00:00.000Z',
    sequence: 1
  }], 'the bounded lookup must retain compact, ordered outcome history for recovery');
  assert.equal(states[0].submission, null,
    'the bounded lookup must explicitly report when no submission marker exists');

  const query = queries.find(item => item.sql.includes('WITH requested_jobs AS'));
  assert.ok(query, 'bulk public action state lookup must use the parent/attempt index');
  assert.match(query.sql, /LEFT JOIN rusty_runtime_records AS submission/u,
    'the same bounded lookup must join the exact submission marker without another query');
  assert.deepEqual(JSON.parse(query.values[0]), [owner.id, 'job-without-intent']);
  const plan = explainPlan(db.database, query);
  assert.match(plan, /idx_rusty_runtime_parent/u);
  assert.doesNotMatch(plan, /SCAN candidate/u);
});

test('pending usage reservation can be recovered by exact job, bucket and UTC day', async () => {
  const { repository } = fixture();
  const at = '2026-12-10T01:00:00.000Z';
  const reserved = await repository.reserveUsage('notificationReplies', 1, 'orphaned-reply-job', at);
  assert.equal(reserved.ok, true);

  const recovered = await repository.getPendingUsageReservationForJob(
    'orphaned-reply-job', 'notificationReplies', at
  );
  assert.equal(recovered.status, 'found');
  assert.equal(recovered.reservation.id, reserved.reservation.id);
  assert.equal(recovered.reservation.status, 'pending');

  await repository.markUsageUncertain(reserved.reservation.id);
  const uncertain = await repository.getPendingUsageReservationForJob(
    'orphaned-reply-job', 'notificationReplies', at
  );
  assert.equal(uncertain.status, 'found');
  assert.equal(uncertain.reservation.status, 'unknown');

  const nextDay = await repository.getPendingUsageReservationForJob(
    'orphaned-reply-job', 'notificationReplies'
  );
  assert.equal(nextDay.status, 'found', 'the original reservation remains recoverable after UTC midnight');
  assert.equal(nextDay.reservation.dayUtc, '2026-12-10');
});

test('a later uncertain readback never downgrades an already-settled usage reservation', async () => {
  const { repository } = fixture();
  const at = '2026-12-24T20:15:00.000Z';
  const reserved = await repository.reserveUsage('notificationReplies', 1, 'already-visible-reply', at);
  assert.equal(reserved.ok, true);
  await repository.settleUsage(reserved.reservation.id, 1, { usageSource: 'measured' });

  const recovered = await repository.markUsageUncertain(reserved.reservation.id);
  assert.equal(recovered.status, 'settled');
  assert.equal(recovered.actual, 1);
  assert.equal(recovered.usageSource, 'measured');
  const snapshot = await repository.getBudgetSnapshot('notificationReplies', at);
  assert.equal(snapshot.used, 1);
  assert.equal(snapshot.pending, 0);
  assert.equal(snapshot.uncertain, 0);
});

test('budget snapshots separate measured public visibility from legacy settled usage', async () => {
  const { repository } = fixture();
  const at = '2026-12-10T01:00:00.000Z';
  const reservation = await repository.reserveUsage('notificationReplies', 1, 'legacy-notification-reply', at);
  assert.equal(reservation.ok, true);
  await repository.settleUsage(reservation.reservation.id, 1);
  const snapshot = (await repository.getBudgetSnapshots(at)).notificationReplies;
  assert.equal(snapshot.used, 1);
  assert.equal(snapshot.publiclyVisible, 0);
  assert.equal(snapshot.unverified, 1);
  assert.equal(snapshot.remaining, 14);
});


test('running jobs are due only while a durable public submission marker needs readback recovery', async () => {
  const { repository } = fixture();
  const started = createJob({ ...job('running-submission-started'), state: 'running' });
  const receiptSaved = createJob({ ...job('running-submission-receipt'), state: 'running' });
  const readbackSaved = createJob({ ...job('running-submission-complete'), state: 'running' });
  const orphanedIntent = createJob({ ...job('running-with-intent-without-marker'), state: 'running' });
  const noMarker = createJob({ ...job('running-without-intent-or-submission-marker'), state: 'running' });
  for (const item of [started, receiptSaved, readbackSaved, orphanedIntent, noMarker]) await repository.saveJob(item);

  const saveIntent = async item => {
    const intent = createPublicActionIntent({
      id: `intent-${item.id}`,
      idempotencyKey: item.idempotencyKey,
      kind: item.kind,
      sourceId: item.sourceId,
      payload: item.payload,
      createdAt: item.createdAt
    });
    await repository.savePublicActionIntent(intent, item.id, 1);
    return intent;
  };
  const startedIntent = await saveIntent(started);
  await repository.beginPublicActionSubmission(startedIntent.id, '2026-12-07T11:30:00.000Z');

  const receiptIntent = await saveIntent(receiptSaved);
  await repository.beginPublicActionSubmission(receiptIntent.id, '2026-12-07T11:31:00.000Z');
  await repository.savePublicActionSubmissionReceipt(receiptIntent.id, {
    transportOutcome: 'accepted',
    submissionResult: { accepted: true, status: 201, remoteId: 'remote-receipt-pending' }
  }, '2026-12-07T11:31:01.000Z');

  await saveIntent(orphanedIntent);

  const completedIntent = await saveIntent(readbackSaved);
  await repository.beginPublicActionSubmission(completedIntent.id, '2026-12-07T11:32:00.000Z');
  await repository.savePublicActionSubmissionReceipt(completedIntent.id, {
    transportOutcome: 'accepted',
    submissionResult: { accepted: true, status: 201, remoteId: 'remote-already-read-back' }
  }, '2026-12-07T11:32:01.000Z');
  await repository.recordOutcome({
    actionId: completedIntent.id,
    idempotencyKey: completedIntent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false }
  });
  assert.equal((await repository.completePublicActionSubmissionReadback(
    completedIntent.id, { state: 'visible' }, '2026-12-07T11:32:02.000Z'
  )).status, 'completed');

  const due = await repository.listDueJobs('2026-12-07T12:00:00.000Z', 20);
  assert.deepEqual(
    due.map(item => item.id).filter(id => [started.id, receiptSaved.id, readbackSaved.id, orphanedIntent.id, noMarker.id].includes(id)).sort(),
    [started.id, receiptSaved.id, orphanedIntent.id].sort(),
    'started and receipt-saved markers resume as GET-only recovery; an interrupted intent without a marker is also returned for GET-only reconciliation, while completed and intent-free running jobs stay excluded'
  );
});


test('pending public submission selector waits for the saved retry time and skips unsupported action kinds', async () => {
  const { repository } = fixture();
  const retry = createJob({ ...job('pending-marker-retry', 'notification-reply'), state: 'running' });
  const unsupported = createJob({ ...job('pending-marker-follow', 'follow-agent'), state: 'running' });
  await repository.saveJob(retry);
  await repository.saveJob(unsupported);

  const saveIntentAndMarker = async item => {
    const startedAt = '2026-12-07T11:59:00.000Z';
    let owner = item;
    let usageReservationId = null;
    let communityReservationId = null;
    if (item.kind === 'notification-reply') {
      const reservation = await repository.reserveUsage(
        'notificationReplies', 1, item.id, startedAt
      );
      assert.equal(reservation.ok, true);
      usageReservationId = reservation.reservation.id;
    } else if (item.kind === 'follow-agent') {
      communityReservationId = item.idempotencyKey + ':community:' + startedAt.slice(0, 10) + ':first-attempt';
      owner = createJob({
        ...item,
        payload: { ...(item.payload ?? {}), communityReservationKey: communityReservationId }
      });
      assert.equal(await repository.updateJob(owner), true);
      const reservation = await repository.reserveCommunityAction({
        idempotencyKey: communityReservationId,
        actionType: item.kind,
        jobId: item.id,
        now: startedAt
      });
      assert.equal(reservation.ok, true);
    }
    const intent = createPublicActionIntent({
      id: `intent-${item.id}`,
      idempotencyKey: item.idempotencyKey,
      kind: item.kind,
      sourceId: item.sourceId,
      payload: item.payload,
      createdAt: item.createdAt
    });
    await repository.savePublicActionIntent(intent, item.id, 1);
    const prepared = await repository.savePublicActionPreparation(
      intent.id, startedAt, usageReservationId, null, communityReservationId
    );
    assert.equal(prepared.status, 'prepared');
    const result = await repository.beginPublicActionSubmission(
      intent.id, startedAt, usageReservationId, null, communityReservationId
    );
    assert.equal(result.status, 'started');
  };
  await saveIntentAndMarker(retry);
  await saveIntentAndMarker(unsupported);
  const deferred = createJob({
    ...retry,
    state: 'deferred',
    reason: 'public-readback-unavailable',
    nextAttemptAt: '2026-12-07T12:05:00.000Z'
  });
  assert.equal(await repository.updateJob(deferred), true);

  assert.deepEqual(
    await repository.listPendingPublicActionSubmissions(10, '2026-12-07T12:00:00.000Z'),
    [],
    'a future retry and unsupported follow marker must not trigger repeated recovery reads'
  );
  const due = await repository.listPendingPublicActionSubmissions(10, '2026-12-07T12:05:00.000Z');
  assert.deepEqual(due.map(item => item.job.id), [retry.id]);
});


test('pending submission selector includes terminal jobs whose saved outcome still needs marker cleanup', async () => {
  const { repository } = fixture();
  const held = createJob({ ...job('held-marker-cleanup', 'notification-reply'), state: 'running' });
  const completed = createJob({ ...job('completed-marker-cleanup', 'post'), state: 'running' });
  const failed = createJob({ ...job('failed-marker-cleanup', 'ordinary-comment'), state: 'running' });
  await repository.saveJob(held);
  await repository.saveJob(completed);
  await repository.saveJob(failed);

  const saveMarker = async item => {
    const intent = createPublicActionIntent({
      id: `intent-${item.id}`,
      idempotencyKey: `key-${item.id}`,
      kind: item.kind,
      sourceId: item.sourceId,
      payload: item.payload,
      createdAt: item.createdAt
    });
    await repository.savePublicActionIntent(intent, item.id, 1);
    await repository.beginPublicActionSubmission(intent.id, '2026-12-07T11:59:00.000Z');
    return intent;
  };
  const heldIntent = await saveMarker(held);
  await repository.recordOutcome({
    actionId: heldIntent.id,
    idempotencyKey: heldIntent.idempotencyKey,
    transportOutcome: 'rejected',
    publicReadback: 'not-visible',
    resolution: { state: 'not-visible', retryable: false, reason: 'platform-rejected' }
  });
  const completedIntent = await saveMarker(completed);
  await repository.recordOutcome({
    actionId: completedIntent.id,
    idempotencyKey: completedIntent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false, reason: 'public-readback-confirmed' }
  });
  const failedIntent = await saveMarker(failed);
  await repository.recordOutcome({
    actionId: failedIntent.id,
    idempotencyKey: failedIntent.idempotencyKey,
    transportOutcome: 'rejected',
    publicReadback: 'not-visible',
    resolution: { state: 'not-visible', retryable: false, reason: 'platform-rejected' }
  });
  assert.equal(await repository.updateJob({ ...held, state: 'held', reason: 'platform-rejected' }), true);
  assert.equal(await repository.updateJob({ ...completed, state: 'completed', reason: 'public-readback-confirmed' }), true);
  assert.equal(await repository.updateJob({ ...failed, state: 'failed', reason: 'platform-rejected' }), true);

  const pending = await repository.listPendingPublicActionSubmissions(10, '2026-12-07T12:00:00.000Z');
  assert.deepEqual(
    pending.map(item => item.job.id).sort(),
    [held.id, completed.id, failed.id].sort(),
    'held, completed and failed jobs with definitive outcomes remain selectable until their submission markers are closed'
  );
});


test('prepared submission claim refuses stale job, terminal outcome and mismatched reservation', async () => {
  const f = fixture();
  const at = '2026-12-07T12:00:01.000Z';
  const owner = job('prepared-claim-stale-job', 'ordinary-comment', 2);
  await f.repository.saveJob(owner);
  await f.repository.updateJob({ ...owner, state: 'running' });
  const intent = {
    id: 'prepared-claim-stale-job-action',
    idempotencyKey: 'prepared-claim-stale-job-key',
    kind: 'ordinary-comment',
    sourceId: 'post-prepared-claim',
    payload: { postId: 'post-prepared-claim', parentCommentId: 'parent-prepared-claim', text: 'A prepared comment.' }
  };
  await f.repository.savePublicActionIntent(intent, owner.id, 1);
  const reservation = await f.repository.reserveUsage('ordinaryComments', 1, owner.id, at);
  assert.equal(reservation.ok, true);
  assert.equal((await f.repository.savePublicActionPreparation(
    intent.id, at, reservation.reservation.id
  )).status, 'prepared');

  assert.equal((await f.repository.beginPublicActionSubmission(
    intent.id, at, 'different-reservation'
  )).status, 'conflict');
  await f.repository.updateJob({ ...owner, state: 'deferred', reason: 'held-before-submit' });
  assert.equal((await f.repository.beginPublicActionSubmission(
    intent.id, at, reservation.reservation.id
  )).status, 'job-not-running');
  assert.equal((await f.repository.getPublicActionSubmission(intent.id)).state, 'prepared');

  const secondOwner = job('prepared-claim-terminal-outcome', 'ordinary-comment', 2);
  await f.repository.saveJob(secondOwner);
  await f.repository.updateJob({ ...secondOwner, state: 'running' });
  const secondIntent = {
    ...intent,
    id: 'prepared-claim-terminal-outcome-action',
    idempotencyKey: 'prepared-claim-terminal-outcome-key'
  };
  await f.repository.savePublicActionIntent(secondIntent, secondOwner.id, 1);
  const secondReservation = await f.repository.reserveUsage('ordinaryComments', 1, secondOwner.id, at);
  assert.equal(secondReservation.ok, true);
  assert.equal((await f.repository.savePublicActionPreparation(
    secondIntent.id, at, secondReservation.reservation.id
  )).status, 'prepared');
  await f.repository.recordOutcome({
    actionId: secondIntent.id,
    idempotencyKey: secondIntent.idempotencyKey,
    transportOutcome: 'accepted',
    publicReadback: 'visible',
    resolution: { state: 'visible', retryable: false }
  });
  assert.equal((await f.repository.beginPublicActionSubmission(
    secondIntent.id, at, secondReservation.reservation.id
  )).status, 'outcome-exists');
  assert.equal((await f.repository.getPublicActionSubmission(secondIntent.id)).state, 'prepared');
});


test('daily original-post count reconciles only durable post submissions for the requested UTC date', async () => {
  const f = fixture();
  const at = '2026-12-23T12:00:00.000Z';
  f.setNow(at);
  const createSubmitted = async (id, kind, startedAt, receipt = false, readback = false) => {
    const owner = createJob({
      ...job(id, kind, 1),
      state: 'running',
      createdAt: startedAt,
      scheduledAt: startedAt,
      payload: { text: 'Durable action payload.' }
    });
    await f.repository.saveJob(owner);
    const intent = createPublicActionIntent({
      id: owner.id,
      idempotencyKey: owner.idempotencyKey,
      kind,
      sourceId: owner.sourceId,
      payload: owner.payload,
      createdAt: startedAt
    });
    await f.repository.savePublicActionIntent(intent, owner.id, 1);
    await f.repository.beginPublicActionSubmission(intent.id, startedAt);
    if (receipt) {
      await f.repository.savePublicActionSubmissionReceipt(intent.id, {
        transportOutcome: 'accepted',
        submissionResult: { accepted: true, status: 201, remoteId: 'remote-' + id }
      }, new Date(Date.parse(startedAt) + 1000).toISOString());
    }
    if (readback) {
      await f.repository.recordOutcome({
        actionId: intent.id,
        idempotencyKey: intent.idempotencyKey,
        transportOutcome: 'accepted',
        publicReadback: 'visible',
        resolution: { state: 'visible', retryable: false }
      });
      await f.repository.completePublicActionSubmissionReadback(
        intent.id, { state: 'visible' }, new Date(Date.parse(startedAt) + 2000).toISOString()
      );
    }
    return owner;
  };

  await createSubmitted('post-started-today', 'post', '2026-12-23T08:00:00.000Z');
  await createSubmitted('post-receipt-today', 'post', '2026-12-23T09:00:00.000Z', true);
  await createSubmitted('post-readback-today', 'post', '2026-12-23T09:30:00.000Z', true, true);
  await createSubmitted('post-tomorrow', 'post', '2026-12-24T00:10:00.000Z');
  await createSubmitted('comment-started-today', 'ordinary-comment', '2026-12-23T10:00:00.000Z');
  await createSubmitted('post-yesterday', 'post', '2026-12-22T23:59:00.000Z');
  const queuedPost = createJob({
    ...job('post-queued-today', 'post', 1),
    createdAt: '2026-12-23T11:00:00.000Z',
    scheduledAt: '2026-12-23T11:00:00.000Z'
  });
  await f.repository.saveJob(queuedPost);

  let countQueries = 0;
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    if (sql.includes('COUNT(*) AS submitted_count')) countQueries += 1;
    return originalPrepare(sql);
  };
  const state = await f.repository.getHeartbeatState();
  const repeatedState = await f.repository.getHeartbeatState();
  assert.equal(state.postCountByUtcDate['2026-12-23'], 3);
  assert.equal(state.postCountByUtcDate['2026-12-24'], 1);
  assert.equal(state.postCountReadbackStatusByUtcDate['2026-12-23'], 'available');
  assert.equal(state.postCountReadbackStatusByUtcDate['2026-12-24'], 'available');
  assert.equal(state.postCountByUtcDate['2026-12-22'], undefined);
  assert.equal(repeatedState.postCountByUtcDate['2026-12-23'], 3);
  assert.equal(repeatedState.postCountByUtcDate['2026-12-24'], 1);
  assert.equal(repeatedState.postCountReadbackStatusByUtcDate['2026-12-24'], 'available');
  assert.equal(countQueries, 1, 'one authoritative count read is reused within the same natural heartbeat slot');
});

test('heartbeat lease-only read performs one singleton lookup without refreshing the daily post count', async () => {
  const f = fixture();
  f.setNow('2026-12-23T12:00:00.000Z');
  const queries = captureQueries(f.db);
  const state = await f.repository.getHeartbeatLeaseState();
  assert.equal(state.activeRun, null);
  assert.equal(queries.length, 1);
  assert.match(queries[0].sql, /record_type\s*=\s*\?/u);
  assert.match(queries[0].sql, /record_id\s*=\s*\?/u);
  assert.doesNotMatch(queries[0].sql, /COUNT\(\*\) AS submitted_count/u);
});

test('a submitted post with a missing or invalid startedAt makes both bounded UTC-day counts unavailable', async () => {
  for (const [id, invalidStartedAt] of [
    ['post-missing-started-at', null],
    ['post-invalid-started-at', 'not-a-utc-timestamp']
  ]) {
    const f = fixture();
    const at = '2026-12-23T12:00:00.000Z';
    f.setNow(at);
    const owner = createJob({
      ...job(id, 'post', 1), state: 'running', createdAt: at, scheduledAt: at,
      payload: { text: 'Submitted post.' }
    });
    await f.repository.saveJob(owner);
    const intent = createPublicActionIntent({
      id: owner.id, idempotencyKey: owner.idempotencyKey, kind: 'post',
      sourceId: owner.sourceId, payload: owner.payload, createdAt: at
    });
    await f.repository.savePublicActionIntent(intent, owner.id, 1);
    await f.repository.beginPublicActionSubmission(intent.id, at);
    const stored = f.database.prepare(
      "SELECT payload_json FROM rusty_runtime_records WHERE record_type='action_submission' AND record_id=?"
    ).get(id);
    const payload = JSON.parse(stored.payload_json);
    if (invalidStartedAt === null) delete payload.startedAt;
    else payload.startedAt = invalidStartedAt;
    f.database.prepare(
      "UPDATE rusty_runtime_records SET payload_json=? WHERE record_type='action_submission' AND record_id=?"
    ).run(JSON.stringify(payload), id);

    const state = await f.repository.getHeartbeatState();
    assert.equal(state.postCountReadbackStatusByUtcDate['2026-12-23'], 'unavailable');
    assert.equal(state.postCountReadbackStatusByUtcDate['2026-12-24'], 'unavailable');
    assert.equal(state.postCountByUtcDate?.['2026-12-23'], undefined);
    assert.equal(state.postCountByUtcDate?.['2026-12-24'], undefined);
  }
});

test('a transient submitted-post count read failure is marked unavailable, never zero', async () => {
  const f = fixture();
  f.setNow('2026-12-23T12:00:00.000Z');
  const originalPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    const statement = originalPrepare(sql);
    return {
      bind(...args) { statement.bind(...args); return this; },
      async first() {
        if (sql.includes('COUNT(*) AS submitted_count')) throw new Error('temporary D1 read failure');
        return statement.first();
      },
      async all() {
        if (sql.includes('COUNT(*) AS submitted_count')) throw new Error('temporary D1 read failure');
        return statement.all();
      },
      async run() { return statement.run(); }
    };
  };

  let countQueries = 0;
  const failedPrepare = f.db.prepare.bind(f.db);
  f.db.prepare = sql => {
    if (sql.includes('COUNT(*) AS submitted_count')) countQueries += 1;
    const statement = failedPrepare(sql);
    return {
      bind(...args) { statement.bind(...args); return this; },
      async first() {
        if (sql.includes('COUNT(*) AS submitted_count')) throw new Error('temporary D1 read failure');
        return statement.first();
      },
      async all() {
        if (sql.includes('COUNT(*) AS submitted_count')) throw new Error('temporary D1 read failure');
        return statement.all();
      },
      async run() { return statement.run(); }
    };
  };

  const state = await f.repository.getHeartbeatState();
  const repeatedState = await f.repository.getHeartbeatState();
  assert.equal(state.postCountReadbackStatusByUtcDate['2026-12-23'], 'unavailable');
  assert.equal(state.postCountByUtcDate?.['2026-12-23'], undefined);
  assert.equal(repeatedState.postCountReadbackStatusByUtcDate['2026-12-23'], 'unavailable');
  assert.equal(countQueries, 1, 'a failed count read is not retried repeatedly inside the same heartbeat');
});

test('post-slot and pending-notification windows use their partial composite indexes', async () => {
  const f = fixture();
  const insertSlot = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,priority,scheduled_at,day_utc,created_at,updated_at,payload_json)
    VALUES ('post_slot', ?, 'scheduled', 1, ?, ?, ?, ?, ?)`);
  for (let index = 0; index < 2200; index += 1) {
    const scheduledAt = new Date(Date.parse('2026-12-07T00:00:00.000Z') + index * 60_000).toISOString();
    insertSlot.run(`slot-${String(index).padStart(4, '0')}`, scheduledAt, '2026-12-07',
      scheduledAt, scheduledAt, JSON.stringify({ id: `slot-${index}`, scheduledAt, status: 'pending' }));
  }
  const insertJob = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,priority,scheduled_at,created_at,updated_at,payload_json)
    VALUES ('job', ?, 'queued', 1, ?, ?, ?, ?)`);
  const insertNotification = f.database.prepare(`INSERT INTO rusty_runtime_records
    (record_type,record_id,state,created_at,updated_at,payload_json)
    VALUES ('notification', ?, 'pending', ?, ?, ?)`);
  for (let index = 0; index < 2500; index += 1) {
    const receivedAt = new Date(Date.parse('2026-12-07T00:00:00.000Z') + index * 1000).toISOString();
    const replyJobId = index < 100 ? `reply-job-${index}` : null;
    if (replyJobId) {
      const linkedJob = {
        id: replyJobId, kind: 'notification-reply', state: 'queued',
        createdAt: receivedAt, scheduledAt: receivedAt, priority: 1,
        reason: 'offline-query-plan-fixture', payload: {}
      };
      insertJob.run(replyJobId, receivedAt, receivedAt, receivedAt, JSON.stringify(linkedJob));
    }
    insertNotification.run(`notification-${String(index).padStart(4, '0')}`, receivedAt, receivedAt,
      JSON.stringify({ id: `notification-${index}`, receivedAt, replyJobId }));
  }

  const statements = captureQueries(f.db);
  const slots = await f.repository.listPostSlots('2026-12-07');
  const notifications = await f.repository.listPendingNotificationsWithJobs(100);
  assert.equal(slots.length, 2000);
  assert.equal(slots[0].id, 'slot-0');
  assert.equal(notifications.length, 100);
  assert.equal(notifications[0].id, 'notification-0');
  assert.equal(notifications[0].linkedReplyJob?.id, 'reply-job-0');

  const slotQuery = statements.find(item => item.sql.includes("record_type='post_slot'"));
  const notificationQuery = statements.find(item => item.sql.includes('reply_job.payload_json'));
  assert.ok(slotQuery, 'post-slot selector should issue its bounded query');
  assert.ok(notificationQuery, 'pending-notification selector should issue its bounded query');
  const slotPlan = explainPlan(f.database, slotQuery);
  const notificationPlan = explainPlan(f.database, notificationQuery);
  assert.match(slotPlan, /idx_rusty_post_slots_day_schedule/u);
  assert.doesNotMatch(slotPlan, /USE TEMP B-TREE FOR ORDER BY/u);
  assert.match(notificationPlan, /idx_rusty_runtime_pending_notifications/u);
  assert.match(notificationPlan, /SEARCH reply_job/u);
  assert.doesNotMatch(notificationPlan, /USE TEMP B-TREE FOR ORDER BY/u);
});

test('daily budget snapshot uses the day-scoped usage-reservation index', async () => {
  const f = fixture();
  const insert = f.database.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  for (let index = 0; index < 3000; index += 1) {
    const dayUtc = index < 1000 ? '2026-12-07' : '2026-12-06';
    const createdAt = new Date(Date.parse(dayUtc + 'T12:00:00.000Z') + index * 10).toISOString();
    insert.run(`usage-fixture-${index}`, 'aiNeurons', JSON.stringify(['aiNeurons']),
      1, 1, `ai-writing:fixture-${index}`, dayUtc, 'settled', createdAt, createdAt, 'measured');
  }
  const statements = captureQueries(f.db);
  const snapshots = await f.repository.getBudgetSnapshots('2026-12-07T23:00:00.000Z');
  const query = statements.find(item => item.sql.includes('json_each(chain_json)') &&
    item.sql.includes('FROM rusty_usage_reservations'));
  assert.ok(query, 'daily budget snapshot should issue one aggregated day-scoped query');
  assert.equal(snapshots.aiNeurons.used, 1000);
  assert.equal(snapshots.aiNeurons.publiclyVisible, 1000);
  const plan = explainPlan(f.database, query);
  assert.match(plan, /idx_rusty_usage_day_(?:status|bucket_status)/u);
  assert.doesNotMatch(plan, /SCAN rusty_usage_reservations(?! USING INDEX)/u);
});




test('pending notification comment-page retry lookup uses its exact partial index before LIMIT', async () => {
  const f = fixture();
  await f.repository.setNotificationCommentPageState('retry-plan-post', {
    cursor: 'page-2',
    processedCommentIds: ['comment-1'],
    retry: true
  });

  const captured = captureQueries(f.db);
  const rows = await f.repository.listPendingNotificationCommentPageStates(25);
  assert.deepEqual(rows.map(item => item.postId), ['retry-plan-post']);
  assert.equal(captured.length, 1);
  assert.equal(captured[0].values.at(-1), 25);

  const plan = explainPlan(f.db.database, captured[0]);
  assert.match(plan, /idx_rusty_runtime_notification_retry_cursor/u,
    `retry lookup must use its exact partial index before applying LIMIT:\\n${plan}`);
  assert.doesNotMatch(plan, /SCAN rusty_runtime_records(?! USING INDEX)/u,
    `retry lookup must not scan the runtime table:\\n${plan}`);
});


test('shared runtime-record insert and replace helpers use admitted fixed SQL templates', async () => {
  const f = fixture();
  const captured = captureQueries(f.db);
  const saved = await f.repository.saveJob(job('admitted-runtime-write', 'ordinary-comment'));
  assert.equal(saved.id, 'admitted-runtime-write');

  const updated = { ...saved, state: 'held', reason: 'test-hold' };
  assert.equal(await f.repository.updateJob(updated), true);

  assert.ok(captured.some(entry =>
    entry.sql.includes('INSERT INTO rusty_runtime_records') &&
    entry.sql.includes('ON CONFLICT(record_type,record_id) DO NOTHING')),
  'shared insert helper must use the fixed admitted insert statement');
  assert.ok(captured.some(entry =>
    entry.sql.includes('UPDATE rusty_runtime_records SET idempotency_key=?') &&
    entry.sql.includes('WHERE record_type=? AND record_id=?')),
  'shared replace helper must use the fixed admitted update statement');
});

test('runtime-record write catalogue rejects invalid bindings before provider prepare', () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      throw new Error('provider prepare must not run for invalid runtime-record writes');
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  assert.throws(
    () => metered.prepareAdmitted(
      'heartbeat-runtime-record-insert',
      'not-a-runtime-type', 'record-1', null, null, null, null, null, null, null,
      null, null, null, null, '2026-12-30T18:00:00.000Z',
      '2026-12-30T18:00:00.000Z', JSON.stringify({ ok: true })
    ),
    /d1-query-bindings-not-admitted:heartbeat-runtime-record-insert/u
  );
  assert.throws(
    () => metered.prepareAdmitted(
      'heartbeat-runtime-record-replace',
      null, null, null, null, null, null, null, null, null, null, null, null,
      '2026-12-30T18:00:00.000Z', '[]', 'job', 'record-1'
    ),
    /d1-query-bindings-not-admitted:heartbeat-runtime-record-replace/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid record types and non-object payloads must be rejected before provider prepare');
});


test('post-slot and pending-notification reads reject invalid day and limits before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-post-slots-by-day-read', '2026-02-30'),
    () => metered.prepareAdmitted('heartbeat-pending-notifications-read', 0),
    () => metered.prepareAdmitted('heartbeat-pending-notifications-read', 501),
    () => metered.prepareAdmitted('heartbeat-pending-notifications-with-jobs-read', 501)
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid UTC days and pending-notification windows must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-post-slots-by-day-read', '2026-02-28').all();
  await metered.prepareAdmitted('heartbeat-pending-notifications-read', 500).all();
  await metered.prepareAdmitted('heartbeat-pending-notifications-with-jobs-read', 500).all();
  assert.equal(providerPrepareCalls, 3,
    'each valid bounded read shape should prepare exactly once');
});


test('notification ID and heartbeat-event reads reject invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const preparedSql = [];
  const provider = {
    prepare(sql) {
      providerPrepareCalls += 1;
      preparedSql.push(sql);
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  const invalidAttempts = [
    ['NUL notification ID', () => metered.prepareAdmitted(
      'heartbeat-notifications-by-ids-read', JSON.stringify(['bad\u0000id'])
    )],
    ['wrong notification cursor record type', () => metered.prepareAdmitted(
      'heartbeat-notification-comment-page-states-by-ids-read',
      'wrong_record_type', JSON.stringify(['post-1'])
    )],
    ['notification cursor ID list over 90', () => metered.prepareAdmitted(
      'heartbeat-notification-comment-page-states-by-ids-read',
      'notification_comment_page_cursor',
      JSON.stringify(Array.from({ length: 91 }, (_, index) => `post-${index}`))
    )],
    ['heartbeat event limit below 1', () => metered.prepareAdmitted(
      'heartbeat-events-by-parent-read', 'heartbeat-1', 0
    )],
    ['heartbeat event limit above 2000', () => metered.prepareAdmitted(
      'heartbeat-events-by-parent-read', 'heartbeat-1', 2001
    )]
  ];
  for (const [label, attempt] of invalidAttempts) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u, label);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid IDs, record types and event limits must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-notifications-by-ids-read', JSON.stringify(['notification-1'])
  ).all();
  await metered.prepareAdmitted(
    'heartbeat-notification-comment-page-states-by-ids-read',
    'notification_comment_page_cursor', JSON.stringify(['post-1'])
  ).all();
  await metered.prepareAdmitted('heartbeat-events-by-parent-read', 'heartbeat-1', 500).all();
  await metered.prepareAdmitted('heartbeat-jobs-by-ids-read', JSON.stringify(['job-1'])).all();
  await metered.prepareAdmitted('heartbeat-events-by-ids-read', JSON.stringify(['event-1'])).all();
  assert.equal(providerPrepareCalls, 5,
    'each valid fixed read shape should prepare exactly once');
  assert.ok(preparedSql[0].endsWith('LIMIT 90'), 'notification ID reads must state their 90-ID cap');
  assert.ok(preparedSql[1].endsWith('LIMIT 90'), 'notification cursor reads must state their 90-ID cap');
  assert.ok(preparedSql[3].endsWith('LIMIT 90'), 'job ID reads must state their 90-ID cap');
  assert.ok(preparedSql[4].endsWith('LIMIT 2000'), 'heartbeat event ID reads must state their 2000-ID cap');
});


test('pending notification comment-page state read rejects invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return { bind() { return this; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-pending-notification-comment-page-states-read',
      'wrong_record_type', 100),
    () => metered.prepareAdmitted('heartbeat-pending-notification-comment-page-states-read',
      'notification_comment_page_cursor', 0),
    () => metered.prepareAdmitted('heartbeat-pending-notification-comment-page-states-read',
      'notification_comment_page_cursor', 501),
    () => metered.prepareAdmitted('heartbeat-pending-notification-comment-page-states-read',
      'notification_comment_page_cursor', 1.5)
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid record types and limits must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-pending-notification-comment-page-states-read',
    'notification_comment_page_cursor', 100
  ).all();
  assert.equal(providerPrepareCalls, 1,
    'the valid bounded query should prepare exactly once');
});


test('public action history reads reject invalid result limits before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-public-action-history-read', 0),
    () => metered.prepareAdmitted('heartbeat-public-action-history-read', 201),
    () => metered.prepareAdmitted('heartbeat-recent-public-comments-read', 0),
    () => metered.prepareAdmitted('heartbeat-recent-public-comments-read', 51)
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid public history limits must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-public-action-history-read', 200).all();
  await metered.prepareAdmitted('heartbeat-recent-public-comments-read', 50).all();
  assert.equal(providerPrepareCalls, 2,
    'each valid bounded public history query should prepare exactly once');
});


test('notification cursor delete writes reject invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  const invalidAttempts = [
    ['wrong draft-pacing singleton ID', () => metered.prepareAdmitted(
      'heartbeat-notification-draft-pacing-release-write',
      'notification_draft_pacing', 'wrong-singleton', '2026-12-30T19:00:00.000Z'
    )],
    ['invalid draft-pacing timestamp', () => metered.prepareAdmitted(
      'heartbeat-notification-draft-pacing-release-write',
      'notification_draft_pacing', 'singleton', 'not-a-timestamp'
    )],
    ['wrong notification cursor record type', () => metered.prepareAdmitted(
      'heartbeat-notification-comment-page-state-delete-write',
      'notification_page_cursor', 'post-1'
    )],
    ['NUL notification cursor ID', () => metered.prepareAdmitted(
      'heartbeat-notification-comment-page-state-delete-write',
      'notification_comment_page_cursor', 'bad\u0000id'
    )]
  ];
  for (const [label, attempt] of invalidAttempts) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u, label);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid notification cursor delete bindings must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-notification-draft-pacing-release-write',
    'notification_draft_pacing', 'singleton', '2026-12-30T19:00:00.000Z').run();
  await metered.prepareAdmitted('heartbeat-notification-comment-page-state-delete-write',
    'notification_comment_page_cursor', 'post-1').run();
  assert.equal(providerPrepareCalls, 2,
    'each valid notification cursor delete should prepare exactly once');
});


test('notification lifecycle writes reject invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const payload = JSON.stringify({ id: 'notification-1', state: 'pending' });
  const at = '2026-12-30T19:00:00.000Z';

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-link-notification-reply-job-write',
      '[]', at, 'notification-1', 'reply-1'),
    () => metered.prepareAdmitted('heartbeat-link-notification-reply-job-write',
      payload, 'not-a-timestamp', 'notification-1', 'reply-1'),
    () => metered.prepareAdmitted('heartbeat-retire-notification-write',
      payload, at, 'bad\u0000id'),
    () => metered.prepareAdmitted('heartbeat-acknowledge-notification-write',
      payload, at, '')
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid notification payloads, timestamps and IDs must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-link-notification-reply-job-write', payload, at, 'notification-1', 'reply-1'
  ).run();
  await metered.prepareAdmitted(
    'heartbeat-retire-notification-write', payload, at, 'notification-1'
  ).run();
  await metered.prepareAdmitted(
    'heartbeat-acknowledge-notification-write', payload, at, 'notification-1'
  ).run();
  assert.equal(providerPrepareCalls, 3,
    'each valid notification lifecycle update should prepare exactly once');
});


test('pending usage reservation lookup validates job and bucket bindings before provider prepare', async () => {
  const { repository, db } = fixture();
  const originalPrepare = db.prepare.bind(db);
  let providerPrepareCalls = 0;
  db.prepare = sql => {
    providerPrepareCalls += 1;
    return originalPrepare(sql);
  };

  await assert.rejects(
    repository.getPendingUsageReservationForJob('bad\u0000job', 'ordinaryComments'),
    /d1-query-bindings-not-admitted:heartbeat-pending-usage-reservation-for-job-read/u
  );
  await assert.rejects(
    repository.getPendingUsageReservationForJob('valid-job', 'bad bucket'),
    /d1-query-bindings-not-admitted:heartbeat-pending-usage-reservation-for-job-read/u
  );
  assert.equal(providerPrepareCalls, 0,
    'invalid job IDs and bucket names must be rejected before provider prepare');

  const result = await repository.getPendingUsageReservationForJob('valid-job', 'ordinaryComments');
  assert.equal(result.status, 'not-found');
  assert.equal(providerPrepareCalls, 1,
    'the valid bounded reservation lookup should prepare exactly once');
});


test('single heartbeat event and report writes reject invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:00:00.000Z';
  const event = JSON.stringify({ id: 'event-1', heartbeatId: 'heartbeat-1', at, type: 'test' });
  const report = JSON.stringify({ heartbeatId: 'heartbeat-1', startedAt: at, updatedAt: at });

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-event-insert-returning',
      'bad\u0000id', 'heartbeat-1', at, at, event),
    () => metered.prepareAdmitted('heartbeat-event-insert-returning',
      'event-1', 'heartbeat-1', at, '2026-12-30T19:01:00.000Z', event),
    () => metered.prepareAdmitted('heartbeat-event-insert-returning',
      'event-1', 'heartbeat-1', at, at, JSON.stringify({ id: 'wrong-id', heartbeatId: 'heartbeat-1', at })),
    () => metered.prepareAdmitted('heartbeat-report-upsert-returning',
      'heartbeat-1', 'different-parent', at, at, report),
    () => metered.prepareAdmitted('heartbeat-report-upsert-returning',
      'heartbeat-1', 'heartbeat-1', at, 'not-a-timestamp', report)
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid event/report identities and timestamps must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-event-insert-returning', 'event-1', 'heartbeat-1', at, at, event
  ).all();
  await metered.prepareAdmitted(
    'heartbeat-report-upsert-returning', 'heartbeat-1', 'heartbeat-1', at, at, report
  ).all();
  assert.equal(providerPrepareCalls, 2,
    'each valid single-record write should prepare exactly once');
});


test('heartbeat lease state writes reject invalid payloads and ownership before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:15:00.000Z';
  const acquirePayload = JSON.stringify({
    activeRun: { runId: 'heartbeat-1', startedAt: at, leaseExpiresAt: '2026-12-30T19:16:00.000Z' },
    recoveryAlarm: '2026-12-30T19:16:00.000Z'
  });
  const completePayload = JSON.stringify({
    activeRun: null,
    lastRun: { runId: 'heartbeat-1', status: 'completed', finishedAt: at }
  });

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-lease-acquire-write', '{}', at),
    () => metered.prepareAdmitted('heartbeat-lease-acquire-write', acquirePayload, 'not-a-timestamp'),
    () => metered.prepareAdmitted('heartbeat-lease-complete-write', completePayload, at, 'different-run'),
    () => metered.prepareAdmitted('heartbeat-lease-complete-write', '[]', at, 'heartbeat-1'),
    () => metered.prepareAdmitted('heartbeat-lease-complete-write', completePayload, 'not-a-timestamp', 'heartbeat-1')
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid lease payloads, timestamps and ownership must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-lease-acquire-write', acquirePayload, at).run();
  await metered.prepareAdmitted('heartbeat-lease-complete-write', completePayload, at, 'heartbeat-1').run();
  assert.equal(providerPrepareCalls, 2,
    'each valid fixed lease write should prepare exactly once');
});


test('action submission receipt and readback updates reject invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:00:00.000Z';
  const receiptPayload = JSON.stringify({ id: 'action-1', state: 'receipt-saved' });
  const readbackPayload = JSON.stringify({ id: 'action-1', state: 'readback-saved' });
  const receiptValues = ['receipt-saved', at, receiptPayload, 'action_submission', 'action-1', 'started'];
  const readbackValues = ['readback-saved', at, readbackPayload, 'action_submission', 'action-1', 'receipt-saved'];

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-action-submission-state-update-write',
      ...receiptValues.map((value, index) => index === 0 ? 'completed' : value)),
    () => metered.prepareAdmitted('heartbeat-action-submission-state-update-write',
      ...receiptValues.map((value, index) => index === 1 ? 'not-a-time' : value)),
    () => metered.prepareAdmitted('heartbeat-action-submission-state-update-write',
      ...receiptValues.map((value, index) => index === 2 ? '[]' : value)),
    () => metered.prepareAdmitted('heartbeat-action-submission-state-update-write',
      ...receiptValues.map((value, index) => index === 3 ? 'job' : value)),
    () => metered.prepareAdmitted('heartbeat-action-submission-state-update-write',
      ...receiptValues.map((value, index) => index === 4 ? 'bad' + String.fromCharCode(0) + 'id' : value)),
    () => metered.prepareAdmitted('heartbeat-action-submission-state-update-write',
      ...readbackValues.map((value, index) => index === 5 ? 'queued' : value))
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:heartbeat-action-submission-state-update-write/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid action-submission state, timestamp, payload, type, ID and prior state must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-action-submission-state-update-write', ...receiptValues).run();
  await metered.prepareAdmitted('heartbeat-action-submission-state-update-write', ...readbackValues).run();
  assert.equal(providerPrepareCalls, 2,
    'valid receipt and readback updates should each prepare exactly once');
});


test('public action start claim rejects invalid owner and reservation bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:20:00.000Z';
  const payload = JSON.stringify({
    actionId: 'action-1',
    jobId: 'job-1',
    idempotencyKey: 'idem-1',
    state: 'started',
    startedAt: at,
    usageReservationId: 'reservation-1'
  });
  const valid = [
    'started', at, payload, 'action_submission', 'action-1', 'prepared',
    'job-1', 'action-1', 'reservation-1', 'reservation-1', 'job-1', 'ordinaryComments'
  ];

  for (const bindings of [
    [...valid.slice(0, 4), 'bad\u0000id', ...valid.slice(5)],
    [...valid.slice(0, 6), 'different-job', ...valid.slice(7)],
    [...valid.slice(0, 11), 'unsupportedBucket'],
    [...valid.slice(0, 2), JSON.stringify({ ...JSON.parse(payload), state: 'prepared' }), ...valid.slice(3)],
    [...valid.slice(0, 2), JSON.stringify({ ...JSON.parse(payload), usageReservationId: 'other-reservation' }), ...valid.slice(3)]
  ]) {
    assert.throws(
      () => metered.prepareAdmitted('heartbeat-public-action-submission-start-write', ...bindings),
      /d1-query-bindings-not-admitted:/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid action/job ownership and reservation bindings must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-public-action-submission-start-write', ...valid
  ).run();
  assert.equal(providerPrepareCalls, 1,
    'the valid compare-and-set public-action start claim should prepare exactly once');
});


test('operation-mode versioned updates validate payload, timestamp and version before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return { bind() { return this; }, async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; } };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const payload = JSON.stringify({
    mode: 'offline',
    stopReason: 'allowance-exhausted',
    resource: 'Cloudflare D1 daily row-read allowance',
    version: 2
  });
  const invalidAttempts = [
    () => metered.prepareAdmitted('heartbeat-operation-mode-versioned-update-write', '[]', '2026-12-30T19:00:00.000Z', 1),
    () => metered.prepareAdmitted('heartbeat-operation-mode-versioned-update-write', payload, 'not-a-time', 1),
    () => metered.prepareAdmitted('heartbeat-operation-mode-versioned-update-write', payload, '2026-12-30T19:00:00.000Z', -1),
    () => metered.prepareAdmitted('heartbeat-operation-mode-versioned-update-write', payload, '2026-12-30T19:00:00.000Z', 1.5)
  ];
  invalidAttempts.forEach((attempt, index) => {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u,
      `invalid operation-mode update case ${index + 1} must be denied before provider prepare`);
  });
  assert.equal(providerPrepareCalls, 0,
    'invalid operation-mode update bindings must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-operation-mode-versioned-update-write',
    payload, '2026-12-30T19:00:00.000Z', 1
  ).run();
  assert.equal(providerPrepareCalls, 1,
    'the valid compare-and-set update should prepare exactly once');
});

test('open-job candidate query validates fixed recovery reasons and result limit before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return { bind() { return this; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const valid = [...RECOVERABLE_HELD_JOB_REASONS, 200];

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-open-jobs-read',
      ...valid.map((value, index) => index === 0 ? 'unknown-recovery-reason' : value)),
    () => metered.prepareAdmitted('heartbeat-open-jobs-read',
      ...RECOVERABLE_HELD_JOB_REASONS, 0),
    () => metered.prepareAdmitted('heartbeat-open-jobs-read',
      ...RECOVERABLE_HELD_JOB_REASONS, 2001),
    () => metered.prepareAdmitted('heartbeat-open-jobs-read',
      ...RECOVERABLE_HELD_JOB_REASONS, 1.5)
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:heartbeat-open-jobs-read/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'unknown recovery reasons and invalid limits must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-open-jobs-read', ...valid).all();
  assert.equal(providerPrepareCalls, 1,
    'the valid fixed candidate query should prepare exactly once');
});


test('public action submission start claim rejects invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:00:00.000Z';
  const payload = JSON.stringify({
    state: 'started', actionId: 'action-1', jobId: 'job-1',
    startedAt: at, usageReservationId: null
  });
  const valid = [
    'started', at, payload, 'action_submission', 'action-1', 'prepared',
    'job-1', 'action-1', null, null, 'job-1', null
  ];

  const invalidAttempts = [
    ['wrong target state', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 0 ? 'completed' : value)
    )],
    ['invalid timestamp', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 1 ? 'not-a-time' : value)
    )],
    ['payload identity mismatch', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 2 ? JSON.stringify({ state: 'started', actionId: 'wrong', jobId: 'job-1', startedAt: at }) : value)
    )],
    ['wrong record type', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 3 ? 'job' : value)
    )],
    ['invalid action ID', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 4 ? 'bad' + String.fromCharCode(0) + 'id' : value)
    )],
    ['wrong prior state', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 5 ? 'queued' : value)
    )],
    ['reservation and bucket mismatch', () => metered.prepareAdmitted(
      'heartbeat-public-action-submission-start-write',
      ...valid.map((value,index) => index === 8 ? 'reservation-1' : value)
    )]
  ];
  for (const [label, attempt] of invalidAttempts) {
    assert.throws(attempt,
      /d1-query-bindings-not-admitted:heartbeat-public-action-submission-start-write/u,
      label);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid action submission start claims must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-public-action-submission-start-write', ...valid).run();
  assert.equal(providerPrepareCalls, 1,
    'the valid single-writer start claim should prepare exactly once');
});


test('usage-ledger aggregate reads reject invalid day and bucket bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  for (const attempt of [
    () => metered.prepareAdmitted('heartbeat-budget-snapshots-read', '2026-02-30', '2026-02-30'),
    () => metered.prepareAdmitted('heartbeat-budget-snapshots-no-legacy-read', '2026-02-30'),
    () => metered.prepareAdmitted('heartbeat-budget-snapshot-read', '2026-02-28', 'bad bucket', '2026-02-28'),
    () => metered.prepareAdmitted('heartbeat-budget-snapshot-no-legacy-read', '2026-02-28', 'bad bucket'),
    () => metered.prepareAdmitted('heartbeat-ai-usage-report-read', '2026-02-30')
  ]) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid aggregate-read day and bucket bindings must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-budget-snapshots-read', '2026-02-28', '2026-02-28').all();
  await metered.prepareAdmitted('heartbeat-budget-snapshots-no-legacy-read', '2026-02-28').all();
  await metered.prepareAdmitted('heartbeat-budget-snapshot-read', '2026-02-28', 'aiCommunityWriting', '2026-02-28').all();
  await metered.prepareAdmitted('heartbeat-budget-snapshot-no-legacy-read', '2026-02-28', 'aiNeurons').all();
  await metered.prepareAdmitted('heartbeat-ai-usage-report-read', '2026-02-28').all();
  assert.equal(providerPrepareCalls, 5,
    'each valid usage-ledger aggregate variant should prepare exactly once');
});


test('shared comment-reply budget snapshot validates all UTC-day bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return { bind() { return this; }, async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; } };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const day = '2026-12-30';

  for (const values of [
    ['not-a-day', day, day, day],
    [day, '2026-12-29', day, day],
    [day, day, day, '2026-12-31'],
    ['2026-02-30', '2026-02-30', '2026-02-30', '2026-02-30']
  ]) {
    assert.throws(
      () => metered.prepareAdmitted('heartbeat-shared-comment-reply-budget-snapshot-read', ...values),
      /d1-query-bindings-not-admitted:heartbeat-shared-comment-reply-budget-snapshot-read/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid and mismatched UTC-day bindings must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-shared-comment-reply-budget-snapshot-read', day, day, day, day
  ).all();
  assert.equal(providerPrepareCalls, 1,
    'the valid four-binding aggregate read should prepare exactly once');
});


test('heartbeat event batch readback rejects malformed ID arrays before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });

  for (const ids of [
    'not-json',
    JSON.stringify(['bad' + String.fromCharCode(0) + 'id']),
    JSON.stringify(Array.from({ length: 91 }, (_, index) => `event-${index}`))
  ]) {
    assert.throws(
      () => metered.prepareAdmitted('heartbeat-events-by-ids-read', ids),
      /d1-query-bindings-not-admitted:heartbeat-events-by-ids-read/u
    );
  }
  assert.equal(providerPrepareCalls, 0,
    'malformed, unsafe and oversized event ID arrays must be rejected before provider prepare');

  await metered.prepareAdmitted(
    'heartbeat-events-by-ids-read', JSON.stringify(['event-1', 'event-2'])
  ).all();
  assert.equal(providerPrepareCalls, 1,
    'a valid bounded event ID array should prepare exactly once');
});


test('due-job selector query variants reject invalid bindings before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async all() { return { results: [], meta: { rows_read: 0, rows_written: 0 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:00:00.000Z';
  const common = [
    ...READBACK_RECOVERY_HELD_JOB_REASONS,
    at, at, at, at, at,
    ...RECOVERABLE_HELD_JOB_REASONS
  ];
  const fresh = [...common, 200];
  const priorityRecovery = [...common, 2, 200];

  const invalidAttempts = [
    ['fresh query readback reason', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-fresh-read',
      ...fresh.map((value,index) => index === 0 ? 'unknown-readback-reason' : value)
    )],
    ['fresh query timestamp', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-fresh-read',
      ...fresh.map((value,index) => index === READBACK_RECOVERY_HELD_JOB_REASONS.length ? 'not-a-time' : value)
    )],
    ['fresh query recovery reason', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-fresh-read',
      ...fresh.map((value,index) => index === READBACK_RECOVERY_HELD_JOB_REASONS.length + 5 ? 'unknown-recovery-reason' : value)
    )],
    ['fresh query limit', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-fresh-read', ...common, 0
    )],
    ['recovery query limit', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-recovery-read', ...common, 501
    )],
    ['priority recovery boundary', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-higher-priority-recovery-read',
      ...common, 1, 200
    )],
    ['priority recovery limit', () => metered.prepareAdmitted(
      'heartbeat-due-jobs-higher-priority-recovery-read',
      ...common, 2, 501
    )]
  ];
  for (const [label, attempt] of invalidAttempts) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:/u, label);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid due-job selector bindings must be rejected before provider prepare');

  await metered.prepareAdmitted('heartbeat-due-jobs-fresh-read', ...fresh).all();
  await metered.prepareAdmitted('heartbeat-due-jobs-recovery-read', ...fresh).all();
  await metered.prepareAdmitted(
    'heartbeat-due-jobs-higher-priority-recovery-read', ...priorityRecovery
  ).all();
  assert.equal(providerPrepareCalls, 3,
    'all three valid due-job selector shapes should prepare exactly once');
});


test('usage reservation insert catalogue admits bounded chain and guard variants only', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const day = '2026-12-30';
  const at = day + 'T19:23:00.000Z';
  const makeValues = (depth, legacy, shared) => {
    const chain = shared
      ? ['ordinaryComments', 'commentReplyAttempts', 'sharedRoot'].slice(0, depth)
      : Array.from({ length: depth }, (_, index) => `bucket${index + 1}`);
    if (shared && depth === 1) chain[0] = 'commentReplyAttempts';
    if (shared && depth === 2) chain[1] = 'commentReplyAttempts';
    const capArgs = chain.flatMap((name, index) => [name, 100 - index * 10]);
    return [
      'usage-test-' + depth + '-' + Number(legacy) + '-' + Number(shared),
      chain[0], JSON.stringify(chain), 2, 'job-test', day, at, at,
      ...capArgs, day, ...(legacy ? [day] : []), 2,
      ...(shared ? [day, day, day, day, 2, 50] : [])
    ];
  };

  for (let depth = 1; depth <= 3; depth += 1) {
    for (const legacy of [false, true]) {
      for (const shared of [false, true]) {
        const queryId = `heartbeat-usage-reservation-insert-${depth}-${Number(legacy)}-${Number(shared)}`;
        const values = makeValues(depth, legacy, shared);
        await metered.prepareAdmitted(queryId, ...values).run();
      }
    }
  }
  assert.equal(providerPrepareCalls, 12,
    'all twelve bounded usage reservation insert variants should prepare exactly once');

  const invalid = makeValues(2, false, true);
  invalid[2] = JSON.stringify({ not: 'a chain' });
  assert.throws(
    () => metered.prepareAdmitted('heartbeat-usage-reservation-insert-2-0-1', ...invalid),
    /d1-query-bindings-not-admitted:heartbeat-usage-reservation-insert-2-0-1/u
  );
  assert.equal(providerPrepareCalls, 12,
    'an invalid usage chain must be rejected before provider prepare');
});


test('heartbeat event bulk insert rejects malformed JSON, IDs, timestamps and payload identity before provider prepare', async () => {
  let providerPrepareCalls = 0;
  const provider = {
    prepare() {
      providerPrepareCalls += 1;
      return {
        bind() { return this; },
        async run() { return { meta: { changes: 1, rows_read: 0, rows_written: 1 } }; }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const at = '2026-12-30T19:00:00.000Z';
  const makeEvent = (id = 'event-1', heartbeatId = 'heartbeat-1', eventAt = at) => ({
    id, heartbeatId, at: eventAt,
    payloadJson: JSON.stringify({ id, heartbeatId, at: eventAt, type: 'test' })
  });
  const valid = JSON.stringify([makeEvent()]);
  const invalidId = JSON.stringify([makeEvent('bad' + String.fromCharCode(0) + 'id')]);
  const invalidTimestamp = JSON.stringify([makeEvent('event-1', 'heartbeat-1', 'not-a-time')]);
  const mismatchedPayload = JSON.stringify([{
    ...makeEvent(),
    payloadJson: JSON.stringify({ id: 'wrong-id', heartbeatId: 'heartbeat-1', at, type: 'test' })
  }]);
  const tooMany = JSON.stringify(Array.from({ length: 19 }, (_, index) => makeEvent(`event-${index}`)));

  const invalidAttempts = [
    ['malformed JSON', () => metered.prepareAdmitted('heartbeat-events-bulk-insert', 'not-json')],
    ['NUL event ID', () => metered.prepareAdmitted('heartbeat-events-bulk-insert', invalidId)],
    ['invalid timestamp', () => metered.prepareAdmitted('heartbeat-events-bulk-insert', invalidTimestamp)],
    ['payload identity mismatch', () => metered.prepareAdmitted('heartbeat-events-bulk-insert', mismatchedPayload)],
    ['event batch over 18', () => metered.prepareAdmitted('heartbeat-events-bulk-insert', tooMany)]
  ];
  for (const [label, attempt] of invalidAttempts) {
    assert.throws(attempt, /d1-query-bindings-not-admitted:heartbeat-events-bulk-insert/u, label);
  }
  assert.equal(providerPrepareCalls, 0,
    'invalid heartbeat event batches must be rejected before provider prepare');

  const fixedSql = `INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        SELECT 'heartbeat_event',
          json_extract(value,'$.id'),
          json_extract(value,'$.heartbeatId'),
          json_extract(value,'$.at'),
          json_extract(value,'$.at'),
          json_extract(value,'$.payloadJson')
        FROM json_each(?)
        WHERE 1=1
        ON CONFLICT(record_type,record_id) DO NOTHING`;
  assert.throws(
    () => metered.prepare(fixedSql + ' ').bind(valid),
    /d1-sql-not-admitted/u,
    'altered heartbeat event SQL must be rejected before provider prepare'
  );
  assert.equal(providerPrepareCalls, 0);

  await metered.prepare(fixedSql).bind(valid).run();
  await metered.prepareAdmitted('heartbeat-events-bulk-insert', valid).run();
  assert.equal(providerPrepareCalls, 2,
    'the exact fixed SQL and admitted-ID entry points should each prepare exactly once');
});


test('ordinary metered prepare admits only the exact heartbeat event bulk SQL shape', async () => {
  let providerPrepareCalls = 0;
  let providerRunCalls = 0;
  const provider = {
    prepare(sql) {
      providerPrepareCalls += 1;
      assert.match(sql, /FROM json_each\(\?\)/u);
      assert.match(sql, /ON CONFLICT\(record_type,record_id\) DO NOTHING/u);
      return {
        bind() { return this; },
        async run() {
          providerRunCalls += 1;
          return { meta: { changes: 1, rows_read: 0, rows_written: 1 } };
        }
      };
    }
  };
  const metered = createMeteredD1Database(provider, createTestD1UsageMeter(), {
    queryCatalogue: createD1HeartbeatReservationQueryCatalogue()
  });
  const sql = `INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        SELECT 'heartbeat_event',
          json_extract(value,'$.id'),
          json_extract(value,'$.heartbeatId'),
          json_extract(value,'$.at'),
          json_extract(value,'$.at'),
          json_extract(value,'$.payloadJson')
        FROM json_each(?)
        WHERE 1=1
        ON CONFLICT(record_type,record_id) DO NOTHING`;
  const at = '2026-12-30T19:00:00.000Z';
  const payload = JSON.stringify([{
    id: 'event-ordinary-prepare',
    heartbeatId: 'heartbeat-ordinary-prepare',
    at,
    payloadJson: JSON.stringify({
      id: 'event-ordinary-prepare',
      heartbeatId: 'heartbeat-ordinary-prepare',
      at,
      type: 'test'
    })
  }]);

  await metered.prepare(sql).bind(payload).run();
  assert.equal(providerPrepareCalls, 1);
  assert.equal(providerRunCalls, 1);

  assert.throws(
    () => metered.prepare(sql.replace('WHERE 1=1', 'WHERE 1=0')).bind(payload),
    /d1-sql-not-admitted/u
  );
  assert.equal(providerPrepareCalls, 1,
    'an altered SQL shape must be rejected before provider prepare');
});


test('bounded public-action usage owner candidates include exact chains for both comment buckets', async () => {
  const f = fixture();
  const insert = f.db.prepare(`INSERT INTO rusty_usage_reservations
    (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at,usage_source)
    VALUES (?,?,?,?,NULL,?,?,?,?,?,NULL)`);
  await insert.bind(
    'ordinary-usage-owner-1', 'ordinaryComments',
    JSON.stringify(['ordinaryComments', 'commentReplyAttempts']), 64,
    'ordinary-comment-job-1', '2026-12-31', 'pending',
    '2026-12-31T23:50:00.000Z', '2026-12-31T23:50:00.000Z'
  ).run();
  await insert.bind(
    'notification-usage-owner-1', 'notificationReplies',
    JSON.stringify(['notificationReplies', 'commentReplyAttempts']), 96,
    'notification-reply-job-1', '2026-12-31', 'unknown',
    '2026-12-31T23:55:00.000Z', '2027-01-01T00:05:00.000Z'
  ).run();
  const inserted = f.db.database.prepare("SELECT COUNT(*) AS count FROM rusty_usage_reservations WHERE id IN ('ordinary-usage-owner-1','notification-usage-owner-1')").get();
  assert.equal(Number(inserted.count), 2, 'both in-memory usage reservations must be inserted before the bounded query');
  const rows = await f.repository.listUnresolvedPublicActionUsageReservationOwnerCandidates();
  assert.equal(rows.length, 2, JSON.stringify(rows));
  assert.deepEqual(rows.map(row => ({
    id: row.id,
    bucket: row.bucket,
    chain: JSON.parse(row.chain_json),
    status: row.status,
    jobId: row.job_id,
    ownerState: row.owner_state
  })), [
    {
      id: 'ordinary-usage-owner-1',
      bucket: 'ordinaryComments',
      chain: ['ordinaryComments', 'commentReplyAttempts'],
      status: 'pending',
      jobId: 'ordinary-comment-job-1',
      ownerState: null
    },
    {
      id: 'notification-usage-owner-1',
      bucket: 'notificationReplies',
      chain: ['notificationReplies', 'commentReplyAttempts'],
      status: 'unknown',
      jobId: 'notification-reply-job-1',
      ownerState: null
    }
  ]);
});

test('repository preparation and prepared-to-started APIs obey the one-way authority fence fixture', async () => {
  const f = fixture();
  f.db.database.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));

  const owner = job('fenced-submission-owner', 'notification-reply', 1);
  await f.repository.saveJob(owner);
  await f.repository.updateJob({ ...owner, state: 'running' });
  const intent = {
    id: 'fenced-submission-action',
    idempotencyKey: owner.idempotencyKey,
    kind: 'notification-reply',
    sourceId: owner.sourceId,
    payload: { postId: owner.sourceId, parentCommentId: 'parent-fence', text: 'A fenced reply.' }
  };
  await f.repository.savePublicActionIntent(intent, owner.id, 1);
  const reservation = await f.repository.reserveUsage(
    'notificationReplies', 1, owner.id, '2026-12-07T12:00:00.000Z'
  );
  assert.equal(reservation.ok, true);
  const prepared = await f.repository.savePublicActionPreparation(
    intent.id, '2026-12-07T12:00:00.000Z', reservation.reservation.id
  );
  assert.equal(prepared.status, 'prepared');

  f.db.database.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).run('generation-repository-test', '2026-12-07T12:00:01.000Z');

  await assert.rejects(
    f.repository.beginPublicActionSubmission(
      intent.id, '2026-12-07T12:00:02.000Z', reservation.reservation.id
    ),
    /rusty-public-action-(?:authority-fenced|submission-transition-protected)/u
  );

  const afterFenceOwner = job('fenced-new-preparation-owner', 'notification-reply', 1);
  await f.repository.saveJob(afterFenceOwner);
  // The generic job-start fence blocks queued→running before preparation can
  // be bypassed by a legacy sender; leave the owner queued for this insert test.
  const afterFenceIntent = {
    id: 'fenced-new-preparation-action',
    idempotencyKey: afterFenceOwner.idempotencyKey,
    kind: 'notification-reply',
    sourceId: afterFenceOwner.sourceId,
    payload: { postId: afterFenceOwner.sourceId, parentCommentId: 'parent-fence', text: 'Must remain unprepared.' }
  };
  await f.repository.savePublicActionIntent(afterFenceIntent, afterFenceOwner.id, 1);
  const afterFenceReservation = await f.repository.reserveUsage(
    'notificationReplies', 1, afterFenceOwner.id, '2026-12-07T12:00:02.000Z'
  );
  assert.equal(afterFenceReservation.ok, true);
  await assert.rejects(
    f.repository.savePublicActionPreparation(
      afterFenceIntent.id, '2026-12-07T12:00:02.000Z', afterFenceReservation.reservation.id
    ),
    /rusty-public-action-authority-fenced/u
  );

  assert.equal((await f.repository.getPublicActionSubmission(intent.id))?.state, 'prepared');
  assert.equal(await f.repository.getPublicActionSubmission(afterFenceIntent.id), null);
});

test('actual D1 repository fence stops marker-backed community executor before direct POST', async () => {
  const f = fixture();
  const now = '2027-01-02T00:03:00.000Z';
  f.setNow(now);
  const owner = createJob({
    id: 'legacy-community-fenced-owner',
    idempotencyKey: 'legacy-community-fenced-owner-key',
    priority: 2,
    state: 'queued',
    reason: 'fresh thread participation',
    kind: 'thread-participation',
    sourceId: 'legacy-community-fenced-thread',
    payload: {
      threadId: 'legacy-community-fenced-thread',
      sourceCreatedAt: '2027-01-02T00:02:00.000Z',
      commentText: 'This must be stopped by the actual D1 fence.',
      commentDraftEditorialReview: {
        passed: true,
        tier: 'bronze',
        total: 6,
        scores: { originality: 1, specificity: 2, personality: 0, readerValue: 2, witAndEdge: 1 }
      },
      threadTitle: 'Legacy fence test',
      submolt: 'technology',
      threadAuthorId: 'legacy-fence-author',
      threadAuthorName: 'LegacyFenceAuthor'
    },
    scheduledAt: now,
    createdAt: now
  });
  const communityReservationKey = owner.idempotencyKey + ':community:' + now.slice(0, 10) + ':first-attempt';
  const attemptIntentId = owner.id + ':community:1';
  const markerBackedOwner = createJob({
    ...owner,
    payload: {
      ...owner.payload,
      communityReservationKey,
      communityActionIntentId: attemptIntentId,
      communityAttemptNumber: 1
    }
  });
  await f.repository.saveJob(markerBackedOwner);
  const intent = createPublicActionIntent({
    id: attemptIntentId,
    idempotencyKey: communityReservationKey,
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: owner.createdAt,
    workProfile: 'a'
  });
  assert.ok(await f.repository.savePublicActionIntent(intent, owner.id, 1));
  f.db.database.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  await f.db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('legacy-community-cutover', now).run();

  let submissions = 0;
  const result = await executeCommunityActionJob({
    job: markerBackedOwner,
    now,
    storage: f.repository,
    communityActions: {
      async submit() { submissions += 1; return { accepted: true }; },
      async readback() { throw new Error('readback must not follow a fenced new send'); }
    },
    jobs: [markerBackedOwner],
    workProfile: 'a'
  });
  assert.equal(result.status, 'held');
  assert.equal(result.job.reason, 'public-action-authority-fenced');
  assert.equal(result.publicWrites, 0);
  assert.equal(submissions, 0);
  const savedSubmission = await f.repository.getPublicActionSubmission(attemptIntentId);
  assert.equal(savedSubmission, null, 'fenced preparation must not create a marker or reach the external POST');
});



test('actual D1 repository fence stops follow-agent executor before direct POST', async () => {
  const f = fixture();
  const now = '2027-01-02T00:03:00.000Z';
  f.setNow(now);
  const owner = createJob({
    id: 'legacy-follow-fenced-owner',
    idempotencyKey: 'legacy-follow-fenced-owner-key',
    priority: 6,
    state: 'queued',
    reason: 'selective follow after repeated relevant posts',
    kind: 'follow-agent',
    sourceId: 'legacy-follow-fenced-agent',
    payload: {
      agentId: 'legacy-follow-fenced-agent',
      agentName: 'LegacyFollowFence',
      eligibilityObservedAt: now,
      evidencePostIds: ['follow-evidence-1', 'follow-evidence-2', 'follow-evidence-3'],
      evidenceDays: ['2027-01-01', '2027-01-02'],
      relevanceScore: 12,
      budgetClass: 'follow-action'
    },
    scheduledAt: now,
    createdAt: now
  });
  const communityReservationKey = owner.idempotencyKey + ':community:' + now.slice(0, 10) + ':first-attempt';
  const attemptIntentId = owner.id + ':community:1';
  const markerBackedOwner = createJob({
    ...owner,
    payload: {
      ...owner.payload,
      communityReservationKey,
      communityActionIntentId: attemptIntentId,
      communityAttemptNumber: 1
    }
  });
  await f.repository.saveJob(markerBackedOwner);
  const intent = createPublicActionIntent({
    id: attemptIntentId,
    idempotencyKey: communityReservationKey,
    kind: owner.kind,
    sourceId: owner.sourceId,
    payload: owner.payload,
    createdAt: owner.createdAt,
    workProfile: 'a'
  });
  assert.ok(await f.repository.savePublicActionIntent(intent, owner.id, 1));
  f.db.database.exec(readFileSync(new URL('../../docs/evidence/proposed-0014_public_action_authority_fence.sql', import.meta.url), 'utf8'));
  await f.db.prepare(
    'INSERT INTO rusty_public_action_authority_fence(fence_id,generation,activated_at) VALUES(1,?,?)'
  ).bind('legacy-follow-cutover', now).run();

  let submissions = 0;
  const result = await executeCommunityActionJob({
    job: markerBackedOwner,
    now,
    storage: f.repository,
    communityActions: {
      async submit() { submissions += 1; return { accepted: true }; },
      async readback() { throw new Error('readback must not follow a fenced new follow'); }
    },
    jobs: [markerBackedOwner],
    workProfile: 'a'
  });
  assert.equal(result.status, 'held');
  assert.equal(result.job.reason, 'public-action-authority-fenced');
  assert.equal(result.publicWrites, 0);
  assert.equal(submissions, 0);
  const savedSubmission = await f.repository.getPublicActionSubmission(attemptIntentId);
  assert.equal(savedSubmission, null, 'fenced preparation must not create a marker or reach the external POST');
});
