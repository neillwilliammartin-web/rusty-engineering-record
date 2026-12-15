import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const migrationFiles = readdirSync(new URL('../../migrations/', import.meta.url))
  .filter((name) => name.endsWith('.sql') && /^[0-9]/.test(name))
  .sort();

function runMigrations(database) {
  for (const name of migrationFiles) {
    const sql = readFileSync(new URL('../../migrations/' + name, import.meta.url), 'utf8');
    database.exec(sql);
  }
}

function seedQueryPlanData(database) {
  const runtimeInsert = database.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type, record_id, idempotency_key, parent_id, secondary_key, tertiary_key,
       attempt_number, state, priority, scheduled_at, next_attempt_at, day_utc, bucket,
       amount, created_at, updated_at, payload_json)
    VALUES (?, ?, ?, ?, NULL, NULL, NULL, ?, ?, ?, NULL, '2026-12-15', NULL,
       NULL, ?, ?, ?)
  `);
  const jobStates = ['queued', 'deferred', 'held', 'running', 'complete', 'failed'];
  for (let i = 0; i < 12000; i += 1) {
    const createdAt = new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString();
    const group = i % 6;
    const type = [
      'job',
      'notification',
      'notification_comment_page_cursor',
      'heartbeat_event',
      'action_intent',
      'other'
    ][group];
    const state = type === 'job'
      ? jobStates[Math.floor(i / 6) % jobStates.length]
      : type === 'notification'
        ? (i % 2 === 0 ? 'pending' : 'acknowledged')
        : 'saved';
    const payload = JSON.stringify({
      retry: i % 2 === 0,
      heartbeatId: `heartbeat-${i % 32}`,
      ...(type === 'action_intent' ? {
        intent: { kind: ['post', 'ordinary-comment', 'notification-reply', 'thread-participation', 'follow-agent'][i % 5] }
      } : {})
    });
    runtimeInsert.run(
      type,
      `plan-runtime-${i}`,
      type === 'job' ? `plan-job-key-${i}` : null,
      type === 'heartbeat_event' ? `heartbeat-${i % 32}`
        : type === 'action_intent' ? `job-${i % 32}` : null,
      state,
      i % 10,
      createdAt,
      createdAt,
      createdAt,
      payload
    );
  }

  const researchInsert = database.prepare(`
    INSERT INTO rusty_research_records
      (id, kind, lane, subject_id, created_at, updated_at, payload_json)
    VALUES (?, ?, 'public', ?, ?, ?, ?)
  `);
  const researchKinds = [
    'agent-candidate', 'followed-agent', 'rss-item',
    'joined-discussion', 'verification-challenge-learning'
  ];
  for (let i = 0; i < 5000; i += 1) {
    const createdAt = new Date(Date.UTC(2026, 11, 1, 0, i)).toISOString();
    researchInsert.run(
      `plan-research-${i}`,
      researchKinds[i % researchKinds.length],
      `subject-${i % 100}`,
      createdAt,
      createdAt,
      '{}'
    );
  }

  const usageInsert = database.prepare(`
    INSERT INTO rusty_usage_reservations
      (id, bucket, chain_json, estimate, actual, job_id, day_utc, status,
       created_at, updated_at, usage_source)
    VALUES (?, ?, ?, 1, NULL, ?, ?, ?, ?, ?, NULL)
  `);
  const communityInsert = database.prepare(`
    INSERT INTO rusty_community_action_reservations
      (idempotency_key, day_utc, bucket, action_type, amount, status,
       created_at, updated_at, settled_at)
    VALUES (?, ?, ?, ?, 1, ?, ?, ?, NULL)
  `);
  const usageStates = ['pending', 'unknown', 'settled', 'released'];
  const communityStates = ['pending', 'uncertain', 'settled', 'released'];
  const usageBuckets = [
    'aiCommunityComments',
    'aiCommunityCommentRepairs',
    'aiConversationReturns',
    'aiInitialDiscussionComments'
  ];
  for (let i = 0; i < 12000; i += 1) {
    const currentDay = i < 400;
    const dayUtc = currentDay ? '2026-12-15' : '2026-12-14';
    const day = currentDay ? 15 : 14;
    const createdAt = new Date(Date.UTC(2026, 11, day, 0, i)).toISOString();
    usageInsert.run(
      `plan-usage-${i}`,
      currentDay ? usageBuckets[i % usageBuckets.length] : 'ai-writing',
      currentDay ? '[]' : '["aiCommunityWriting"]',
      `plan-job-${i}`,
      dayUtc,
      usageStates[i % usageStates.length],
      createdAt,
      createdAt
    );
    communityInsert.run(
      `plan-job-key-${i * 6}:community:${currentDay ? 'ordinary-comment' : 'follow'}`,
      dayUtc,
      currentDay ? 'ordinary_comment' : 'follow',
      currentDay ? 'thread-participation' : 'follow-agent',
      communityStates[i % communityStates.length],
      createdAt,
      createdAt
    );
  }

  database.exec('ANALYZE');
}

function explainPlan(database, sql) {
  return database.prepare('EXPLAIN QUERY PLAN ' + sql)
    .all()
    .map((row) => String(row.detail ?? ''))
    .join('\n');
}

function assertUsesIndex(database, description, sql, indexName) {
  const plan = explainPlan(database, sql);
  assert.ok(
    plan.includes(indexName),
    `${description} did not use ${indexName}. Query plan:\n${plan}`
  );
}

test('numbered D1 migrations build the complete schema from an empty database', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);

  const columns = database.prepare("PRAGMA table_info('rusty_usage_reservations')")
    .all().map((column) => column.name);
  assert.ok(columns.includes('usage_source'));

  const indexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_usage_reservations'"
  ).all().map((row) => row.name);
  assert.ok(indexes.includes('idx_rusty_usage_day_bucket_status'));
  assert.ok(indexes.includes('idx_rusty_usage_day_status'));
  const runtimeIndexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_runtime_records'"
  ).all().map((row) => row.name);
  assert.ok(runtimeIndexes.includes('idx_rusty_post_slots_day_schedule'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_type_created_id'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_jobs_priority_due'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_idempotency'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_heartbeat_parent_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_action_parent_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_jobs_state_created'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_pending_notifications'));
  assert.ok(runtimeIndexes.includes('idx_rusty_runtime_notification_retry_cursor'));
  assert.ok(indexes.includes('idx_rusty_usage_pending_created'));
  assert.ok(indexes.includes('idx_rusty_usage_day_status'));
  assert.ok(indexes.includes('idx_rusty_usage_day_bucket_status'));
  const communityIndexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_community_action_reservations'"
  ).all().map((row) => row.name);
  assert.ok(communityIndexes.includes('idx_rusty_community_pending_created'));
  const researchIndexes = database.prepare(
    "SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'rusty_research_records'"
  ).all().map((row) => row.name);
  assert.ok(researchIndexes.includes('idx_rusty_research_created_id'));
  assert.ok(researchIndexes.includes('idx_rusty_research_kind_created_id'));
  assert.equal(researchIndexes.includes('idx_rusty_research_kind_created'), false,
    'the longer indexed prefix replaces the older write-amplifying index');
  database.close();
});


test('measured D1 research and heartbeat query plans use their supporting indexes', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);
  seedQueryPlanData(database);

  assertUsesIndex(
    database,
    'Recent research history',
    "SELECT payload_json FROM rusty_research_records ORDER BY created_at DESC, id DESC LIMIT 50",
    'idx_rusty_research_created_id'
  );
  assertUsesIndex(
    database,
    'Kind-filtered research history',
    "SELECT payload_json FROM rusty_research_records WHERE kind='agent-candidate' ORDER BY created_at DESC, id DESC LIMIT 50",
    'idx_rusty_research_kind_created_id'
  );

  assertUsesIndex(
    database,
    'Public action history filtered by allowed intent kind',
    `SELECT intent.payload_json AS intent_payload_json,
            outcome.payload_json AS outcome_payload_json
       FROM rusty_runtime_records AS intent
       LEFT JOIN rusty_runtime_records AS outcome
         ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
       WHERE intent.record_type='action_intent'
         AND json_extract(intent.payload_json,'$.intent.kind') IN
           ('post','ordinary-comment','notification-reply','thread-participation','follow-agent','comment','follow')
       ORDER BY intent.created_at DESC,intent.record_id DESC LIMIT 50`,
    'idx_rusty_runtime_type_created_id'
  );
  assertUsesIndex(
    database,
    'Open heartbeat jobs',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='job' AND state IN ('queued','deferred') ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_jobs_priority_due'
  );

  const recoverableReasons = [
    'reused-reservation-readback-unavailable-or-not-authoritative',
    'reused-reservation-not-visible-after-accepted-or-unknown-transport',
    'community-action-budget-transition-not-confirmed',
    'community-action-outcome-save-not-confirmed',
    'conversation-record-save-not-confirmed',
    'community-action-recovery-could-not-be-confirmed',
    'public-action-outcome-uncertain',
    'public-action-intent-conflict',
    'public-readback-unavailable',
    'public-readback-not-confirmed'
  ].map(reason => "'" + reason + "'").join(',');
  const actualOpenJobsQuery = `SELECT job.payload_json FROM rusty_runtime_records AS job
    WHERE job.record_type='job' AND (
      job.state IN ('queued','deferred')
      OR (
        job.state='held'
        AND json_extract(job.payload_json,'$.reason')='public-action-intent-conflict'
        AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply')
        AND EXISTS (
          SELECT 1 FROM rusty_runtime_records AS intent
          WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id
          AND (
            NOT EXISTS (
              SELECT 1 FROM rusty_runtime_records AS outcome
              WHERE outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
            )
            OR EXISTS (
              SELECT 1 FROM rusty_runtime_records AS outcome
              WHERE outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
                AND json_extract(outcome.payload_json,'$.resolution.state')='uncertain'
                AND json_extract(outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
            )
          )
        )
      )
    )
    ORDER BY job.priority ASC,
      CASE
        WHEN EXISTS (
          SELECT 1 FROM rusty_runtime_records AS intent
          WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id
        ) THEN 1
        WHEN json_extract(job.payload_json,'$.reason')='retrying-readback-only-recovery' THEN 1
        WHEN json_extract(job.payload_json,'$.reason') IN (${recoverableReasons}) THEN 1
        ELSE 0
      END ASC,
      COALESCE(job.scheduled_at,job.created_at) ASC,job.record_id ASC LIMIT 50`;
  assertUsesIndex(
    database,
    'Actual open-job query used by each heartbeat',
    actualOpenJobsQuery,
    'idx_rusty_runtime_jobs_priority_due'
  );
  assertUsesIndex(
    database,
    'Recoverable held jobs used by each heartbeat',
    `SELECT job.payload_json FROM rusty_runtime_records AS job
      WHERE job.record_type='job' AND job.state='held'
        AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply','follow-agent','thread-participation')
        AND json_extract(job.payload_json,'$.reason') IN (${recoverableReasons})
      ORDER BY job.priority ASC,COALESCE(job.scheduled_at,job.created_at) ASC,job.record_id ASC LIMIT 200`,
    'idx_rusty_runtime_jobs_priority_due'
  );
  assertUsesIndex(
    database,
    'Running jobs for stale-run inspection',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='job' AND state='running' ORDER BY created_at ASC,record_id ASC LIMIT 2000",
    'idx_rusty_runtime_jobs_state_created'
  );
  assertUsesIndex(
    database,
    'Heartbeat events for one parent heartbeat',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='heartbeat_event' AND parent_id='heartbeat-1' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_heartbeat_parent_created'
  );
  assertUsesIndex(
    database,
    'Action intents for one parent job',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='action_intent' AND parent_id='job-1' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_action_parent_created'
  );
  assertUsesIndex(
    database,
    'Pending notifications',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='notification' AND state='pending' ORDER BY created_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_pending_notifications'
  );

  assertUsesIndex(
    database,
    'Pending notifications with linked reply jobs',
    `SELECT notification.payload_json AS notification_payload_json,
            reply_job.payload_json AS linked_reply_job_payload_json
       FROM rusty_runtime_records AS notification
       LEFT JOIN rusty_runtime_records AS reply_job
         ON reply_job.record_type='job'
        AND reply_job.record_id=json_extract(notification.payload_json,'$.replyJobId')
       WHERE notification.record_type='notification' AND notification.state='pending'
       ORDER BY notification.created_at ASC,notification.record_id ASC LIMIT 500`,
    'idx_rusty_runtime_pending_notifications'
  );
  assertUsesIndex(
    database,
    'Retryable notification cursors',
    "SELECT payload_json FROM rusty_runtime_records WHERE record_type='notification_comment_page_cursor' AND json_extract(payload_json,'$.retry')=1 ORDER BY updated_at ASC,record_id ASC LIMIT 50",
    'idx_rusty_runtime_notification_retry_cursor'
  );
  assertUsesIndex(
    database,
    'Pending or unknown AI usage reservations',
    "SELECT id FROM rusty_usage_reservations WHERE status IN ('pending','unknown') ORDER BY created_at ASC,id ASC LIMIT 50",
    'idx_rusty_usage_pending_created'
  );
  assertUsesIndex(
    database,
    'Pending or uncertain community reservations',
    "SELECT idempotency_key FROM rusty_community_action_reservations WHERE status IN ('pending','uncertain') ORDER BY created_at ASC,idempotency_key ASC LIMIT 50",
    'idx_rusty_community_pending_created'
  );
  assertUsesIndex(
    database,
    'Daily AI usage reservation aggregation',
    `SELECT json_each.value AS bucket,status,
            SUM(CASE WHEN status='settled' THEN actual
              WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS amount
       FROM rusty_usage_reservations,json_each(chain_json)
       WHERE day_utc='2026-12-15'
       GROUP BY json_each.value,status`,
    'idx_rusty_usage_day_status'
  );
  assertUsesIndex(
    database,
    'Legacy AI community usage lookup',
    `SELECT id FROM rusty_usage_reservations
       WHERE day_utc='2026-12-15'
         AND bucket IN ('aiCommunityComments','aiCommunityCommentRepairs',
           'aiConversationReturns','aiInitialDiscussionComments')`,
    'idx_rusty_usage_day_bucket_status'
  );
  assertUsesIndex(
    database,
    'Shared ordinary-comment daily budget',
    `SELECT SUM(amount) FROM rusty_community_action_reservations
       WHERE day_utc='2026-12-15' AND bucket='ordinary_comment'
         AND status IN ('pending','uncertain','settled')`,
    'idx_rusty_community_budget_day_bucket_status'
  );

  const communityOwnerLookup = `SELECT r.idempotency_key,j.record_id AS owner_job_id
    FROM rusty_community_action_reservations r
    LEFT JOIN rusty_runtime_records j
      ON j.record_type='job'
     AND instr(r.idempotency_key, ':community:') > 0
     AND j.idempotency_key=substr(r.idempotency_key,1,instr(r.idempotency_key,':community:')-1)
    WHERE r.status IN ('pending','uncertain')
    ORDER BY r.created_at ASC,r.idempotency_key ASC`;
  assertUsesIndex(
    database,
    'Community reservation owner lookup',
    communityOwnerLookup,
    'idx_rusty_community_pending_created'
  );
  assertUsesIndex(
    database,
    'Community reservation job owner join',
    communityOwnerLookup,
    'idx_rusty_runtime_idempotency'
  );

  database.close();
});

test('numbered D1 migrations are safe when the live usage_source column already exists', () => {
  const database = new DatabaseSync(':memory:');
  database.exec(`
    CREATE TABLE rusty_usage_reservations (
      id TEXT PRIMARY KEY,
      bucket TEXT NOT NULL,
      chain_json TEXT NOT NULL,
      estimate REAL NOT NULL CHECK (estimate > 0),
      actual REAL,
      job_id TEXT NOT NULL,
      day_utc TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'unknown', 'settled', 'released')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      usage_source TEXT CHECK (usage_source IS NULL OR usage_source IN ('measured', 'estimated'))
    );
  `);

  assert.doesNotThrow(() => runMigrations(database));
  const columns = database.prepare("PRAGMA table_info('rusty_usage_reservations')")
    .all().map((column) => column.name);
  assert.equal(columns.filter((column) => column === 'usage_source').length, 1);
  database.close();
});


test('error classification migration annotates historical faults without changing their identity or normal holds', () => {
  const database = new DatabaseSync(':memory:');
  runMigrations(database);
  const insert = database.prepare(`
    INSERT INTO rusty_runtime_records
      (record_type, record_id, parent_id, created_at, updated_at, payload_json)
    VALUES ('heartbeat_event', ?, 'hb-migration', '2026-12-14T19:45:00.000Z',
      '2026-12-14T19:45:00.000Z', ?)
  `);
  insert.run('old-inbox-error', JSON.stringify({
    id: 'old-inbox-error', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:00.000Z',
    type: 'notification-inbox-unavailable', description: 'Inbox unavailable.',
    details: { reason: 'CONNECTION_FAILED', errorCode: 'CONNECTION_FAILED', retryAttempts: 3 }
  }));
  insert.run('old-geo-block', JSON.stringify({
    id: 'old-geo-block', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:01.000Z',
    type: 'notification-inbox-unavailable', description: 'Access refused.',
    details: { reason: 'FORBIDDEN', errorCode: 'FORBIDDEN', errorStatus: 403, failureCategory: 'geo_blocked' }
  }));
  insert.run('old-profile-network-error', JSON.stringify({
    id: 'old-profile-network-error', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:03.000Z',
    type: 'profile-check-unavailable', description: 'Profile check unavailable.',
    details: { reason: 'public-profile-check-failed', errorCode: 'CONNECTION_FAILED', failureCategory: 'network' }
  }));
  insert.run('old-safe-hold', JSON.stringify({
    id: 'old-safe-hold', heartbeatId: 'hb-migration', at: '2026-12-14T19:45:02.000Z',
    type: 'public-action-held', description: 'Held pending readback.',
    details: { reason: 'public-readback-unavailable' }
  }));

  const migration = readFileSync(new URL('../../migrations/0006_error_event_classifications.sql', import.meta.url), 'utf8');
  database.exec(migration);
  database.exec(migration);

  const inbox = JSON.parse(database.prepare(
    "SELECT payload_json FROM rusty_runtime_records WHERE record_id='old-inbox-error'"
  ).get().payload_json);
  assert.equal(inbox.id, 'old-inbox-error');
  assert.equal(inbox.description, 'Inbox unavailable.');
  assert.equal(inbox.details.errorCode, 'CONNECTION_FAILED');
  assert.equal(inbox.details.error, undefined);
  assert.equal(inbox.details.retryAttempts, 3);

  const inboxClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-inbox-error'"
  ).get();
  assert.equal(inboxClassification.error_code, 'RST-NET-001');
  assert.equal(inboxClassification.source_error_code, 'CONNECTION_FAILED');
  assert.match(inboxClassification.error_description, /could not connect to Moltbook/);

  const blockedClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-geo-block'"
  ).get();
  assert.equal(blockedClassification.error_code, 'RST-PLAT-001');
  assert.match(blockedClassification.error_description, /did not try to bypass/);

  const profileClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-profile-network-error'"
  ).get();
  assert.equal(profileClassification.error_code, 'RST-PUB-002');
  assert.match(profileClassification.error_description, /verify the public profile/);

  const heldClassification = database.prepare(
    "SELECT * FROM rusty_error_classifications WHERE event_record_id='old-safe-hold'"
  ).get();
  assert.equal(heldClassification, undefined);
  database.close();
});
