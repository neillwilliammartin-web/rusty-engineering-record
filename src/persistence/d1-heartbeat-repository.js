import { createD1CommunityActionBudgetRepository } from '../research/d1-community-action-budget.js';
import { createD1ResearchQueryCatalogueEntries } from '../research/d1-research-repository.js';
import { createPublicActionSubmissionReceipt } from '../domain/public-action-submission.js';
import { REPOSITORY_METHODS, assertRepositoryContract } from '../ports/repository.js';
import { isD1DailyResourceLimitError } from './d1-resource-errors.js';
import { AI_DAILY_INVOCATION_LIMIT } from '../domain/ai-invocation-limits.js';
import { createD1QueryCatalogue } from './d1-usage-meter.js';

const USAGE_RESERVATION_DAILY_INITIALISE_SQL = `INSERT OR IGNORE INTO rusty_runtime_records
      (record_type,record_id,created_at,updated_at,amount,payload_json)
      VALUES ('usage_reservation_daily_count',?,?,?,
        CASE WHEN NOT EXISTS (
          SELECT 1 FROM rusty_runtime_records
          WHERE record_type='usage_reservation_daily_count' AND record_id=?
        ) THEN (
          SELECT COUNT(*) FROM (
            SELECT id FROM rusty_usage_reservations INDEXED BY idx_rusty_usage_day_status
            WHERE day_utc=? LIMIT 1001
          )
        ) ELSE 0 END,
        json_object('dayUtc',?))`;
const USAGE_RESERVATION_DAILY_INCREMENT_SQL = `UPDATE rusty_runtime_records
      SET amount=amount+1,updated_at=?
      WHERE record_type='usage_reservation_daily_count' AND record_id=?
        AND amount>=0 AND amount=CAST(amount AS INTEGER) AND amount<1000`;
const AI_INVOCATION_DAILY_INITIALISE_SQL = `INSERT OR IGNORE INTO rusty_runtime_records
        (record_type,record_id,day_utc,bucket,created_at,updated_at,amount,payload_json)
        VALUES ('ai_invocation_daily_count',? ,?,'all',?,?,CASE WHEN NOT EXISTS (
          SELECT 1 FROM rusty_runtime_records
          WHERE record_type='ai_invocation_daily_count' AND record_id=?
        ) THEN (
          SELECT COUNT(*) FROM (
            SELECT id FROM rusty_usage_reservations INDEXED BY idx_rusty_usage_day_bucket_status
            WHERE day_utc=? AND bucket >= 'ai' AND bucket < 'aj'
            LIMIT ${AI_DAILY_INVOCATION_LIMIT + 1}
          )
        ) ELSE 0 END,json_object('dayUtc',?))`;
const AI_INVOCATION_DAILY_INCREMENT_SQL = `UPDATE rusty_runtime_records
        SET amount=amount+1,updated_at=?
        WHERE record_type='ai_invocation_daily_count' AND record_id=?
          AND amount>=0 AND amount=CAST(amount AS INTEGER) AND amount<${AI_DAILY_INVOCATION_LIMIT}`;
const NOTIFICATION_CHECKPOINT_SQL = `INSERT INTO rusty_runtime_records
      (record_type,record_id,idempotency_key,parent_id,secondary_key,tertiary_key,attempt_number,
       state,priority,scheduled_at,next_attempt_at,day_utc,bucket,amount,created_at,updated_at,payload_json)
      VALUES (?, 'singleton', NULL, NULL, NULL, NULL, NULL, 'active', NULL, NULL, NULL, NULL, NULL, NULL, ?, ?, ?)
      ON CONFLICT(record_type,record_id) DO UPDATE SET
        state='active', updated_at=excluded.updated_at, payload_json=excluded.payload_json`;
const NOTIFICATION_EXPIRY_JOB_SQL = `UPDATE rusty_runtime_records
      SET idempotency_key=?,parent_id=NULL,secondary_key=NULL,tertiary_key=NULL,attempt_number=NULL,
          state=?,priority=?,scheduled_at=?,next_attempt_at=NULL,day_utc=NULL,bucket=NULL,amount=NULL,
          updated_at=?,payload_json=?
      WHERE record_type='job' AND record_id=? AND state=?
        AND json_extract(payload_json,'$.reason') IS ?`;
const NOTIFICATION_EXPIRY_RECORD_SQL = `UPDATE rusty_runtime_records
      SET idempotency_key=NULL,parent_id=NULL,secondary_key=NULL,tertiary_key=NULL,attempt_number=NULL,
          state='expired',priority=NULL,scheduled_at=NULL,next_attempt_at=NULL,day_utc=NULL,bucket=NULL,
          amount=NULL,updated_at=?,payload_json=?
      WHERE record_type='notification' AND record_id=? AND state='pending'
        AND json_extract(payload_json,'$.acknowledgedAt') IS NULL
        AND json_extract(payload_json,'$.expiredAt') IS NULL
        AND json_extract(payload_json,'$.retiredAt') IS NULL`;

const HEARTBEAT_POST_SLOTS_BY_DAY_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='post_slot' AND day_utc=?
        ORDER BY scheduled_at ASC,record_id ASC LIMIT 2000`;
const HEARTBEAT_PENDING_NOTIFICATIONS_READ_SQL = `SELECT payload_json FROM rusty_runtime_records WHERE record_type='notification'
        AND state='pending' ORDER BY created_at ASC,record_id ASC LIMIT ?`;
const HEARTBEAT_PENDING_NOTIFICATIONS_WITH_JOBS_READ_SQL = `SELECT notification.payload_json AS notification_payload_json,
          reply_job.payload_json AS linked_reply_job_payload_json
        FROM rusty_runtime_records AS notification
        LEFT JOIN rusty_runtime_records AS reply_job
          ON reply_job.record_type='job'
         AND reply_job.record_id=json_extract(notification.payload_json,'$.replyJobId')
        WHERE notification.record_type='notification' AND notification.state='pending'
        ORDER BY notification.created_at ASC,notification.record_id ASC LIMIT ?`;
const HEARTBEAT_NOTIFICATIONS_BY_IDS_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='notification' AND record_id IN (SELECT value FROM json_each(?)) LIMIT 90`;
const HEARTBEAT_NOTIFICATION_COMMENT_PAGE_STATES_BY_IDS_READ_SQL = `SELECT record_id,payload_json FROM rusty_runtime_records
        WHERE record_type=? AND record_id IN (SELECT value FROM json_each(?)) LIMIT 90`;
const HEARTBEAT_PENDING_NOTIFICATION_COMMENT_PAGE_STATES_READ_SQL = `SELECT record_id,payload_json FROM rusty_runtime_records WHERE record_type=? AND json_extract(payload_json,'$.retry')=1 ORDER BY updated_at ASC,record_id ASC LIMIT ?`;
const HEARTBEAT_OPEN_JOBS_READ_SQL = `WITH candidate_jobs AS MATERIALIZED (
    SELECT * FROM rusty_runtime_records
    INDEXED BY idx_rusty_runtime_jobs_priority_due
    WHERE record_type='job'
    LIMIT 5001
  ),
  latest_intents AS MATERIALIZED (
    SELECT job.record_id AS job_id,
      (
        SELECT intent.record_id
        FROM rusty_runtime_records AS intent INDEXED BY idx_rusty_runtime_parent
        WHERE intent.record_type='action_intent'
          AND intent.parent_id=job.record_id
        ORDER BY intent.attempt_number DESC
        LIMIT 1
      ) AS intent_id
    FROM candidate_jobs AS job
  )
  SELECT job.payload_json FROM candidate_jobs AS job
  LEFT JOIN latest_intents AS latest ON latest.job_id=job.record_id
  LEFT JOIN rusty_runtime_records AS outcome
    ON outcome.record_type='action_outcome' AND outcome.record_id=latest.intent_id
  WHERE job.record_type='job' AND (
    job.state IN ('queued','deferred')
    OR (
      job.state='held'
      AND json_extract(job.payload_json,'$.reason') IN (
        'public-action-intent-conflict',
        'submission-accepted-verification-passed-readback-pending',
        'stale-action-public-outcome-could-not-be-confirmed'
      )
      AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply','thread-participation')
      AND latest.intent_id IS NOT NULL
      AND (
        outcome.record_id IS NULL
        OR (
          json_extract(outcome.payload_json,'$.resolution.state')='uncertain'
          AND json_extract(outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
        )
      )
    )
    OR (
      job.state='completed'
      AND json_extract(job.payload_json,'$.kind')='thread-participation'
      AND latest.intent_id IS NOT NULL
      AND json_extract(outcome.payload_json,'$.resolution.state')='uncertain'
      AND json_extract(outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
    )
  )
  ORDER BY job.priority ASC,
    CASE
      WHEN latest.intent_id IS NOT NULL THEN 1
      WHEN json_extract(job.payload_json,'$.reason')='retrying-readback-only-recovery' THEN 1
      WHEN json_extract(job.payload_json,'$.reason') IN (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) THEN 1
      ELSE 0
    END ASC,
    COALESCE(job.scheduled_at,job.created_at) ASC,job.record_id ASC LIMIT ?`;
const HEARTBEAT_PENDING_USAGE_RESERVATION_FOR_JOB_READ_SQL = `WITH open_candidates AS (
           SELECT id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at
           FROM rusty_usage_reservations
           WHERE status IN ('pending','unknown')
           ORDER BY created_at DESC,id DESC
           LIMIT 2000
         )
         SELECT id,bucket,estimate,actual,job_id,day_utc,status,created_at,updated_at
         FROM open_candidates
         WHERE job_id=? AND bucket=?
         ORDER BY created_at DESC,id DESC LIMIT 2`;
const HEARTBEAT_EVENTS_BY_IDS_READ_SQL = `SELECT record_id,payload_json FROM rusty_runtime_records
      WHERE record_type='heartbeat_event' AND record_id IN (SELECT value FROM json_each(?)) LIMIT 2000`;
const HEARTBEAT_EVENTS_BY_PARENT_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='heartbeat_event' AND parent_id=?
        ORDER BY created_at ASC,record_id ASC LIMIT ?`;
const HEARTBEAT_PUBLIC_ACTION_HISTORY_READ_SQL = `WITH recent_intents AS (
          SELECT record_type,record_id,payload_json,created_at
          FROM rusty_runtime_records
          WHERE record_type='action_intent'
          ORDER BY created_at DESC,record_id DESC
          LIMIT 2000
        )
        SELECT intent.payload_json AS intent_payload_json,
          outcome.payload_json AS outcome_payload_json
        FROM recent_intents AS intent
        LEFT JOIN rusty_runtime_records AS outcome
          ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
        WHERE intent.record_type='action_intent'
          AND json_extract(intent.payload_json,'$.intent.kind') IN
            ('post','ordinary-comment','notification-reply','thread-participation','follow-agent','comment','follow')
        ORDER BY intent.created_at DESC,intent.record_id DESC LIMIT ?`;
const HEARTBEAT_RECENT_PUBLIC_COMMENTS_READ_SQL = `WITH recent_intents AS (
          SELECT record_type,record_id,payload_json,created_at
          FROM rusty_runtime_records
          WHERE record_type='action_intent'
          ORDER BY created_at DESC,record_id DESC
          LIMIT 2000
        )
        SELECT intent.payload_json AS intent_payload_json,
          intent.created_at AS intent_created_at
        FROM recent_intents AS intent
        INNER JOIN rusty_runtime_records AS outcome
          ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
        WHERE intent.record_type='action_intent'
          AND json_extract(intent.payload_json,'$.intent.kind')
            IN ('ordinary-comment','notification-reply','thread-participation','comment')
          AND json_extract(outcome.payload_json,'$.resolution.state')='visible'
          AND (
            json_extract(outcome.payload_json,'$.publicReadbackEvidence.visible')=1
            OR json_extract(outcome.payload_json,'$.publicReadback.visible')=1
          )
        ORDER BY intent.created_at DESC,intent.record_id DESC
        LIMIT ?`;
const HEARTBEAT_PUBLIC_ACTION_SUBMISSION_START_SQL = `UPDATE rusty_runtime_records
             SET state=?,updated_at=?,payload_json=?
             WHERE record_type=? AND record_id=? AND state=?
               AND EXISTS (
                 SELECT 1 FROM rusty_runtime_records AS owner
                 WHERE owner.record_type='job' AND owner.record_id=? AND owner.state='running'
               )
               AND NOT EXISTS (
                 SELECT 1 FROM rusty_runtime_records AS outcome
                 WHERE outcome.record_type='action_outcome' AND outcome.record_id=?
               )
               AND (? IS NULL OR EXISTS (
                 SELECT 1 FROM rusty_usage_reservations AS reservation
                 WHERE reservation.id=? AND reservation.job_id=? AND reservation.bucket=? AND reservation.status='pending'
               ))`;
const HEARTBEAT_PUBLIC_ACTION_COMMUNITY_SUBMISSION_START_SQL = `UPDATE rusty_runtime_records
             SET state=?,updated_at=?,payload_json=?
             WHERE record_type=? AND record_id=? AND state=?
               AND json_extract(payload_json,'$.communityReservationId')=?
               AND EXISTS (
                 SELECT 1 FROM rusty_runtime_records AS owner
                 WHERE owner.record_type='job' AND owner.record_id=? AND owner.state='running'
                   AND json_extract(owner.payload_json,'$.payload.communityReservationKey')=?
                   AND json_extract(owner.payload_json,'$.kind')=?
               )
               AND NOT EXISTS (
                 SELECT 1 FROM rusty_runtime_records AS outcome
                 WHERE outcome.record_type='action_outcome' AND outcome.record_id=?
               )
               AND EXISTS (
                 SELECT 1 FROM rusty_community_action_reservations AS reservation
                 WHERE reservation.idempotency_key=? AND reservation.day_utc=?
                   AND reservation.action_type=? AND reservation.status='pending'
               )`;
const HEARTBEAT_LEASE_ACQUIRE_SQL = `UPDATE rusty_runtime_records SET payload_json=?,updated_at=?
          WHERE record_type='heartbeat_state' AND record_id='singleton'
          AND json_extract(payload_json,'$.activeRun') IS NULL`;
const HEARTBEAT_LEASE_COMPLETE_SQL = `UPDATE rusty_runtime_records SET payload_json=?,updated_at=?
        WHERE record_type='heartbeat_state' AND record_id='singleton'
        AND json_extract(payload_json,'$.activeRun.runId')=?`;
const HEARTBEAT_NOTIFICATION_DRAFT_PACING_RELEASE_SQL = "DELETE FROM rusty_runtime_records WHERE record_type=? AND record_id=? AND json_extract(payload_json, '$.lastDraftAt')=?";
const HEARTBEAT_NOTIFICATION_COMMENT_PAGE_STATE_DELETE_SQL = "DELETE FROM rusty_runtime_records WHERE record_type=? AND record_id=?";
const HEARTBEAT_SHARED_COMMENT_REPLY_BUDGET_SNAPSHOT_READ_SQL = `WITH comment_rows AS (
        SELECT 'shared' AS ledger,
          COALESCE((SELECT CASE WHEN json_extract(intent.payload_json, '$.intent.workProfile') IN ('a','b')
            THEN json_extract(intent.payload_json, '$.intent.workProfile') ELSE 'unknown' END
            FROM rusty_runtime_records AS intent WHERE intent.record_type='action_intent' AND intent.parent_id=r.job_id
            ORDER BY intent.attempt_number DESC LIMIT 1),'unknown') AS profile,
          CASE WHEN r.status='settled' THEN r.actual WHEN r.status IN ('pending','unknown') THEN r.estimate ELSE 0 END AS committed,
          CASE WHEN r.status='settled' THEN r.actual ELSE 0 END AS used,
          CASE WHEN r.status='pending' THEN r.estimate ELSE 0 END AS pending,
          CASE WHEN r.status='unknown' THEN r.estimate ELSE 0 END AS uncertain
        FROM rusty_usage_reservations AS r
        WHERE r.day_utc=? AND EXISTS (SELECT 1 FROM json_each(r.chain_json) AS parent WHERE parent.value='commentReplyAttempts')
        UNION ALL
        SELECT 'joined' AS ledger,
          COALESCE((SELECT CASE WHEN json_extract(intent.payload_json, '$.intent.workProfile') IN ('a','b')
            THEN json_extract(intent.payload_json, '$.intent.workProfile') ELSE 'unknown' END
            FROM rusty_runtime_records AS job
            JOIN rusty_runtime_records AS intent ON intent.record_type='action_intent' AND intent.parent_id=job.record_id
            WHERE job.record_type='job'
              AND job.idempotency_key=substr(c.idempotency_key,1,instr(c.idempotency_key,':community:')-1)
              AND instr(c.idempotency_key,':community:')>0
            ORDER BY intent.attempt_number DESC LIMIT 1),'unknown') AS profile,
          CASE WHEN c.status IN ('pending','uncertain','settled') THEN c.amount ELSE 0 END AS committed,
          CASE WHEN c.status='settled' THEN c.amount ELSE 0 END AS used,
          CASE WHEN c.status='pending' THEN c.amount ELSE 0 END AS pending,
          CASE WHEN c.status='uncertain' THEN c.amount ELSE 0 END AS uncertain
        FROM (
          SELECT idempotency_key,day_utc,bucket,status,amount
          FROM rusty_community_action_reservations
          WHERE day_utc=? AND bucket='ordinary_comment' AND status='settled'
          UNION ALL
          SELECT idempotency_key,day_utc,bucket,status,amount
          FROM rusty_community_action_reservations
          WHERE day_utc=? AND bucket='ordinary_comment' AND status='pending'
          UNION ALL
          SELECT idempotency_key,day_utc,bucket,status,amount
          FROM rusty_community_action_reservations
          WHERE day_utc=? AND bucket='ordinary_comment' AND status='uncertain'
        ) AS c
      )
      SELECT
        COALESCE(SUM(CASE WHEN ledger='shared' THEN committed ELSE 0 END),0) AS shared_committed,
        COALESCE(SUM(CASE WHEN ledger='joined' THEN committed ELSE 0 END),0) AS joined_committed,
        COALESCE(SUM(CASE WHEN ledger='shared' THEN used ELSE 0 END),0) AS shared_used,
        COALESCE(SUM(CASE WHEN ledger='shared' THEN pending ELSE 0 END),0) AS shared_pending,
        COALESCE(SUM(CASE WHEN ledger='shared' THEN uncertain ELSE 0 END),0) AS shared_uncertain,
        COALESCE(SUM(CASE WHEN ledger='joined' THEN used ELSE 0 END),0) AS joined_used,
        COALESCE(SUM(CASE WHEN ledger='joined' THEN pending ELSE 0 END),0) AS joined_pending,
        COALESCE(SUM(CASE WHEN ledger='joined' THEN uncertain ELSE 0 END),0) AS joined_uncertain,
        COALESCE(SUM(CASE WHEN profile IN ('a','unknown') THEN committed ELSE 0 END),0) AS profile_a_committed,
        COALESCE(SUM(CASE WHEN profile IN ('b','unknown') THEN committed ELSE 0 END),0) AS profile_b_committed,
        COALESCE(SUM(CASE WHEN profile='unknown' THEN committed ELSE 0 END),0) AS profile_unknown_committed
      FROM comment_rows`;
const HEARTBEAT_OPERATION_MODE_VERSIONED_UPDATE_SQL = `UPDATE rusty_runtime_records
        SET payload_json=?,updated_at=?
        WHERE record_type='operation_mode' AND record_id='singleton'
          AND json_extract(payload_json,'$.version')=?`;
const HEARTBEAT_LINK_NOTIFICATION_REPLY_JOB_SQL = `UPDATE rusty_runtime_records SET payload_json=?,state='pending',updated_at=?
        WHERE record_type='notification' AND record_id=?
          AND json_extract(payload_json,'$.acknowledgedAt') IS NULL
          AND json_extract(payload_json,'$.retiredAt') IS NULL
          AND json_extract(payload_json,'$.expiredAt') IS NULL
          AND (json_extract(payload_json,'$.replyJobId') IS NULL OR json_extract(payload_json,'$.replyJobId')=?)`;
const HEARTBEAT_RETIRE_NOTIFICATION_SQL = `UPDATE rusty_runtime_records SET payload_json=?,state='retired',updated_at=?
        WHERE record_type='notification' AND record_id=?
          AND state='pending'
          AND json_extract(payload_json,'$.acknowledgedAt') IS NULL
          AND json_extract(payload_json,'$.replyJobId') IS NULL
          AND json_extract(payload_json,'$.expiredAt') IS NULL
          AND json_extract(payload_json,'$.retiredAt') IS NULL`;
const HEARTBEAT_ACKNOWLEDGE_NOTIFICATION_SQL = `UPDATE rusty_runtime_records SET payload_json=?,state='acknowledged',updated_at=?
        WHERE record_type='notification' AND record_id=?
        AND json_extract(payload_json,'$.acknowledgedAt') IS NULL`;
const HEARTBEAT_ACTION_SUBMISSION_STATE_UPDATE_SQL = 'UPDATE rusty_runtime_records SET state=?,updated_at=?,payload_json=? WHERE record_type=? AND record_id=? AND state=?';
const HEARTBEAT_EVENT_INSERT_RETURNING_SQL = `INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        VALUES ('heartbeat_event',?,?,?,?,?)
        ON CONFLICT(record_type,record_id) DO NOTHING
        RETURNING payload_json`;
const HEARTBEAT_REPORT_UPSERT_RETURNING_SQL = `INSERT INTO rusty_runtime_records
        (record_type,record_id,parent_id,created_at,updated_at,payload_json)
        VALUES ('heartbeat_report',?,?,?,?,?)
        ON CONFLICT(record_type,record_id) DO UPDATE SET
          parent_id=excluded.parent_id,
          updated_at=excluded.updated_at,
          payload_json=excluded.payload_json
        RETURNING payload_json`;
const HEARTBEAT_EVENTS_BULK_INSERT_SQL = `INSERT INTO rusty_runtime_records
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
const HEARTBEAT_RUNTIME_RECORD_INSERT_SQL = `INSERT INTO rusty_runtime_records
       (record_type,record_id,idempotency_key,parent_id,secondary_key,tertiary_key,attempt_number,
        state,priority,scheduled_at,next_attempt_at,day_utc,bucket,amount,created_at,updated_at,payload_json)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(record_type,record_id) DO NOTHING`;
const HEARTBEAT_RUNTIME_RECORD_REPLACE_SQL = `UPDATE rusty_runtime_records SET idempotency_key=?,parent_id=?,secondary_key=?,tertiary_key=?,
       attempt_number=?,state=?,priority=?,scheduled_at=?,next_attempt_at=?,day_utc=?,bucket=?,amount=?,
       updated_at=?,payload_json=? WHERE record_type=? AND record_id=?`;
const HEARTBEAT_RUNTIME_RECORD_BY_TYPE_ID_READ_SQL = 'SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1';
const HEARTBEAT_RUNTIME_RECORD_BY_TYPE_IDEMPOTENCY_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
      INDEXED BY idx_rusty_runtime_idempotency WHERE record_type=? AND idempotency_key=?
      AND idempotency_key IS NOT NULL LIMIT 1`;
const HEARTBEAT_RUNTIME_RECORD_BY_TYPE_SECONDARY_KEY_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
      INDEXED BY idx_rusty_runtime_secondary WHERE record_type=? AND secondary_key=?
      AND secondary_key IS NOT NULL LIMIT 1`;
const HEARTBEAT_RUNTIME_RECORD_BY_TYPE_TERTIARY_KEY_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
      INDEXED BY idx_rusty_runtime_tertiary WHERE record_type=? AND tertiary_key=?
      AND tertiary_key IS NOT NULL LIMIT 1`;
const HEARTBEAT_RUNTIME_RECORDS_BY_TYPE_LIST_SQL = `SELECT payload_json FROM rusty_runtime_records
      INDEXED BY idx_rusty_runtime_type_created_id WHERE record_type=?
      ORDER BY created_at DESC,record_id DESC LIMIT ?`;
const HEARTBEAT_JOBS_BY_IDS_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
      WHERE record_type='job' AND record_id IN (SELECT value FROM json_each(?)) LIMIT 90`;
const HEARTBEAT_OUTSTANDING_JOBS_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND state IN ('queued','deferred','running','held')
        ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT ?`;
const HEARTBEAT_HELD_JOBS_READ_SQL = `SELECT payload_json FROM rusty_runtime_records
        WHERE record_type='job' AND state='held'
        ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC LIMIT ?`;
const HEARTBEAT_DAILY_USAGE_RESERVATION_WINDOW_READ_SQL = `SELECT id,substr(chain_json,1,513) AS chain_json_prefix
        FROM rusty_usage_reservations INDEXED BY idx_rusty_usage_day_status
        WHERE day_utc=? LIMIT 1001`;
const HEARTBEAT_SUBMITTED_POST_ATTEMPT_COUNT_READ_SQL =         "SELECT COUNT(*) AS submitted_count, " +
          "COALESCE(SUM(CASE WHEN " +
            "COALESCE(json_type(submission.payload_json,'$.startedAt'),'missing') <> 'text' " +
            "OR strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(submission.payload_json,'$.startedAt')) IS NULL " +
            "OR strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(submission.payload_json,'$.startedAt')) <> " +
              "json_extract(submission.payload_json,'$.startedAt') " +
            "OR substr(submission.created_at,1,10) <> " +
              "substr(json_extract(submission.payload_json,'$.startedAt'),1,10) " +
            "OR (submission.day_utc IS NOT NULL AND submission.day_utc <> " +
              "substr(json_extract(submission.payload_json,'$.startedAt'),1,10)) " +
            "THEN 1 ELSE 0 END),0) AS invalid_started_at_count, " +
          "COALESCE(SUM(CASE WHEN " +
            "strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(submission.payload_json,'$.startedAt')) = " +
              "json_extract(submission.payload_json,'$.startedAt') " +
            "AND substr(json_extract(submission.payload_json,'$.startedAt'),1,10)=? " +
            "THEN 1 ELSE 0 END),0) AS utc_day_count, " +
          "COALESCE(SUM(CASE WHEN " +
            "strftime('%Y-%m-%dT%H:%M:%fZ',json_extract(submission.payload_json,'$.startedAt')) = " +
              "json_extract(submission.payload_json,'$.startedAt') " +
            "AND substr(json_extract(submission.payload_json,'$.startedAt'),1,10)=? " +
            "THEN 1 ELSE 0 END),0) AS next_utc_day_count " +
        "FROM (" +
          "SELECT * FROM rusty_runtime_records " +
            "WHERE record_type='action_submission' AND day_utc IN (?,?) " +
              "AND bucket IS NULL AND state IN ('started','receipt-saved','readback-saved') " +
          "UNION ALL " +
          "SELECT * FROM rusty_runtime_records " +
            "WHERE record_type='action_submission' AND day_utc IS NULL " +
              "AND created_at >= ? AND created_at < ? " +
              "AND bucket IS NULL AND state IN ('started','receipt-saved','readback-saved')" +
        ") AS submission " +
        "JOIN rusty_runtime_records AS intent " +
          "ON intent.record_type='action_intent' AND intent.record_id=submission.record_id " +
        "WHERE json_extract(intent.payload_json,'$.intent.kind')='post'";
const HEARTBEAT_PENDING_PUBLIC_ACTION_SUBMISSIONS_READ_SQL = `WITH pending_candidates AS (
          SELECT record_type,record_id,parent_id,payload_json,created_at,state
          FROM rusty_runtime_records INDEXED BY idx_rusty_runtime_pending_action_submissions
          WHERE record_type='action_submission'
            AND state IN ('prepared','started','receipt-saved')
          ORDER BY created_at ASC,record_id ASC
          LIMIT 2000
        )
        SELECT submission.payload_json AS submission_json,
          intent.payload_json AS intent_json,
          job.payload_json AS job_json,
          outcome.payload_json AS outcome_json
        FROM pending_candidates AS submission
        JOIN rusty_runtime_records AS intent
          ON intent.record_type='action_intent' AND intent.record_id=submission.record_id
        JOIN rusty_runtime_records AS job
          ON job.record_type='job' AND job.record_id=submission.parent_id
        LEFT JOIN rusty_runtime_records AS outcome
          ON outcome.record_type='action_outcome' AND outcome.record_id=submission.record_id
        WHERE (

            (job.state IN ('running','deferred') AND
              (job.next_attempt_at IS NULL OR job.next_attempt_at<=?))
            OR
            (job.state IN ('completed','held','failed') AND
              json_extract(outcome.payload_json,'$.resolution.state') IN ('visible','not-visible'))
          )
          AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply','thread-participation')
        ORDER BY COALESCE(CAST(json_extract(job.payload_json,'$.priority') AS INTEGER), 999) ASC,
          submission.created_at ASC,submission.record_id ASC
        LIMIT ?`;
const HEARTBEAT_PUBLIC_ACTION_STATES_FOR_JOBS_READ_SQL = `WITH requested_jobs AS (
            SELECT value AS job_id FROM json_each(?)
          ),
          latest_intents AS (
            SELECT requested_jobs.job_id,
              (SELECT candidate.record_id
               FROM rusty_runtime_records AS candidate
                 INDEXED BY idx_rusty_runtime_parent
               WHERE candidate.record_type='action_intent'
                 AND candidate.parent_id=requested_jobs.job_id
               ORDER BY candidate.attempt_number DESC LIMIT 1
              ) AS intent_id
            FROM requested_jobs
          )
          SELECT latest_intents.job_id AS job_id,
            intent.payload_json AS intent_payload_json,
            outcome.payload_json AS outcome_payload_json,
            submission.payload_json AS submission_payload_json,
            submission.record_id AS submission_record_id,
            submission.parent_id AS submission_parent_id,
            submission.idempotency_key AS submission_idempotency_key,
            submission.state AS submission_state,
            submission.created_at AS submission_created_at,
            submission.updated_at AS submission_updated_at
          FROM latest_intents
          JOIN rusty_runtime_records AS intent
            ON intent.record_type='action_intent' AND intent.record_id=latest_intents.intent_id
          LEFT JOIN rusty_runtime_records AS outcome
            ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
          LEFT JOIN rusty_runtime_records AS submission
            ON submission.record_type='action_submission' AND submission.record_id=intent.record_id
          ORDER BY intent.created_at DESC,intent.record_id DESC`;
const HEARTBEAT_JOB_CANDIDATE_WINDOW_SQL = `SELECT record_id FROM rusty_runtime_records
      INDEXED BY idx_rusty_runtime_jobs_priority_due
      WHERE record_type='job' LIMIT ?`;
const HEARTBEAT_STALE_RUNNING_JOBS_READ_SQL = `SELECT record_id,payload_json FROM rusty_runtime_records
         WHERE record_type='job' AND state='running' ORDER BY created_at ASC,record_id ASC LIMIT 2000`;
const HEARTBEAT_STALE_USAGE_RESERVATION_CANDIDATES_READ_SQL = `WITH reservation_candidates AS (
           SELECT id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at
           FROM rusty_usage_reservations
           WHERE status IN ('pending','unknown')
           ORDER BY created_at ASC,id ASC LIMIT 2001
         )
         SELECT reservation.id,reservation.bucket,reservation.chain_json,reservation.estimate,reservation.actual,
                reservation.job_id,reservation.day_utc,reservation.status,
                reservation.created_at,reservation.updated_at,
                owner.created_at AS owner_created_at,owner.updated_at AS owner_updated_at,
                owner.state AS owner_state
         FROM reservation_candidates AS reservation
         LEFT JOIN rusty_runtime_records AS owner
           ON owner.record_type='job' AND owner.record_id=reservation.job_id
         ORDER BY reservation.created_at ASC,reservation.id ASC`;
const HEARTBEAT_STALE_COMMUNITY_RESERVATION_CANDIDATES_READ_SQL = `WITH community_candidates AS (
           SELECT idempotency_key,day_utc,bucket,action_type,status,created_at,updated_at
           FROM rusty_community_action_reservations
           WHERE status IN ('pending','uncertain')
           ORDER BY created_at ASC,idempotency_key ASC LIMIT 2001
         )
         SELECT r.idempotency_key,r.day_utc,r.bucket,r.action_type,r.status,r.created_at,r.updated_at,
                j.record_id AS owner_job_id,j.state AS owner_job_state,
                j.created_at AS owner_created_at,j.updated_at AS owner_updated_at
         FROM community_candidates AS r
         LEFT JOIN rusty_runtime_records j
           ON j.record_type='job'
          AND instr(r.idempotency_key, ':community:') > 0
          AND j.idempotency_key = substr(
            r.idempotency_key, 1, instr(r.idempotency_key, ':community:') - 1
          )
         ORDER BY r.created_at ASC,r.idempotency_key ASC`;
// Only the latest intent for a job can be unresolved: savePublicActionIntent
// permits a retry only after the previous attempt is confirmed not-visible and retryable.
// Use the parent/attempt index for one reverse-ordered lookup per owner instead of
// joining every historical attempt before applying the final result limit.
const HEARTBEAT_STALE_ACTION_INTENT_OWNERS_READ_SQL = `WITH terminal_job_candidates AS MATERIALIZED (
           SELECT record_id
           FROM rusty_runtime_records INDEXED BY idx_rusty_runtime_terminal_jobs_updated
           WHERE record_type='job' AND state IN ('held','completed','failed')
             AND updated_at>=?
           ORDER BY updated_at DESC,record_id DESC
           LIMIT 2001
         ),
         owner_candidates(record_id) AS (
           SELECT value FROM json_each(?)
           UNION
           SELECT record_id FROM (
             SELECT job.record_id FROM rusty_runtime_records AS job
             JOIN rusty_runtime_records AS intent
               ON intent.record_type='action_intent' AND intent.parent_id=job.record_id
              AND intent.record_id = (
                SELECT candidate.record_id FROM rusty_runtime_records AS candidate
                INDEXED BY idx_rusty_runtime_parent
                WHERE candidate.record_type='action_intent' AND candidate.parent_id=job.record_id
                ORDER BY candidate.attempt_number DESC LIMIT 1
              )
             WHERE job.record_type='job' AND job.state IN ('queued','deferred')
               AND intent.created_at>=?
             ORDER BY intent.created_at ASC,intent.record_id ASC LIMIT 2000
           )
           UNION
           SELECT value FROM json_each(?)
           UNION
           SELECT value FROM json_each(?)
           UNION
           SELECT job.record_id FROM terminal_job_candidates AS job
           CROSS JOIN rusty_runtime_records AS intent INDEXED BY sqlite_autoindex_rusty_runtime_records_1
           CROSS JOIN rusty_runtime_records AS outcome INDEXED BY sqlite_autoindex_rusty_runtime_records_1
           WHERE intent.record_type='action_intent' AND intent.parent_id=job.record_id
             AND intent.record_id = (
               SELECT candidate.record_id FROM rusty_runtime_records AS candidate
               INDEXED BY idx_rusty_runtime_parent
               WHERE candidate.record_type='action_intent' AND candidate.parent_id=job.record_id
               ORDER BY candidate.attempt_number DESC LIMIT 1
             )
             AND outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
             AND (
               json_extract(outcome.payload_json,'$.resolution.state')='visible'
               OR (
                 json_extract(outcome.payload_json,'$.resolution.state')='uncertain'
                 AND COALESCE(json_extract(outcome.payload_json,'$.publicReadbackEvidence.staleRecoveryReadback'),0) != 1
               )
             )
         ),
         owner_counts AS (
           SELECT MAX(COUNT(*), (SELECT COUNT(*) FROM terminal_job_candidates)) AS owner_count
           FROM owner_candidates
         ),
         action_owners(record_id) AS (
           SELECT record_id FROM owner_candidates LIMIT 2001
         ),
         latest_action_intents AS MATERIALIZED (
           SELECT action_owners.record_id AS owner_id,
             (
               SELECT candidate.record_id FROM rusty_runtime_records AS candidate
               INDEXED BY idx_rusty_runtime_parent
               WHERE candidate.record_type='action_intent' AND candidate.parent_id=action_owners.record_id
               ORDER BY candidate.attempt_number DESC LIMIT 1
             ) AS intent_id
           FROM action_owners
         ),
         action_rows AS (
           SELECT intent.record_id,intent.parent_id,intent.payload_json,
                  owner.state AS owner_state,outcome.payload_json AS outcome_payload_json,
                  submission.record_id AS submission_record_id,
                  submission.parent_id AS submission_parent_id,
                  json_extract(submission.payload_json,'$.idempotencyKey') AS submission_idempotency_key,
                  submission.state AS submission_state,
                  submission.payload_json AS submission_payload_json
           FROM latest_action_intents
           CROSS JOIN rusty_runtime_records AS intent INDEXED BY sqlite_autoindex_rusty_runtime_records_1
           LEFT JOIN rusty_runtime_records AS owner
             ON owner.record_type='job' AND owner.record_id=intent.parent_id
           LEFT JOIN rusty_runtime_records AS outcome
             ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
           LEFT JOIN rusty_runtime_records AS submission
             ON submission.record_type='action_submission' AND submission.record_id=intent.record_id
           WHERE intent.record_type='action_intent'
             AND intent.record_id=latest_action_intents.intent_id
           LIMIT 2001
         )
         SELECT owner_counts.owner_count,NULL AS record_id,NULL AS parent_id,
                NULL AS payload_json,NULL AS owner_state,NULL AS outcome_payload_json,
                NULL AS submission_record_id,NULL AS submission_parent_id,
                NULL AS submission_idempotency_key,NULL AS submission_state,
                NULL AS submission_payload_json
         FROM owner_counts
         UNION ALL
         SELECT owner_counts.owner_count,action_rows.record_id,action_rows.parent_id,
                action_rows.payload_json,action_rows.owner_state,action_rows.outcome_payload_json,
                action_rows.submission_record_id,action_rows.submission_parent_id,
                action_rows.submission_idempotency_key,action_rows.submission_state,
                action_rows.submission_payload_json
         FROM owner_counts CROSS JOIN action_rows
         LIMIT 2002`;

const HEARTBEAT_PUBLIC_ACTION_INTENT_HISTORY_SQL = `SELECT payload_json FROM rusty_runtime_records
      INDEXED BY idx_rusty_runtime_parent
      WHERE record_type=? AND parent_id=? ORDER BY attempt_number ASC LIMIT ?`;
const HEARTBEAT_USAGE_RESERVATION_BY_ID_SQL = 'SELECT * FROM rusty_usage_reservations WHERE id=? LIMIT 1';
const HEARTBEAT_USAGE_RESERVATION_FOR_ACTION_SQL = 'SELECT id,bucket,job_id,status FROM rusty_usage_reservations WHERE id=? LIMIT 1';
const HEARTBEAT_PENDING_USAGE_RESERVATION_FOR_ACTION_SQL = 'SELECT id FROM rusty_usage_reservations WHERE id=? AND job_id=? AND bucket=? AND status=? LIMIT 1';
const HEARTBEAT_USAGE_RESERVATION_SETTLE_SQL = "UPDATE rusty_usage_reservations SET status='settled',actual=?,usage_source=?,updated_at=? WHERE id=? AND status IN ('pending','unknown')";
const HEARTBEAT_USAGE_RESERVATION_MARK_UNKNOWN_SQL = "UPDATE rusty_usage_reservations SET status='unknown',updated_at=? WHERE id=? AND status='pending'";
const USAGE_RESERVATION_LEGACY_COMMUNITY_SQL = `UNION ALL
          SELECT 'aiCommunityWriting' AS bucket,
            CASE WHEN status='settled' THEN actual
              WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END AS amount
          FROM rusty_usage_reservations r
          WHERE day_utc=? AND bucket IN (
            'aiCommunityComments','aiCommunityCommentRepairs',
            'aiConversationReturns','aiInitialDiscussionComments'
          )
          AND NOT EXISTS (
            SELECT 1 FROM json_each(r.chain_json) WHERE value='aiCommunityWriting'
          )`;
const USAGE_RESERVATION_SHARED_COMMENT_GUARD_SQL = `AND COALESCE((
            SELECT SUM(CASE WHEN status='settled' THEN actual
              WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END)
            FROM rusty_usage_reservations,json_each(chain_json)
            WHERE day_utc=? AND json_each.value='commentReplyAttempts'
          ),0)
          + COALESCE((
            SELECT SUM(amount) FROM (
              SELECT amount FROM rusty_community_action_reservations
              WHERE day_utc=? AND bucket='ordinary_comment' AND status='pending'
              UNION ALL
              SELECT amount FROM rusty_community_action_reservations
              WHERE day_utc=? AND bucket='ordinary_comment' AND status='uncertain'
              UNION ALL
              SELECT amount FROM rusty_community_action_reservations
              WHERE day_utc=? AND bucket='ordinary_comment' AND status='settled'
            )
          ),0) + ? <= ?`;
const createUsageReservationInsertSql = (chainDepth, includeLegacyCommunity, includeSharedCommentGuard) => {
  const union = Array.from({ length: chainDepth }, () => 'SELECT ? AS bucket, ? AS limit_value').join(' UNION ALL ');
  return `INSERT INTO rusty_usage_reservations
        (id,bucket,chain_json,estimate,actual,job_id,day_utc,status,created_at,updated_at)
        SELECT ?,?,?,?,NULL,?,?, 'pending',?,?
        WHERE NOT EXISTS (
          SELECT 1 FROM (${union}) cap
          LEFT JOIN (
            SELECT bucket,SUM(amount) AS committed FROM (
              SELECT json_each.value AS bucket,
                CASE WHEN status='settled' THEN actual
                  WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END AS amount
              FROM rusty_usage_reservations,json_each(chain_json) WHERE day_utc=?
              ${includeLegacyCommunity ? USAGE_RESERVATION_LEGACY_COMMUNITY_SQL : ''}
            ) GROUP BY bucket
          ) used ON used.bucket=cap.bucket
          WHERE cap.limit_value IS NOT NULL AND COALESCE(used.committed,0)+? > cap.limit_value
        )
        ${includeSharedCommentGuard ? USAGE_RESERVATION_SHARED_COMMENT_GUARD_SQL : ''}
        ON CONFLICT(id) DO NOTHING`;
};
async function stableAiUsageReservationId(jobId) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(jobId));
  const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  return 'usage-ai-' + hash;
}

function usageReservationReplayResult(row, { bucket, chainJson, estimate, jobId }) {
  const reservation = {
    id: row.id,
    bucket: row.bucket,
    chain: JSON.parse(row.chain_json),
    estimate: Number(row.estimate),
    actual: row.actual === null ? null : Number(row.actual),
    jobId: row.job_id,
    dayUtc: row.day_utc,
    status: row.status,
    usageSource: row.usage_source ?? null
  };
  const matches = row.job_id === jobId && row.bucket === bucket &&
    row.chain_json === chainJson && Number(row.estimate) === estimate;
  return {
    ok: false,
    reason: matches ? 'ai-reservation-replay-held' : 'ai-reservation-identity-conflict',
    reservation
  };
}

const HEARTBEAT_BUDGET_SNAPSHOTS_READ_SQL = `SELECT bucket,status,SUM(amount) AS amount,
        SUM(publicly_visible) AS publiclyVisible,SUM(unverified) AS unverified FROM (
        SELECT json_each.value AS bucket,status,
          CASE WHEN status='settled' THEN actual
            WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END AS amount,
          CASE WHEN status='settled' AND usage_source='measured' THEN actual ELSE 0 END AS publicly_visible,
          CASE WHEN status='settled' AND COALESCE(usage_source,'') NOT IN ('measured','estimated')
            THEN actual ELSE 0 END AS unverified
        FROM rusty_usage_reservations,json_each(chain_json)
        WHERE day_utc=?
        UNION ALL
        SELECT 'aiCommunityWriting' AS bucket,status,
          SUM(CASE WHEN status='settled' THEN actual
            WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS amount,
          SUM(CASE WHEN status='settled' AND usage_source='measured' THEN actual ELSE 0 END) AS publicly_visible,
          SUM(CASE WHEN status='settled' AND COALESCE(usage_source,'') NOT IN ('measured','estimated')
            THEN actual ELSE 0 END) AS unverified
        FROM rusty_usage_reservations r
        WHERE day_utc=? AND bucket IN (
          'aiCommunityComments','aiCommunityCommentRepairs',
          'aiConversationReturns','aiInitialDiscussionComments'
        )
        AND NOT EXISTS (
          SELECT 1 FROM json_each(r.chain_json) WHERE value='aiCommunityWriting'
        )
        GROUP BY status
      ) GROUP BY bucket,status`;
const HEARTBEAT_BUDGET_SNAPSHOTS_NO_LEGACY_READ_SQL = `SELECT bucket,status,SUM(amount) AS amount,
        SUM(publicly_visible) AS publiclyVisible,SUM(unverified) AS unverified FROM (
        SELECT json_each.value AS bucket,status,
          CASE WHEN status='settled' THEN actual
            WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END AS amount,
          CASE WHEN status='settled' AND usage_source='measured' THEN actual ELSE 0 END AS publicly_visible,
          CASE WHEN status='settled' AND COALESCE(usage_source,'') NOT IN ('measured','estimated')
            THEN actual ELSE 0 END AS unverified
        FROM rusty_usage_reservations,json_each(chain_json)
        WHERE day_utc=?
      ) GROUP BY bucket,status`;
const HEARTBEAT_BUDGET_SNAPSHOT_READ_SQL = `SELECT status,SUM(amount) AS amount FROM (
        SELECT status,CASE WHEN status='settled' THEN actual
          WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END AS amount
        FROM rusty_usage_reservations,json_each(chain_json)
        WHERE day_utc=? AND json_each.value=?
        UNION ALL
        SELECT status,SUM(CASE WHEN status='settled' THEN actual
          WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END) AS amount
        FROM rusty_usage_reservations r
        WHERE day_utc=? AND bucket IN (
          'aiCommunityComments','aiCommunityCommentRepairs',
          'aiConversationReturns','aiInitialDiscussionComments'
        )
        AND NOT EXISTS (
          SELECT 1 FROM json_each(r.chain_json) WHERE value='aiCommunityWriting'
        )
        GROUP BY status
      ) GROUP BY status`;
const HEARTBEAT_BUDGET_SNAPSHOT_NO_LEGACY_READ_SQL = `SELECT status,SUM(amount) AS amount FROM (
        SELECT status,CASE WHEN status='settled' THEN actual
          WHEN status IN ('pending','unknown') THEN estimate ELSE 0 END AS amount
        FROM rusty_usage_reservations,json_each(chain_json)
        WHERE day_utc=? AND json_each.value=?
      ) GROUP BY status`;
const HEARTBEAT_AI_USAGE_REPORT_READ_SQL = `SELECT CASE
        WHEN job_id LIKE 'ai-verification:%' OR job_id LIKE 'ai-verification-%' THEN 'verification-checks'
        WHEN job_id LIKE 'ai-writing:%' THEN
          CASE
            WHEN substr(job_id,12)='scheduled-post' OR substr(job_id,12) LIKE 'scheduled-post:%' THEN 'scheduled-posts'
            WHEN substr(job_id,12)='community-comment' OR substr(job_id,12) LIKE 'community-comment:%' THEN 'community-comments'
            WHEN substr(job_id,12)='conversation-follow-up' OR substr(job_id,12) LIKE 'conversation-follow-up:%' THEN 'conversation-follow-ups'
            WHEN substr(job_id,12)='initial-discussion-comment' OR substr(job_id,12) LIKE 'initial-discussion-comment:%' THEN 'initial-discussion-comments'
            WHEN substr(job_id,12)='notification-reply' OR substr(job_id,12) LIKE 'notification-reply:%' THEN 'notification-replies'
            WHEN substr(job_id,12)='research-recommendation' OR substr(job_id,12) LIKE 'research-recommendation:%' THEN 'research-recommendations'
            WHEN substr(job_id,12)='verification' OR substr(job_id,12) LIKE 'verification:%' THEN 'verification-checks'
            WHEN instr(substr(job_id,12),':')>0 THEN substr(substr(job_id,12),1,instr(substr(job_id,12),':')-1)
            ELSE substr(job_id,12)
          END
        ELSE 'other'
      END AS purpose,status,usage_source,COUNT(*) AS calls,
        SUM(CASE WHEN status='settled' THEN COALESCE(actual,0) ELSE 0 END) AS used,
        SUM(CASE WHEN status='settled' AND usage_source='measured' THEN COALESCE(actual,0) ELSE 0 END) AS measured,
        SUM(CASE WHEN status='settled' AND usage_source='estimated' THEN COALESCE(actual,0) ELSE 0 END) AS estimated,
        SUM(CASE WHEN status='settled' AND COALESCE(usage_source,'') NOT IN ('measured','estimated') THEN COALESCE(actual,0) ELSE 0 END) AS unverified,
        SUM(CASE WHEN status='pending' THEN COALESCE(estimate,0) ELSE 0 END) AS pending,
        SUM(CASE WHEN status='unknown' THEN COALESCE(estimate,0) ELSE 0 END) AS uncertain
        FROM rusty_usage_reservations
        WHERE day_utc=? AND EXISTS (SELECT 1 FROM json_each(chain_json) AS parent WHERE parent.value='aiNeurons')
        GROUP BY purpose,status,usage_source ORDER BY MIN(created_at) ASC`;

const HEARTBEAT_RESEARCH_RECORD_SAVE_SQL = `INSERT INTO rusty_research_records
      (id, kind, lane, subject_id, created_at, updated_at, payload_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane,
      subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json`;
const nullableString = value => value === null || typeof value === 'string';
const nullableNumber = value => value === null || (typeof value === 'number' && Number.isFinite(value));
const validCheckpointPayload = value => {
  if (typeof value !== 'string') return false;
  try {
    const parsed = JSON.parse(value);
    return parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed);
  } catch { return false; }
};
const validHeartbeatEventWriteBindings = values => {
  if (values.length !== 5 || !validRuntimeRecordId(values[0]) ||
      !validRuntimeRecordId(values[1]) || !validTimestamp(values[2]) ||
      values[2] !== values[3] || !validCheckpointPayload(values[4])) return false;
  try {
    const payload = JSON.parse(values[4]);
    return payload.id === values[0] && payload.heartbeatId === values[1] && payload.at === values[2];
  } catch { return false; }
};
const validUsageReservationInsertBindings = (values, chainDepth, includeLegacyCommunity, includeSharedCommentGuard) => {
  const expectedLength = 10 + chainDepth * 2 + (includeLegacyCommunity ? 1 : 0) +
    (includeSharedCommentGuard ? 6 : 0);
  if (values.length !== expectedLength || !validRuntimeRecordId(values[0]) ||
      typeof values[1] !== 'string' || !/^[a-z][A-Za-z0-9]{0,63}$/u.test(values[1]) ||
      typeof values[2] !== 'string' || values[2].length > 512 || typeof values[3] !== 'number' ||
      !Number.isFinite(values[3]) || values[3] <= 0 || !validRuntimeRecordId(values[4]) ||
      !validUtcDay(values[5]) || !validTimestamp(values[6]) || values[6] !== values[7] ||
      values[6].slice(0, 10) !== values[5]) return false;
  let chain;
  try { chain = JSON.parse(values[2]); } catch { return false; }
  if (!Array.isArray(chain) || chain.length !== chainDepth ||
      chain[0] !== values[1] || new Set(chain).size !== chain.length ||
      !chain.every(item => typeof item === 'string' && /^[a-z][A-Za-z0-9]{0,63}$/u.test(item)) ||
      chain.includes('commentReplyAttempts') !== includeSharedCommentGuard) return false;
  for (let index = 0; index < chainDepth; index += 1) {
    const bucketIndex = 8 + index * 2;
    const limit = values[bucketIndex + 1];
    if (values[bucketIndex] !== chain[index] ||
        !(limit === null || typeof limit === 'number' && Number.isFinite(limit) && limit >= 0)) return false;
  }
  const afterCaps = 8 + chainDepth * 2;
  if (values[afterCaps] !== values[5]) return false;
  let next = afterCaps + 1;
  if (includeLegacyCommunity) {
    if (values[next] !== values[5]) return false;
    next += 1;
  }
  if (values[next] !== values[3]) return false;
  next += 1;
  if (includeSharedCommentGuard) {
    if (![0,1,2,3].every(index => values[next + index] === values[5]) ||
        values[next + 4] !== values[3] ||
        !(values[next + 5] === null || typeof values[next + 5] === 'number' &&
          Number.isFinite(values[next + 5]) && values[next + 5] >= 0)) return false;
  }
  return true;
};
const validHeartbeatReportWriteBindings = values => {
  if (values.length !== 5 || !validRuntimeRecordId(values[0]) ||
      values[1] !== values[0] || !validTimestamp(values[2]) ||
      !validTimestamp(values[3]) || !validCheckpointPayload(values[4])) return false;
  try {
    const payload = JSON.parse(values[4]);
    return payload.heartbeatId === values[0] &&
      payload.startedAt === values[2] && payload.updatedAt === values[3];
  } catch { return false; }
};
const validHeartbeatEventBulkInsertBindings = values => {
  if (values.length !== 1 || typeof values[0] !== 'string' || values[0].length > 1_100_000) return false;
  try {
    const events = JSON.parse(values[0]);
    if (!Array.isArray(events) || events.length < 1 || events.length > 18) return false;
    return events.every(event => {
      if (!event || typeof event !== 'object' || Array.isArray(event) ||
          !validRuntimeRecordId(event.id) || !validRuntimeRecordId(event.heartbeatId) ||
          !validTimestamp(event.at) || typeof event.payloadJson !== 'string' ||
          !validCheckpointPayload(event.payloadJson)) return false;
      const payload = JSON.parse(event.payloadJson);
      return payload.id === event.id && payload.heartbeatId === event.heartbeatId &&
        payload.at === event.at && typeof payload.type === 'string' && payload.type.trim().length > 0;
    });
  } catch { return false; }
};
const validUtcDay = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value) && Number.isFinite(Date.parse(`${value}T00:00:00.000Z`)) && new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
const validTimestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const RUNTIME_RECORD_TYPES = new Set([
  'job', 'action_intent', 'action_outcome', 'heartbeat_state', 'post_slot', 'action_submission',
  'notification', 'notification_scan_cursor', 'notification_page_cursor', 'notification_draft_pacing',
  'notification_comment_page_cursor', 'idea_use', 'idea_performance', 'post_draft', 'heartbeat_event',
  'heartbeat_report', 'ai_quota_lock', 'operation_mode'
]);
const validRuntimeRecordId = value => typeof value === 'string' && value.length > 0 && value.length <= 512 && !/[\u0000-\u001f]/u.test(value);
const validPublicActionSubmissionStartBindings = values => {
  if (values.length !== 12 || values[0] !== 'started' ||
      !validTimestamp(values[1]) || !validCheckpointPayload(values[2]) ||
      values[3] !== 'action_submission' || !validRuntimeRecordId(values[4]) ||
      values[5] !== 'prepared' || !validRuntimeRecordId(values[6]) ||
      values[7] !== values[4] ||
      !(values[8] === null || validRuntimeRecordId(values[8])) ||
      values[9] !== values[8] || values[10] !== values[6] ||
      !(values[11] === null || ['ordinaryComments', 'notificationReplies'].includes(values[11])) ||
      ((values[8] === null) !== (values[11] === null))) return false;
  try {
    const submission = JSON.parse(values[2]);
    return submission.state === 'started' && submission.actionId === values[4] &&
      submission.jobId === values[6] && submission.startedAt === values[1] &&
      (submission.usageReservationId ?? null) === values[8];
  } catch { return false; }
};
const validPublicActionCommunitySubmissionStartBindings = values => {
  if (values.length !== 14 || values[0] !== 'started' ||
      !validTimestamp(values[1]) || !validCheckpointPayload(values[2]) ||
      values[3] !== 'action_submission' || !validRuntimeRecordId(values[4]) ||
      values[5] !== 'prepared' || !validRuntimeRecordId(values[6]) ||
      !validRuntimeRecordId(values[7]) || values[8] !== values[6] ||
      !['follow-agent', 'thread-participation'].includes(values[9]) ||
      values[10] !== values[4] || values[11] !== values[6] ||
      !validUtcDay(values[12]) || values[12] !== values[1].slice(0, 10) ||
      values[13] !== values[9]) return false;
  try {
    const submission = JSON.parse(values[2]);
    return submission.state === 'started' && submission.actionId === values[4] &&
      submission.jobId === values[7] && submission.startedAt === values[1] &&
      (submission.usageReservationId ?? null) === null &&
      submission.communityReservationId === values[6];
  } catch { return false; }
};
const validHeartbeatLeaseAcquireBindings = values => {
  if (values.length !== 2 || !validTimestamp(values[1]) || !validCheckpointPayload(values[0])) return false;
  try {
    const state = JSON.parse(values[0]);
    return validRuntimeRecordId(state.activeRun?.runId) &&
      validTimestamp(state.activeRun?.startedAt) &&
      validTimestamp(state.activeRun?.leaseExpiresAt) &&
      state.activeRun.startedAt === values[1] &&
      state.recoveryAlarm === state.activeRun.leaseExpiresAt;
  } catch { return false; }
};
const validOperationModeVersionedUpdateBindings = values => {
  if (values.length !== 3 || !validCheckpointPayload(values[0]) ||
      !validTimestamp(values[1]) || !Number.isSafeInteger(values[2]) ||
      values[2] < 0 || values[2] >= Number.MAX_SAFE_INTEGER) return false;
  try {
    const state = JSON.parse(values[0]);
    return typeof state.mode === 'string' && state.mode.length > 0 &&
      Number.isSafeInteger(state.version) && state.version === values[2] + 1;
  } catch { return false; }
};
const validHeartbeatLeaseCompleteBindings = values => {
  if (values.length !== 3 || !validTimestamp(values[1]) ||
      !validRuntimeRecordId(values[2]) || !validCheckpointPayload(values[0])) return false;
  try {
    const state = JSON.parse(values[0]);
    return state.activeRun === null && state.lastRun?.runId === values[2] &&
      state.lastRun?.finishedAt === values[1] &&
      ['completed', 'failed', 'partial'].includes(state.lastRun?.status);
  } catch { return false; }
};
const validSubmittedPostAttemptCountBindings = values => {
  if (values.length !== 6 || !validUtcDay(values[0])) return false;
  const dayStartMs = Date.parse(values[0] + 'T00:00:00.000Z');
  const nextDay = new Date(dayStartMs + 86_400_000).toISOString().slice(0, 10);
  const afterNextDay = new Date(dayStartMs + 172_800_000).toISOString().slice(0, 10);
  return values[1] === nextDay && values[2] === values[0] && values[3] === nextDay &&
    values[4] === values[0] + 'T00:00:00.000Z' &&
    values[5] === afterNextDay + 'T00:00:00.000Z';
};
const validRuntimeRecordIdArrayJson = (value, maximum = 2000) => {
  if (typeof value !== 'string' || value.length > 1_100_000) return false;
  try {
    const ids = JSON.parse(value);
    return Array.isArray(ids) && ids.length <= maximum && ids.every(validRuntimeRecordId);
  } catch { return false; }
};
const RUNTIME_RECORD_LIST_TYPES = new Set(['idea_use', 'post_draft', 'heartbeat_report']);
const RUNTIME_RECORD_IDEMPOTENCY_TYPES = new Set(['job', 'action_intent']);
const RUNTIME_RECORD_SECONDARY_KEY_TYPES = new Set(['idea_use', 'post_draft']);
const RUNTIME_RECORD_TERTIARY_KEY_TYPES = new Set(['idea_use']);

function createHeartbeatDueJobQuerySqls() {
  const jobCandidateCte = `WITH candidate_jobs AS MATERIALIZED (
    SELECT * FROM rusty_runtime_records
    INDEXED BY idx_rusty_runtime_jobs_priority_due
    WHERE record_type='job'
    LIMIT 5001
  ),
  latest_intents AS MATERIALIZED (
    SELECT job.record_id AS job_id,
      (
        SELECT intent.record_id
        FROM rusty_runtime_records AS intent INDEXED BY idx_rusty_runtime_parent
        WHERE intent.record_type='action_intent'
          AND intent.parent_id=job.record_id
        ORDER BY intent.attempt_number DESC
        LIMIT 1
      ) AS intent_id
    FROM candidate_jobs AS job
  )`;
      const readbackReasonPlaceholders = READBACK_RECOVERY_HELD_JOB_REASONS.map(() => '?').join(',');
      const eligibleSql = `${jobCandidateCte}
        SELECT job.payload_json,
          (latest.intent_id IS NOT NULL) AS has_action_intent
        FROM candidate_jobs AS job
        LEFT JOIN latest_intents AS latest ON latest.job_id=job.record_id
        LEFT JOIN rusty_runtime_records AS latest_outcome
          ON latest_outcome.record_type='action_outcome' AND latest_outcome.record_id=latest.intent_id
        WHERE job.record_type='job'
        AND (job.state IN ('queued','deferred') OR
          (job.state='running' AND EXISTS (
            SELECT 1 FROM rusty_runtime_records AS submission
            WHERE submission.record_type='action_submission'
              AND submission.parent_id=job.record_id
              AND submission.state IN ('prepared','started','receipt-saved')
          )) OR
          -- A running public job with a saved intent but no submission marker
          -- was interrupted during preparation. Re-enter the selector so the
          -- heartbeat engine can perform GET-only reconciliation; it must not
          -- be stranded or treated as permission to POST again.
          (job.state='running' AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply')
            AND latest.intent_id IS NOT NULL
            AND NOT EXISTS (
              SELECT 1 FROM rusty_runtime_records AS submission
              WHERE submission.record_type='action_submission'
                AND submission.parent_id=job.record_id
            )) OR
          (job.state='held' AND (
            json_extract(job.payload_json,'$.reason') IN (${readbackReasonPlaceholders})
            OR (
              json_extract(job.payload_json,'$.reason')='stale-action-public-outcome-could-not-be-confirmed'
              AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply','thread-participation')
              AND EXISTS (
                SELECT 1 FROM rusty_runtime_records AS intent
                JOIN rusty_runtime_records AS submission
                  ON submission.record_type='action_submission'
                  AND submission.record_id=intent.record_id
                  AND submission.state IN ('prepared','started','receipt-saved')
                JOIN rusty_runtime_records AS outcome
                  ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
                WHERE intent.record_type='action_intent'
                  AND intent.parent_id=job.record_id
                  AND intent.record_id=job.record_id
                  AND json_extract(intent.payload_json,'$.intent.id')=intent.record_id
                  AND json_extract(intent.payload_json,'$.intent.idempotencyKey')=json_extract(job.payload_json,'$.idempotencyKey')
                  AND submission.parent_id=job.record_id
                  AND json_extract(intent.payload_json,'$.intent.kind')=json_extract(job.payload_json,'$.kind')
                  AND json_extract(submission.payload_json,'$.idempotencyKey')=json_extract(job.payload_json,'$.idempotencyKey')
                  AND json_extract(outcome.payload_json,'$.actionId')=intent.record_id
                  AND json_extract(outcome.payload_json,'$.idempotencyKey')=json_extract(job.payload_json,'$.idempotencyKey')
                  AND json_extract(outcome.payload_json,'$.resolution.state')='uncertain'
                  AND json_extract(outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
              )
            )
            OR (
              json_extract(job.payload_json,'$.reason')='public-action-intent-conflict'
              AND json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply')
              AND latest.intent_id IS NOT NULL
              AND (
                latest_outcome.record_id IS NULL
                OR (
                  json_extract(latest_outcome.payload_json,'$.resolution.state')='uncertain'
                  AND json_extract(latest_outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
                )
              )
            )
          )) OR (
            job.state='completed'
            AND json_extract(job.payload_json,'$.kind')='thread-participation'
            AND latest.intent_id IS NOT NULL
            AND json_extract(latest_outcome.payload_json,'$.resolution.state')='uncertain'
            AND json_extract(latest_outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
          ))
        AND (job.scheduled_at IS NULL OR job.scheduled_at<=?) AND (job.next_attempt_at IS NULL OR job.next_attempt_at<=?)
        -- Scheduled-post expiry and one-day carry-over use Europe/London dates in
        -- the heartbeat engine; a UTC date filter here would hide valid carry-over.
        -- Fresh notification replies still expire after 72 hours. The exact stale-action
        -- predicate above admits only a saved accepted/uncertain submission for GET readback.
        AND (
          COALESCE(json_extract(job.payload_json,'$.kind'),'')<>'notification-reply'
          OR datetime(COALESCE(json_extract(job.payload_json,'$.payload.notificationReceivedAt'),job.scheduled_at,job.created_at),'+72 hours')>=datetime(?)
          OR (job.state='held' AND json_extract(job.payload_json,'$.reason')='stale-action-public-outcome-could-not-be-confirmed')
        )
        -- Initial discussion comments have a 24-hour freshness window; following
        -- actions use the same six-hour evidence freshness enforced by the executor.
        AND (
          COALESCE(json_extract(job.payload_json,'$.kind'),'') NOT IN ('thread-participation','ordinary-comment')
          OR (job.state='completed' AND json_extract(job.payload_json,'$.kind')='thread-participation')
          OR datetime(COALESCE(job.scheduled_at,job.created_at),'+24 hours')>=datetime(?)
          OR (job.state='held' AND json_extract(job.payload_json,'$.reason')='stale-action-public-outcome-could-not-be-confirmed')
        )
        AND (COALESCE(json_extract(job.payload_json,'$.kind'),'')<>'follow-agent' OR
          datetime(COALESCE(json_extract(job.payload_json,'$.payload.followingStateObservedAt'),job.scheduled_at,job.created_at),'+6 hours')>=datetime(?))`;
      const recoveryReasonPlaceholders = RECOVERABLE_HELD_JOB_REASONS.map(() => '?').join(',');
      const recoveryPredicate = `(
        latest.intent_id IS NOT NULL
        OR json_extract(job.payload_json,'$.reason')='retrying-readback-only-recovery'
        OR json_extract(job.payload_json,'$.reason') IN (${recoveryReasonPlaceholders})
      )`;
      const dueOrder = `ORDER BY job.priority ASC,
        COALESCE(job.scheduled_at,job.created_at) ASC,job.record_id ASC LIMIT ?`;
  return {
    fresh: `${eligibleSql} AND NOT ${recoveryPredicate} ${dueOrder}`,
    recovery: `${eligibleSql} AND ${recoveryPredicate} ${dueOrder}`,
    higherPriorityRecovery: `${eligibleSql} AND ${recoveryPredicate} AND job.priority < ? ${dueOrder}`
  };
}

function validHeartbeatDueJobReadBindings(values, withPriority = false) {
  const limitIndex = withPriority ? 28 : 27;
  if (!Array.isArray(values) || values.length !== limitIndex + 1 ||
      !READBACK_RECOVERY_HELD_JOB_REASONS.every((reason, index) => values[index] === reason)) return false;
  const timestampStart = READBACK_RECOVERY_HELD_JOB_REASONS.length;
  const timestamp = values[timestampStart];
  if (!validTimestamp(timestamp) ||
      !values.slice(timestampStart, timestampStart + 5).every(value => value === timestamp)) return false;
  const recoveryStart = timestampStart + 5;
  if (!RECOVERABLE_HELD_JOB_REASONS.every((reason, index) => values[recoveryStart + index] === reason)) return false;
  if (withPriority && (!Number.isSafeInteger(values[27]) || values[27] <= 1)) return false;
  return Number.isSafeInteger(values[limitIndex]) && values[limitIndex] >= 1 && values[limitIndex] <= 500;
}

export function createD1HeartbeatStatusReportQueryCatalogue() {
  return createD1QueryCatalogue([{
    id: 'heartbeat-report-upsert-returning',
    sql: HEARTBEAT_REPORT_UPSERT_RETURNING_SQL,
    validateBindings: validHeartbeatReportWriteBindings
  }], { requireCostBounds: true });
}

export function createD1HeartbeatReservationQueryCatalogue(extraEntries = []) {
  return createD1QueryCatalogue([
    { id: 'heartbeat-usage-reservation-initialise', sql: USAGE_RESERVATION_DAILY_INITIALISE_SQL,
      validateBindings: values => values.length === 6 && validUtcDay(values[0]) &&
        validTimestamp(values[1]) && values[1] === values[2] &&
        values[3] === values[0] && values[4] === values[0] && values[5] === values[0] },
    { id: 'heartbeat-usage-reservation-increment', sql: USAGE_RESERVATION_DAILY_INCREMENT_SQL,
      validateBindings: values => values.length === 2 && validTimestamp(values[0]) && validUtcDay(values[1]) },
    { id: 'heartbeat-ai-invocation-initialise', sql: AI_INVOCATION_DAILY_INITIALISE_SQL,
      validateBindings: values => values.length === 7 && validUtcDay(values[0]) &&
        values[1] === values[0] && validTimestamp(values[2]) && values[2] === values[3] &&
        values[4] === values[0] && values[5] === values[0] && values[6] === values[0] },
    { id: 'heartbeat-ai-invocation-increment', sql: AI_INVOCATION_DAILY_INCREMENT_SQL,
      validateBindings: values => values.length === 2 && validTimestamp(values[0]) && validUtcDay(values[1]) },
    { id: 'heartbeat-public-action-submission-start-write', sql: HEARTBEAT_PUBLIC_ACTION_SUBMISSION_START_SQL,
      validateBindings: validPublicActionSubmissionStartBindings },
    { id: 'heartbeat-public-action-community-submission-start-write', sql: HEARTBEAT_PUBLIC_ACTION_COMMUNITY_SUBMISSION_START_SQL,
      validateBindings: validPublicActionCommunitySubmissionStartBindings },
    { id: 'heartbeat-lease-acquire-write', sql: HEARTBEAT_LEASE_ACQUIRE_SQL,
      validateBindings: validHeartbeatLeaseAcquireBindings },
    { id: 'heartbeat-lease-complete-write', sql: HEARTBEAT_LEASE_COMPLETE_SQL,
      validateBindings: validHeartbeatLeaseCompleteBindings },
    { id: 'heartbeat-notification-page-checkpoint', sql: NOTIFICATION_CHECKPOINT_SQL,
      validateBindings: values => values.length === 4 && values[0] === 'notification_page_cursor' &&
        validTimestamp(values[1]) && values[1] === values[2] && validCheckpointPayload(values[3]) },
    { id: 'heartbeat-notification-scan-checkpoint', sql: NOTIFICATION_CHECKPOINT_SQL,
      validateBindings: values => values.length === 4 && values[0] === 'notification_scan_cursor' &&
        validTimestamp(values[1]) && values[1] === values[2] && validCheckpointPayload(values[3]) },
    { id: 'heartbeat-notification-expiry-job', sql: NOTIFICATION_EXPIRY_JOB_SQL,
      validateBindings: values => values.length === 9 && nullableString(values[0]) && values[1] === 'failed' &&
        nullableNumber(values[2]) && nullableString(values[3]) && validTimestamp(values[4]) &&
        validCheckpointPayload(values[5]) && typeof values[6] === 'string' && values[6].length > 0 &&
        ['queued', 'deferred', 'held'].includes(values[7]) && nullableString(values[8]) },
    { id: 'heartbeat-notification-expiry-record', sql: NOTIFICATION_EXPIRY_RECORD_SQL,
      validateBindings: values => values.length === 3 && validTimestamp(values[0]) &&
        validCheckpointPayload(values[1]) && typeof values[2] === 'string' && values[2].length > 0 },
    { id: 'heartbeat-runtime-record-by-type-secondary-key-read', sql: HEARTBEAT_RUNTIME_RECORD_BY_TYPE_SECONDARY_KEY_READ_SQL,
      validateBindings: values => values.length === 2 && RUNTIME_RECORD_SECONDARY_KEY_TYPES.has(values[0]) && validRuntimeRecordId(values[1]) },
    { id: 'heartbeat-runtime-record-by-type-tertiary-key-read', sql: HEARTBEAT_RUNTIME_RECORD_BY_TYPE_TERTIARY_KEY_READ_SQL,
      validateBindings: values => values.length === 2 && RUNTIME_RECORD_TERTIARY_KEY_TYPES.has(values[0]) && validRuntimeRecordId(values[1]) },
    { id: 'heartbeat-runtime-record-by-type-idempotency-read', sql: HEARTBEAT_RUNTIME_RECORD_BY_TYPE_IDEMPOTENCY_READ_SQL,
      validateBindings: values => values.length === 2 && RUNTIME_RECORD_IDEMPOTENCY_TYPES.has(values[0]) && validRuntimeRecordId(values[1]) },
    { id: 'heartbeat-runtime-records-by-type-list', sql: HEARTBEAT_RUNTIME_RECORDS_BY_TYPE_LIST_SQL,
      validateBindings: values => values.length === 2 && RUNTIME_RECORD_LIST_TYPES.has(values[0]) &&
        Number.isSafeInteger(values[1]) && values[1] >= 1 && values[1] <= 2000 },
    { id: 'heartbeat-jobs-by-ids-read', sql: HEARTBEAT_JOBS_BY_IDS_READ_SQL,
      validateBindings: values => values.length === 1 && validRuntimeRecordIdArrayJson(values[0], 90) },
    { id: 'heartbeat-outstanding-jobs-read', sql: HEARTBEAT_OUTSTANDING_JOBS_READ_SQL,
      validateBindings: values => values.length === 1 && Number.isSafeInteger(values[0]) &&
        values[0] >= 1 && values[0] <= 2000 },
    { id: 'heartbeat-held-jobs-read', sql: HEARTBEAT_HELD_JOBS_READ_SQL,
      validateBindings: values => values.length === 1 && Number.isSafeInteger(values[0]) &&
        values[0] >= 1 && values[0] <= 2000 },
    { id: 'heartbeat-daily-usage-reservation-window-read', sql: HEARTBEAT_DAILY_USAGE_RESERVATION_WINDOW_READ_SQL,
      validateBindings: values => values.length === 1 && validUtcDay(values[0]) },
    { id: 'heartbeat-pending-public-action-submissions-read', sql: HEARTBEAT_PENDING_PUBLIC_ACTION_SUBMISSIONS_READ_SQL,
      validateBindings: values => values.length === 2 && validTimestamp(values[0]) &&
        Number.isSafeInteger(values[1]) && values[1] >= 1 && values[1] <= 50 },
    { id: 'heartbeat-submitted-post-attempt-count-read', sql: HEARTBEAT_SUBMITTED_POST_ATTEMPT_COUNT_READ_SQL,
      validateBindings: validSubmittedPostAttemptCountBindings },
    { id: 'heartbeat-public-action-states-for-jobs-read', sql: HEARTBEAT_PUBLIC_ACTION_STATES_FOR_JOBS_READ_SQL,
      validateBindings: values => values.length === 1 && validRuntimeRecordIdArrayJson(values[0], 90) },
    { id: 'heartbeat-job-candidate-window-read', sql: HEARTBEAT_JOB_CANDIDATE_WINDOW_SQL,
      validateBindings: values => values.length === 1 && values[0] === 5001 },
    { id: 'heartbeat-stale-running-jobs-read', sql: HEARTBEAT_STALE_RUNNING_JOBS_READ_SQL,
      validateBindings: values => values.length === 0 },
    { id: 'heartbeat-stale-usage-reservation-candidates-read', sql: HEARTBEAT_STALE_USAGE_RESERVATION_CANDIDATES_READ_SQL,
      validateBindings: values => values.length === 0 },
    { id: 'heartbeat-stale-community-reservation-candidates-read', sql: HEARTBEAT_STALE_COMMUNITY_RESERVATION_CANDIDATES_READ_SQL,
      validateBindings: values => values.length === 0 },
    { id: 'heartbeat-stale-action-intent-owners-read', sql: HEARTBEAT_STALE_ACTION_INTENT_OWNERS_READ_SQL,
      validateBindings: values => values.length === 5 &&
        validTimestamp(values[0]) && validRuntimeRecordIdArrayJson(values[1]) &&
        values[2] === values[0] &&
        validRuntimeRecordIdArrayJson(values[3]) && validRuntimeRecordIdArrayJson(values[4]) },
    { id: 'heartbeat-recoverable-held-jobs-read', sql: HEARTBEAT_RECOVERABLE_HELD_JOBS_READ_SQL,
      validateBindings: values => values.length === RECOVERABLE_HELD_JOB_KINDS.length +
        RECOVERABLE_HELD_JOB_REASONS.length + 3 &&
        RECOVERABLE_HELD_JOB_KINDS.every((kind, index) => values[index] === kind) &&
        RECOVERABLE_HELD_JOB_REASONS.every((reason, index) =>
          values[RECOVERABLE_HELD_JOB_KINDS.length + index] === reason) &&
        validTimestamp(values[values.length - 3]) &&
        values[values.length - 2] === values[values.length - 3] &&
        Number.isSafeInteger(values[values.length - 1]) &&
        values[values.length - 1] >= 1 && values[values.length - 1] <= 2000 },
    { id: 'heartbeat-public-action-intent-history-read', sql: HEARTBEAT_PUBLIC_ACTION_INTENT_HISTORY_SQL,
      validateBindings: values => values.length === 3 && values[0] === 'action_intent' &&
        validRuntimeRecordId(values[1]) && values[2] === 1001 },
    { id: 'heartbeat-usage-reservation-by-id-read', sql: HEARTBEAT_USAGE_RESERVATION_BY_ID_SQL,
      validateBindings: values => values.length === 1 && validRuntimeRecordId(values[0]) },
    { id: 'heartbeat-usage-reservation-for-action-read', sql: HEARTBEAT_USAGE_RESERVATION_FOR_ACTION_SQL,
      validateBindings: values => values.length === 1 && validRuntimeRecordId(values[0]) },
    { id: 'heartbeat-pending-usage-reservation-for-action-read', sql: HEARTBEAT_PENDING_USAGE_RESERVATION_FOR_ACTION_SQL,
      validateBindings: values => values.length === 4 && validRuntimeRecordId(values[0]) &&
        validRuntimeRecordId(values[1]) && ['ordinaryComments', 'notificationReplies'].includes(values[2]) &&
        values[3] === 'pending' },
    { id: 'heartbeat-usage-reservation-settle-write', sql: HEARTBEAT_USAGE_RESERVATION_SETTLE_SQL,
      validateBindings: values => values.length === 4 && typeof values[0] === 'number' &&
        Number.isFinite(values[0]) && values[0] >= 0 && (values[1] === null || ['measured', 'estimated'].includes(values[1])) &&
        validTimestamp(values[2]) && validRuntimeRecordId(values[3]) },
    { id: 'heartbeat-usage-reservation-mark-unknown-write', sql: HEARTBEAT_USAGE_RESERVATION_MARK_UNKNOWN_SQL,
      validateBindings: values => values.length === 2 && validTimestamp(values[0]) && validRuntimeRecordId(values[1]) },
    { id: 'heartbeat-budget-snapshots-read', sql: HEARTBEAT_BUDGET_SNAPSHOTS_READ_SQL,
      validateBindings: values => values.length === 2 && validUtcDay(values[0]) && values[1] === values[0] },
    { id: 'heartbeat-budget-snapshots-no-legacy-read', sql: HEARTBEAT_BUDGET_SNAPSHOTS_NO_LEGACY_READ_SQL,
      validateBindings: values => values.length === 1 && validUtcDay(values[0]) },
    { id: 'heartbeat-budget-snapshot-read', sql: HEARTBEAT_BUDGET_SNAPSHOT_READ_SQL,
      validateBindings: values => values.length === 3 && validUtcDay(values[0]) &&
        typeof values[1] === 'string' && /^[a-z][A-Za-z0-9]{0,63}$/u.test(values[1]) && values[2] === values[0] },
    { id: 'heartbeat-budget-snapshot-no-legacy-read', sql: HEARTBEAT_BUDGET_SNAPSHOT_NO_LEGACY_READ_SQL,
      validateBindings: values => values.length === 2 && validUtcDay(values[0]) &&
        typeof values[1] === 'string' && /^[a-z][A-Za-z0-9]{0,63}$/u.test(values[1]) },
    { id: 'heartbeat-ai-usage-report-read', sql: HEARTBEAT_AI_USAGE_REPORT_READ_SQL,
      validateBindings: values => values.length === 1 && validUtcDay(values[0]) },
    { id: 'heartbeat-post-slots-by-day-read', sql: HEARTBEAT_POST_SLOTS_BY_DAY_READ_SQL,
      validateBindings: values => values.length === 1 && validUtcDay(values[0]) },
    { id: 'heartbeat-pending-notifications-read', sql: HEARTBEAT_PENDING_NOTIFICATIONS_READ_SQL,
      validateBindings: values => values.length === 1 && Number.isSafeInteger(values[0]) &&
        values[0] >= 1 && values[0] <= 500 },
    { id: 'heartbeat-pending-notifications-with-jobs-read', sql: HEARTBEAT_PENDING_NOTIFICATIONS_WITH_JOBS_READ_SQL,
      validateBindings: values => values.length === 1 && Number.isSafeInteger(values[0]) &&
        values[0] >= 1 && values[0] <= 500 },
    { id: 'heartbeat-notifications-by-ids-read', sql: HEARTBEAT_NOTIFICATIONS_BY_IDS_READ_SQL,
      validateBindings: values => values.length === 1 && validRuntimeRecordIdArrayJson(values[0], 90) },
    { id: 'heartbeat-notification-comment-page-states-by-ids-read', sql: HEARTBEAT_NOTIFICATION_COMMENT_PAGE_STATES_BY_IDS_READ_SQL,
      validateBindings: values => values.length === 2 && values[0] === 'notification_comment_page_cursor' &&
        validRuntimeRecordIdArrayJson(values[1], 90) },
    { id: 'heartbeat-open-jobs-read', sql: HEARTBEAT_OPEN_JOBS_READ_SQL,
      validateBindings: values => values.length === RECOVERABLE_HELD_JOB_REASONS.length + 1 &&
        RECOVERABLE_HELD_JOB_REASONS.every((reason, index) => values[index] === reason) &&
        Number.isSafeInteger(values[RECOVERABLE_HELD_JOB_REASONS.length]) &&
        values[RECOVERABLE_HELD_JOB_REASONS.length] >= 1 &&
        values[RECOVERABLE_HELD_JOB_REASONS.length] <= 2000 },
    { id: 'heartbeat-due-jobs-fresh-read', sql: createHeartbeatDueJobQuerySqls().fresh,
      validateBindings: values => validHeartbeatDueJobReadBindings(values) },
    { id: 'heartbeat-due-jobs-recovery-read', sql: createHeartbeatDueJobQuerySqls().recovery,
      validateBindings: values => validHeartbeatDueJobReadBindings(values) },
    { id: 'heartbeat-due-jobs-higher-priority-recovery-read', sql: createHeartbeatDueJobQuerySqls().higherPriorityRecovery,
      validateBindings: values => validHeartbeatDueJobReadBindings(values, true) },
    { id: 'heartbeat-pending-usage-reservation-for-job-read', sql: HEARTBEAT_PENDING_USAGE_RESERVATION_FOR_JOB_READ_SQL,
      validateBindings: values => values.length === 2 && validRuntimeRecordId(values[0]) &&
        typeof values[1] === 'string' && /^[a-z][A-Za-z0-9]{0,63}$/u.test(values[1]) },
    { id: 'heartbeat-pending-notification-comment-page-states-read', sql: HEARTBEAT_PENDING_NOTIFICATION_COMMENT_PAGE_STATES_READ_SQL,
      validateBindings: values => values.length === 2 && values[0] === 'notification_comment_page_cursor' &&
        Number.isSafeInteger(values[1]) && values[1] >= 1 && values[1] <= 500 },
    { id: 'heartbeat-events-by-ids-read', sql: HEARTBEAT_EVENTS_BY_IDS_READ_SQL,
      validateBindings: values => values.length === 1 && validRuntimeRecordIdArrayJson(values[0], 90) },
    { id: 'heartbeat-events-by-parent-read', sql: HEARTBEAT_EVENTS_BY_PARENT_READ_SQL,
      validateBindings: values => values.length === 2 && validRuntimeRecordId(values[0]) &&
        Number.isSafeInteger(values[1]) && values[1] >= 1 && values[1] <= 2000 },
    { id: 'heartbeat-public-action-history-read', sql: HEARTBEAT_PUBLIC_ACTION_HISTORY_READ_SQL,
      validateBindings: values => values.length === 1 && Number.isSafeInteger(values[0]) &&
        values[0] >= 1 && values[0] <= 200 },
    { id: 'heartbeat-recent-public-comments-read', sql: HEARTBEAT_RECENT_PUBLIC_COMMENTS_READ_SQL,
      validateBindings: values => values.length === 1 && Number.isSafeInteger(values[0]) &&
        values[0] >= 1 && values[0] <= 50 },
    { id: 'heartbeat-notification-draft-pacing-release-write', sql: HEARTBEAT_NOTIFICATION_DRAFT_PACING_RELEASE_SQL,
      validateBindings: values => values.length === 3 && values[0] === 'notification_draft_pacing' &&
        values[1] === 'singleton' && validTimestamp(values[2]) },
    { id: 'heartbeat-shared-comment-reply-budget-snapshot-read', sql: HEARTBEAT_SHARED_COMMENT_REPLY_BUDGET_SNAPSHOT_READ_SQL,
      validateBindings: values => values.length === 4 && validUtcDay(values[0]) &&
        values[1] === values[0] && values[2] === values[0] && values[3] === values[0] },
    { id: 'heartbeat-operation-mode-versioned-update-write', sql: HEARTBEAT_OPERATION_MODE_VERSIONED_UPDATE_SQL,
      validateBindings: validOperationModeVersionedUpdateBindings },
    { id: 'heartbeat-notification-comment-page-state-delete-write', sql: HEARTBEAT_NOTIFICATION_COMMENT_PAGE_STATE_DELETE_SQL,
      validateBindings: values => values.length === 2 && values[0] === 'notification_comment_page_cursor' &&
        validRuntimeRecordId(values[1]) },
    { id: 'heartbeat-link-notification-reply-job-write', sql: HEARTBEAT_LINK_NOTIFICATION_REPLY_JOB_SQL,
      validateBindings: values => values.length === 4 && validCheckpointPayload(values[0]) &&
        validTimestamp(values[1]) && validRuntimeRecordId(values[2]) && validRuntimeRecordId(values[3]) },
    { id: 'heartbeat-retire-notification-write', sql: HEARTBEAT_RETIRE_NOTIFICATION_SQL,
      validateBindings: values => values.length === 3 && validCheckpointPayload(values[0]) &&
        validTimestamp(values[1]) && validRuntimeRecordId(values[2]) },
    { id: 'heartbeat-acknowledge-notification-write', sql: HEARTBEAT_ACKNOWLEDGE_NOTIFICATION_SQL,
      validateBindings: values => values.length === 3 && validCheckpointPayload(values[0]) &&
        validTimestamp(values[1]) && validRuntimeRecordId(values[2]) },
    { id: 'heartbeat-action-submission-state-update-write', sql: HEARTBEAT_ACTION_SUBMISSION_STATE_UPDATE_SQL,
      validateBindings: values => values.length === 6 &&
        ((values[0] === 'receipt-saved' && values[5] === 'started') ||
          (values[0] === 'readback-saved' && ['prepared', 'started', 'receipt-saved'].includes(values[5]))) &&
        validTimestamp(values[1]) && validCheckpointPayload(values[2]) &&
        values[3] === 'action_submission' && validRuntimeRecordId(values[4]) },
    { id: 'heartbeat-event-insert-returning', sql: HEARTBEAT_EVENT_INSERT_RETURNING_SQL,
      validateBindings: validHeartbeatEventWriteBindings },
    { id: 'heartbeat-report-upsert-returning', sql: HEARTBEAT_REPORT_UPSERT_RETURNING_SQL,
      validateBindings: validHeartbeatReportWriteBindings },
    { id: 'heartbeat-events-bulk-insert', sql: HEARTBEAT_EVENTS_BULK_INSERT_SQL,
      validateBindings: validHeartbeatEventBulkInsertBindings },
    { id: 'heartbeat-runtime-record-by-type-id-read', sql: HEARTBEAT_RUNTIME_RECORD_BY_TYPE_ID_READ_SQL,
      validateBindings: values => values.length === 2 && RUNTIME_RECORD_TYPES.has(values[0]) && validRuntimeRecordId(values[1]) },
    { id: 'heartbeat-runtime-record-insert', sql: HEARTBEAT_RUNTIME_RECORD_INSERT_SQL,
      validateBindings: values => values.length === 17 && RUNTIME_RECORD_TYPES.has(values[0]) &&
        validRuntimeRecordId(values[1]) && nullableString(values[2]) && nullableString(values[3]) &&
        nullableString(values[4]) && nullableString(values[5]) &&
        (values[6] === null || Number.isSafeInteger(values[6]) && values[6] >= 0) &&
        nullableString(values[7]) && nullableNumber(values[8]) &&
        (values[9] === null || validTimestamp(values[9])) &&
        (values[10] === null || validTimestamp(values[10])) &&
        (values[11] === null || validUtcDay(values[11])) &&
        nullableString(values[12]) &&
        (values[13] === null || Number.isFinite(values[13]) && values[13] >= 0) &&
        validTimestamp(values[14]) && validTimestamp(values[15]) && validCheckpointPayload(values[16]) },
    { id: 'heartbeat-runtime-record-replace', sql: HEARTBEAT_RUNTIME_RECORD_REPLACE_SQL,
      validateBindings: values => values.length === 16 && nullableString(values[0]) &&
        nullableString(values[1]) && nullableString(values[2]) && nullableString(values[3]) &&
        (values[4] === null || Number.isSafeInteger(values[4]) && values[4] >= 0) &&
        nullableString(values[5]) && nullableNumber(values[6]) &&
        (values[7] === null || validTimestamp(values[7])) &&
        (values[8] === null || validTimestamp(values[8])) &&
        (values[9] === null || validUtcDay(values[9])) &&
        nullableString(values[10]) &&
        (values[11] === null || Number.isFinite(values[11]) && values[11] >= 0) &&
        validTimestamp(values[12]) && validCheckpointPayload(values[13]) &&
        RUNTIME_RECORD_TYPES.has(values[14]) && validRuntimeRecordId(values[15]) },
    { id: 'heartbeat-research-record-save', sql: HEARTBEAT_RESEARCH_RECORD_SAVE_SQL,
      validateBindings: values => values.length === 7 &&
        typeof values[0] === 'string' && values[0].length > 0 &&
        typeof values[1] === 'string' && values[1].length > 0 &&
        typeof values[2] === 'string' && values[2].length > 0 &&
        nullableString(values[3]) && validTimestamp(values[4]) &&
        validTimestamp(values[5]) && validCheckpointPayload(values[6]) },
    ...Array.from({ length: 3 }, (_, index) => {
      const chainDepth = index + 1;
      return [false, true].flatMap(includeLegacyCommunity =>
        [false, true].map(includeSharedCommentGuard => ({
          id: 'heartbeat-usage-reservation-insert-' + chainDepth + '-' +
            Number(includeLegacyCommunity) + '-' + Number(includeSharedCommentGuard),
          sql: createUsageReservationInsertSql(chainDepth, includeLegacyCommunity, includeSharedCommentGuard),
          validateBindings: values => validUsageReservationInsertBindings(
            values, chainDepth, includeLegacyCommunity, includeSharedCommentGuard
          )
        }))
      );
    }).flat(),
    ...extraEntries
  ], { requireCostBounds: true });
}

export async function saveD1HeartbeatStatusReport(db, report) {
  if (!db || typeof db.prepareAdmitted !== 'function') {
    throw new TypeError('A metered D1 binding is required for the status-only heartbeat report');
  }
  if (!report || typeof report !== 'object' || Array.isArray(report) ||
      typeof report.heartbeatId !== 'string' ||
      !/^rusty-online-\d{17}$/u.test(report.heartbeatId) ||
      !validTimestamp(report.startedAt) || !validTimestamp(report.updatedAt)) {
    throw new TypeError('The status-only heartbeat report is invalid');
  }
  const payloadJson = JSON.stringify(report);
  const result = await db.prepareAdmitted(
    'heartbeat-report-upsert-returning',
    report.heartbeatId,
    report.heartbeatId,
    report.startedAt,
    report.updatedAt,
    payloadJson
  ).all();
  const rows = Array.isArray(result?.results) ? result.results : [];
  if (!rows.some(row => row?.payload_json === payloadJson)) {
    throw new Error('heartbeat-status-report-not-confirmed');
  }
  return Object.freeze({ status: 'saved', heartbeatId: report.heartbeatId });
}

export const RECOVERABLE_HELD_JOB_KINDS = Object.freeze([
  'follow-agent', 'thread-participation', 'post', 'ordinary-comment', 'notification-reply'
]);
export const RECOVERABLE_HELD_JOB_REASONS = Object.freeze([
  'reused-reservation-readback-unavailable-or-not-authoritative',
  'reused-reservation-not-visible-after-accepted-or-unknown-transport',
  'community-action-budget-transition-not-confirmed',
  'community-action-outcome-save-not-confirmed',
  'conversation-record-save-not-confirmed',
  'community-action-recovery-could-not-be-confirmed',
  'public-action-outcome-uncertain',
  'public-action-intent-conflict',
  'public-readback-unavailable',
  'public-readback-not-confirmed',
  'comment-visible-verification-pending',
  'public-readback-confirmed-verification-pending',
  'stale-action-public-outcome-could-not-be-confirmed',
  'ai-post-ai-provider-error',
  'ai-post-ai-response-output-limited',
  'ai-post-writing-quality-rejected',
  'scheduled-post-slot-expired'
]);

const HEARTBEAT_RECOVERABLE_HELD_JOBS_READ_SQL = `WITH held_candidates AS (
          SELECT record_type,record_id,payload_json,state,priority,scheduled_at,created_at,next_attempt_at
          FROM rusty_runtime_records INDEXED BY idx_rusty_runtime_held_jobs_due
          WHERE record_type='job' AND state='held'
          ORDER BY priority ASC,COALESCE(scheduled_at,created_at) ASC,record_id ASC
          LIMIT 2000
        )
        SELECT job.payload_json FROM held_candidates AS job
        WHERE job.record_type='job' AND job.state='held'
        AND json_extract(job.payload_json,'$.kind') IN (${RECOVERABLE_HELD_JOB_KINDS.map(() => '?').join(',')})
        AND json_extract(job.payload_json,'$.reason') IN (${RECOVERABLE_HELD_JOB_REASONS.map(() => '?').join(',')})
        AND (job.scheduled_at IS NULL OR job.scheduled_at<=?)
        AND (job.next_attempt_at IS NULL OR job.next_attempt_at<=?)
        AND (
          json_extract(job.payload_json,'$.reason')<>'stale-action-public-outcome-could-not-be-confirmed'
          OR (
            json_extract(job.payload_json,'$.kind') IN ('post','ordinary-comment','notification-reply','thread-participation')
            AND EXISTS (
              SELECT 1 FROM rusty_runtime_records AS intent
              JOIN rusty_runtime_records AS submission
                ON submission.record_type='action_submission'
                AND submission.record_id=intent.record_id
                AND submission.parent_id=job.record_id
                AND submission.state IN ('prepared','started','receipt-saved')
              JOIN rusty_runtime_records AS outcome
                ON outcome.record_type='action_outcome' AND outcome.record_id=intent.record_id
              WHERE intent.record_type='action_intent'
                AND intent.parent_id=job.record_id
                AND intent.record_id=job.record_id
                AND json_extract(intent.payload_json,'$.intent.id')=intent.record_id
                AND json_extract(intent.payload_json,'$.intent.idempotencyKey')=json_extract(job.payload_json,'$.idempotencyKey')
                AND json_extract(intent.payload_json,'$.intent.kind')=json_extract(job.payload_json,'$.kind')
                AND json_extract(submission.payload_json,'$.idempotencyKey')=json_extract(job.payload_json,'$.idempotencyKey')
                AND json_extract(outcome.payload_json,'$.actionId')=intent.record_id
                AND json_extract(outcome.payload_json,'$.idempotencyKey')=json_extract(job.payload_json,'$.idempotencyKey')
                AND json_extract(outcome.payload_json,'$.resolution.state')='uncertain'
                AND json_extract(outcome.payload_json,'$.transportOutcome') IN ('accepted','timeout','unknown-before-recovery')
            )
            -- Exact saved accepted/uncertain actions are verification-only here.
            -- Their original reply/discussion freshness windows do not block GET readback.
          )
        )
        -- This is a listing for recovery diagnostics. Actual execution is
        -- gated by listOpenJobs and the heartbeat's saved-intent/outcome check.
        ORDER BY job.priority ASC,COALESCE(job.scheduled_at,job.created_at) ASC,job.record_id ASC LIMIT ?`;
export const READBACK_RECOVERY_HELD_JOB_REASONS = Object.freeze([
  'public-readback-not-confirmed',
  'public-readback-unavailable',
  'reused-reservation-readback-unavailable-or-not-authoritative',
  'comment-visible-verification-pending',
  'public-readback-confirmed-verification-pending'
]);

function assertDatabase(db) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('Cloudflare D1 binding is required');
}
function text(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError(`${field} must be non-empty`);
  return value.trim();
}
function iso(value, field) {
  const ms = Date.parse(value);
  if (!Number.isFinite(ms)) throw new TypeError(`${field} must be a valid date`);
  return new Date(ms).toISOString();
}

function naturalHeartbeatSlotAt(value) {
  const date = new Date(Date.parse(value));
  if (!Number.isFinite(date.getTime())) throw new TypeError('heartbeat slot time must be valid');
  const minute = date.getUTCMinutes();
  if (minute >= 45) date.setUTCMinutes(45, 0, 0);
  else if (minute >= 15) date.setUTCMinutes(15, 0, 0);
  else {
    date.setUTCHours(date.getUTCHours() - 1);
    date.setUTCMinutes(45, 0, 0);
  }
  return date.toISOString();
}
function parse(row) {
  if (!row) return null;
  try { return JSON.parse(row.payload_json); }
  catch { throw new Error('runtime-record-json-is-invalid'); }
}
function same(a, b) {
  // D1 stores JSON. Match JSON's number normalisation so NaN/Infinity compare
  // as null and -0 compares as 0 after a readback.
  if (typeof a === 'number' && !Number.isFinite(a)) a = null;
  if (typeof b === 'number' && !Number.isFinite(b)) b = null;
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  const array = Array.isArray(a);
  if (array !== Array.isArray(b)) return false;
  if (array) {
    if (a.length !== b.length) return false;
    for (let index = 0; index < a.length; index += 1) {
      if (!same(a[index], b[index])) return false;
    }
    return true;
  }
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    if (!Object.prototype.hasOwnProperty.call(b, key) || !same(a[key], b[key])) return false;
  }
  return true;
}
function positive(value, field, max = 1000) {
  if (!Number.isInteger(value) || value < 1 || value > max) throw new TypeError(`${field} must be an integer from 1 to ${max}`);
  return value;
}
function clone(value) { return value === undefined ? undefined : structuredClone(value); }

export function createD1HeartbeatRepository(db, { limits, clock = () => new Date().toISOString() } = {}) {
  assertDatabase(db);
  if (!limits || typeof limits !== 'object' || !Object.keys(limits).length) throw new TypeError('validated resource limits are required');
  if (typeof clock !== 'function') throw new TypeError('clock function is required');

  const localQueryCatalogue = createD1HeartbeatReservationQueryCatalogue(createD1ResearchQueryCatalogueEntries());
  const allAdmitted = async (queryId, ...values) => {
    const statement = typeof db.prepareAdmitted === 'function'
      ? db.prepareAdmitted(queryId, ...values)
      : db.prepare(localQueryCatalogue.admit(queryId, values)).bind(...values);
    const result = await statement.all();
    if (!Array.isArray(result?.results)) throw new Error('d1-admitted-query-result-unavailable');
    return result.results;
  };
  const firstAdmitted = async (queryId, ...values) => (await allAdmitted(queryId, ...values))[0] ?? null;
  const runAdmitted = async (queryId, ...values) => {
    const statement = typeof db.prepareAdmitted === 'function'
      ? db.prepareAdmitted(queryId, ...values)
      : db.prepare(localQueryCatalogue.admit(queryId, values)).bind(...values);
    return statement.run();
  };
  const maxJobCandidates = 5000;
  const jobCandidatePredicate = `record_type='job' AND (
    state IN ('queued','deferred','running','held')
    OR (state='completed' AND json_extract(payload_json,'$.kind')='thread-participation')
  )`;
  async function assertBoundedJobCandidateSet() {
    // Bound the entire job history using the already-deployed 0007 index.
    // This is deliberately stricter than counting only eligible states: it
    // avoids relying on an unapplied candidate-only partial index or scanning
    // arbitrarily many completed/non-candidate jobs before finding 5,001 hits.
    const candidates = await allAdmitted('heartbeat-job-candidate-window-read', maxJobCandidates + 1);
    if (candidates.length > maxJobCandidates) {
      throw new Error('job-candidate-history-overflow');
    }
  }
  const community = createD1CommunityActionBudgetRepository(db);
  const maxDailyUsageReservationAttempts = 1000;
  // Sum of the bounded AI_DAILY_WORKLOAD call allowances in runtime-factory.js.
  // This is an independent invocation ceiling; usage settlements never refund it.
  const maxDailyAiInvocations = AI_DAILY_INVOCATION_LIMIT;
  const maxUsageReservationChainDepth = 3;
  async function reserveDailyUsageReservationSlot(dayUtc, timestamp, isAiInvocation = false) {
    if (typeof db.batch !== 'function') throw new TypeError('D1 batch is required for the usage reservation counters');
    const specifications = [
      { queryId: 'heartbeat-usage-reservation-initialise',
        values: [dayUtc,timestamp,timestamp,dayUtc,dayUtc,dayUtc] },
      { queryId: 'heartbeat-usage-reservation-increment', values: [timestamp,dayUtc] }
    ];
    if (isAiInvocation) {
      specifications.push(
        { queryId: 'heartbeat-ai-invocation-initialise',
          values: [dayUtc,dayUtc,timestamp,timestamp,dayUtc,dayUtc,dayUtc] },
        { queryId: 'heartbeat-ai-invocation-increment', values: [timestamp,dayUtc] }
      );
    }
    const results = await db.batchAdmitted(specifications);
    const usageChanges = results?.[1]?.meta?.changes ?? results?.[1]?.changes ?? 0;
    const aiChanges = isAiInvocation
      ? (results?.[3]?.meta?.changes ?? results?.[3]?.changes ?? 0) : 1;
    return { usageAllowed: usageChanges === 1, aiAllowed: aiChanges === 1 };
  }
  // Keep this bounded sentinel ahead of every same-day reservation aggregate below.
  // A universal pre-execution query-cost policy remains a separate release gate.
  let verifiedUsageReservationDay = null;
  let usageReservationWindowPromiseDay = null;
  let usageReservationWindowPromise = null;
  async function assertDailyUsageReservationWindow(dayUtc) {
    if (verifiedUsageReservationDay === dayUtc) return;
    if (usageReservationWindowPromise && usageReservationWindowPromiseDay === dayUtc) {
      return usageReservationWindowPromise;
    }
    const validation = (async () => {
      const candidates = await allAdmitted('heartbeat-daily-usage-reservation-window-read', dayUtc);
      if (candidates.length > maxDailyUsageReservationAttempts) {
        throw new Error('daily-usage-reservation-history-overflow');
      }
      for (const candidate of candidates) {
        if (typeof candidate.chain_json_prefix !== 'string' || candidate.chain_json_prefix.length > 512) {
          throw new Error('usage-reservation-chain-size-exceeded');
        }
        let chain;
        try { chain = JSON.parse(candidate.chain_json_prefix); } catch {
          throw new Error('usage-reservation-chain-invalid');
        }
        if (!Array.isArray(chain) || chain.length > maxUsageReservationChainDepth ||
            chain.some(item => typeof item !== 'string' || !item)) {
          throw new Error('usage-reservation-chain-depth-exceeded');
        }
      }
    })();
    usageReservationWindowPromiseDay = dayUtc;
    usageReservationWindowPromise = validation;
    try {
      await validation;
      verifiedUsageReservationDay = dayUtc;
    } finally {
      if (usageReservationWindowPromise === validation) {
        usageReservationWindowPromiseDay = null;
        usageReservationWindowPromise = null;
      }
    }
  }
  const now = () => iso(clock(), 'clock()');
  // Heartbeat events are append-only while this repository instance owns the
  // active lease. Cache a bounded readback so each continuation step does not
  // re-read and re-parse the same event history from D1.
  const heartbeatEventCache = new Map();
  const postCountReadbackCache = new Map();
  function compareHeartbeatEvents(a, b) {
    return Date.parse(a.at) - Date.parse(b.at) || String(a.id).localeCompare(String(b.id));
  }
  function rememberHeartbeatEvent(event) {
    const cached = heartbeatEventCache.get(event.heartbeatId);
    if (!cached || cached.ids.has(event.id)) return;
    const value = clone(event);
    const last = cached.events[cached.events.length - 1];
    if (!last || compareHeartbeatEvents(last, value) <= 0) {
      // listHeartbeatEvents reads the oldest bounded window (ASC + LIMIT).
      // Once full, a newer append is durable in D1 but must not evict an
      // earlier cached row or the cache would disagree with a fresh read.
      if (cached.events.length >= cached.limit) return;
      cached.events.push(value);
    } else {
      let low = 0;
      let high = cached.events.length;
      while (low < high) {
        const middle = (low + high) >>> 1;
        if (compareHeartbeatEvents(cached.events[middle], value) <= 0) low = middle + 1;
        else high = middle;
      }
      cached.events.splice(low, 0, value);
      if (cached.events.length > cached.limit) {
        const removed = cached.events.pop();
        cached.ids.delete(removed.id);
      }
    }
    cached.ids.add(value.id);
  }
  function cacheHeartbeatEvents(events) {
    for (const event of events) rememberHeartbeatEvent(event);
  }
  function touchHeartbeatEventCache(parent, cached) {
    heartbeatEventCache.delete(parent);
    heartbeatEventCache.set(parent, cached);
  }
  function trimHeartbeatEventCache() {
    while (heartbeatEventCache.size > 4) {
      heartbeatEventCache.delete(heartbeatEventCache.keys().next().value);
    }
  }

  async function get(type, id) {
    return parse(await firstAdmitted('heartbeat-runtime-record-by-type-id-read', type, id));
  }
  async function rows(type, limit = 500) {
    const bounded = Math.max(1, Math.min(2000, Math.floor(limit)));
    return (await allAdmitted('heartbeat-runtime-records-by-type-list', type, bounded)).map(parse);
  }
  async function insert(type, id, payload, columns = {}) {
    const createdAt = columns.createdAt ?? now();
    const result = await runAdmitted(
      'heartbeat-runtime-record-insert',
      type,id,columns.idempotencyKey??null,columns.parentId??null,columns.secondaryKey??null,
      columns.tertiaryKey??null,columns.attemptNumber??null,columns.state??null,columns.priority??null,
      columns.scheduledAt??null,columns.nextAttemptAt??null,columns.dayUtc??null,columns.bucket??null,
      columns.amount??null,createdAt,columns.updatedAt??createdAt,JSON.stringify(payload)
    );
    return result.meta?.changes ?? result.changes ?? 0;
  }
  async function replace(type, id, payload, columns = {}) {
    const result = await runAdmitted(
      'heartbeat-runtime-record-replace',
      columns.idempotencyKey??null,columns.parentId??null,columns.secondaryKey??null,columns.tertiaryKey??null,
      columns.attemptNumber??null,columns.state??null,columns.priority??null,columns.scheduledAt??null,
      columns.nextAttemptAt??null,columns.dayUtc??null,columns.bucket??null,columns.amount??null,
      columns.updatedAt??now(),JSON.stringify(payload),type,id
    );
    return result.meta?.changes ?? result.changes ?? 0;
  }

  async function saveJob(job) {
    if (!job || typeof job !== 'object') throw new TypeError('job is required');
    const id = text(job.id, 'job.id');
    const key = text(job.idempotencyKey, 'job.idempotencyKey');
    const byId = await get('job', id);
    if (byId) {
      if (!same(byId, job)) throw new Error('job ID conflict');
      return clone(byId);
    }
    const duplicate = await firstAdmitted('heartbeat-runtime-record-by-type-idempotency-read', 'job', key);
    if (duplicate) {
      const existing = parse(duplicate);
      if (!same({ ...existing, id: null }, { ...job, id: null })) throw new Error('job idempotency conflict');
      return clone(existing);
    }
    await insert('job', id, job, {
      idempotencyKey:key,state:job.state,priority:job.priority,
      scheduledAt:job.scheduledAt??job.createdAt??null,nextAttemptAt:job.nextAttemptAt??null,
      createdAt:job.createdAt??now()
    });
    const saved = await get('job', id);
    if (!saved) throw new Error('job-save-not-confirmed');
    return clone(saved);
  }

  async function savePublicActionIntent(intent, jobId, attemptNumber) {
    const id=text(intent?.id,'intent.id'), key=text(intent?.idempotencyKey,'intent.idempotencyKey');
    const owner=text(jobId,'jobId'); positive(attemptNumber,'attemptNumber');
    if (!(await get('job',owner))) throw new Error('public action intent job does not exist');
    const existing=await get('action_intent',id);
    if (existing) {
      if (existing.jobId===owner && existing.attemptNumber===attemptNumber && same(existing.intent,intent)) return clone(existing);
      throw new Error('public action intent ID conflict');
    }
    const duplicate=await firstAdmitted('heartbeat-runtime-record-by-type-idempotency-read', 'action_intent', key);
    if (duplicate) {
      const previous=parse(duplicate);
      if (previous.jobId===owner && previous.attemptNumber===attemptNumber && same(previous.intent,intent)) return clone(previous);
      throw new Error('public action intent idempotency conflict');
    }
    const previousRows=await allAdmitted('heartbeat-public-action-intent-history-read','action_intent',owner,1001);
    // The attempt number is capped at 1,000, but persisted duplicate rows can
    // still exceed that count. Fetch one sentinel and fail closed on overflow;
    // never truncate unresolved history and proceed with a new public intent.
    if (previousRows.length > 1000) throw new Error('public-action-intent-history-overflow');
    for (const row of previousRows) {
      const previous=parse(row);
      // One job belongs to one work profile and one strictly increasing
      // attempt sequence for its entire retry history. These invariants make
      // the indexed latest-attempt lookup exact and safe to stop at one row.
      if ((previous.intent.workProfile ?? null) !== (intent.workProfile ?? null)) {
        throw new Error('public action intent profile ownership conflict');
      }
      if (previous.attemptNumber >= attemptNumber) {
        throw new Error('public action intent attempt number conflict');
      }
      const outcome=await get('action_outcome',previous.intent.id);
      if (outcome?.resolution?.state!=='not-visible' || outcome.resolution.retryable!==true) {
        throw new Error('previous public action outcome is unresolved or not retryable');
      }
    }
    const record={intent:clone(intent),jobId:owner,attemptNumber,savedAt:now()};
    await insert('action_intent',id,record,{idempotencyKey:key,parentId:owner,attemptNumber,createdAt:record.savedAt});
    const saved=await get('action_intent',id);
    if (!saved) throw new Error('public-action-intent-save-not-confirmed');
    return clone(saved);
  }

  async function getPublicOutcomeHistory(actionId) {
    const current = await get('action_outcome', text(actionId, 'actionId'));
    return clone(current?._history ?? []);
  }
  async function recordPublicOutcome(actionId, outcome) {
    const id = text(actionId, 'actionId');
    if (!(await get('action_intent', id))) throw new Error('public action intent not found');
    const at = now();
    const history = await getPublicOutcomeHistory(id);
    const entry = { ...clone(outcome), recordedAt: at, sequence: history.length + 1 };
    const current = await get('action_outcome', id);
    const stored = { ...entry, _history: [...history, entry] };
    if (current) await replace('action_outcome', id, stored, { updatedAt: at });
    else await insert('action_outcome', id, stored, { createdAt: at });
    return clone(entry);
  }

  async function getResearchRecord(id) {
    const recordId = text(id, 'researchRecordId');
    const row = await firstAdmitted('research-record-by-id-read', recordId);
    return clone(parse(row));
  }

  async function saveResearchRecord(record) {
    if (!record?.id || !record?.kind || !record?.createdAt) throw new TypeError('research record id, kind and createdAt are required');
    const updatedAt = now();
    const values = [record.id, record.kind, record.lane ?? 'moltbook', record.subjectId ?? null,
      iso(record.createdAt, 'record.createdAt'), updatedAt, JSON.stringify({ ...record, updatedAt })];
    let statement;
    if (typeof db.prepareAdmitted === 'function') {
      statement = db.prepareAdmitted('heartbeat-research-record-save', ...values);
    } else {
      const admittedSql = localQueryCatalogue.admit('heartbeat-research-record-save', values);
      statement = db.prepare(admittedSql).bind(...values);
    }
    const result = await statement.run();
    const changes = result?.meta?.changes ?? result?.changes ?? 0;
    if (changes < 1) throw new Error('research-record-save-not-confirmed');
    return { ...record, updatedAt };
  }

  return Object.freeze({
    getResearchRecord,
    saveResearchRecord,
    saveJob,
    async getJob(id) { return get('job',text(id,'jobId')); },
    async listJobsByIds(ids) {
      if (!Array.isArray(ids) || ids.length > 100) throw new TypeError('job IDs must be an array of at most 100 items');
      const unique = [...new Set(ids.map((id) => text(id, 'jobId')))];
      if (!unique.length) return [];
      const result = [];
      for (let offset = 0; offset < unique.length; offset += 90) {
        const chunk = unique.slice(offset, offset + 90);
        result.push(...await allAdmitted('heartbeat-jobs-by-ids-read', JSON.stringify(chunk)));
      }
      return result.map(parse);
    },
    async listOpenJobs(limit=500) {
      const bounded = positive(limit, 'limit', 2000);
      await assertBoundedJobCandidateSet();
      const result = await allAdmitted(
        'heartbeat-open-jobs-read', ...RECOVERABLE_HELD_JOB_REASONS, bounded
      );
      return result.map(parse);
    },
    async listOutstandingJobs(limit=500) {
      const bounded=positive(limit,'limit',2000);
      const result=await allAdmitted('heartbeat-outstanding-jobs-read', bounded);
      return result.map(parse);
    },
    async listHeldJobs(limit = 200) {
      const bounded = positive(limit, 'limit', 2000);
      const result = await allAdmitted('heartbeat-held-jobs-read', bounded);
      return result.map(parse);
    },
    async listRecoverableHeldJobs(limit = 200, at = now()) {
      const bounded = positive(limit, 'limit', 2000);
      const timestamp = iso(at, 'now');
      const result = await allAdmitted('heartbeat-recoverable-held-jobs-read',
        ...RECOVERABLE_HELD_JOB_KINDS, ...RECOVERABLE_HELD_JOB_REASONS, timestamp, timestamp, bounded);
      return result.map(parse);
    },
    async getHeartbeatLeaseState() {
      // Lease checks must not refresh the daily post-attempt ledger. Callers
      // that enforce the five-post/day cap must still use getHeartbeatState.
      return (await get('heartbeat_state','singleton')) ?? {
        activeRun:null,recoveryAlarm:null,nextHeartbeatAt:null,lastRun:null,holds:[]
      };
    },
    async getHeartbeatState() {
      const state = (await get('heartbeat_state','singleton')) ?? {
        activeRun:null,recoveryAlarm:null,nextHeartbeatAt:null,lastRun:null,holds:[]
      };
      const readbackAt = now();
      const utcDate = readbackAt.slice(0, 10);
      const slotAt = naturalHeartbeatSlotAt(readbackAt);
      const readbackSlots = { ...(state.postCountReadbackSlotAtByUtcDate ?? {}) };
      const statuses = { ...(state.postCountReadbackStatusByUtcDate ?? {}) };
      const cacheKey = utcDate + ':' + slotAt;
      const cached = postCountReadbackCache.get(cacheKey);
      if (cached) {
        statuses[utcDate] = cached.status;
        const counts = { ...(state.postCountByUtcDate ?? {}) };
        if (cached.status === 'available' && Number.isSafeInteger(cached.count) && cached.count >= 0) {
          const previous = Number.isSafeInteger(counts[utcDate]) && counts[utcDate] >= 0
            ? counts[utcDate] : 0;
          counts[utcDate] = Math.max(previous, cached.count);
        }
        if (cached.nextUtcDate && ['available', 'unavailable'].includes(cached.nextStatus)) {
          statuses[cached.nextUtcDate] = cached.nextStatus;
          if (cached.nextStatus === 'available' &&
              Number.isSafeInteger(cached.nextCount) && cached.nextCount >= 0) {
            const previousNext = Number.isSafeInteger(counts[cached.nextUtcDate]) &&
              counts[cached.nextUtcDate] >= 0 ? counts[cached.nextUtcDate] : 0;
            counts[cached.nextUtcDate] = Math.max(previousNext, cached.nextCount);
          }
          readbackSlots[cached.nextUtcDate] = slotAt;
        }
        state.postCountByUtcDate = counts;
        state.postCountReadbackSlotAtByUtcDate = { ...readbackSlots, [utcDate]: slotAt };
        state.postCountReadbackStatusByUtcDate = statuses;
        return state;
      }
      if (readbackSlots[utcDate] === slotAt) {
        if (!['available', 'unavailable'].includes(statuses[utcDate])) {
          statuses[utcDate] = 'unavailable';
        }
        state.postCountReadbackStatusByUtcDate = statuses;
        return state;
      }
      readbackSlots[utcDate] = slotAt;
      const start = utcDate + 'T00:00:00.000Z';
      const nextUtcDate = new Date(Date.parse(start) + 24 * 60 * 60_000).toISOString().slice(0, 10);
      const afterNextDay = new Date(Date.parse(start) + 48 * 60 * 60_000).toISOString().slice(0, 10);
      const afterNextDayStart = afterNextDay + 'T00:00:00.000Z';
      let cachedNextCount = null;
      let cachedNextStatus = 'unavailable';
      try {
        const row = await firstAdmitted(
          'heartbeat-submitted-post-attempt-count-read',
          utcDate, nextUtcDate, utcDate, nextUtcDate, start, afterNextDayStart
        );
        const submitted = Number(row?.submitted_count ?? 0);
        const invalidStartedAt = Number(row?.invalid_started_at_count ?? 0);
        const submittedToday = Number(row?.utc_day_count ?? 0);
        const submittedNextDay = Number(row?.next_utc_day_count ?? 0);
        if (![submitted, invalidStartedAt, submittedToday, submittedNextDay].every(Number.isSafeInteger) ||
            submitted < 0 || invalidStartedAt < 0 || submittedToday < 0 || submittedNextDay < 0) {
          throw new Error('submitted-post-attempt-count-readback-invalid');
        }
        if (invalidStartedAt > 0) {
          statuses[utcDate] = 'unavailable';
          statuses[nextUtcDate] = 'unavailable';
        } else {
          const counts = { ...(state.postCountByUtcDate ?? {}) };
          const previousToday = Number.isSafeInteger(counts[utcDate]) && counts[utcDate] >= 0
            ? counts[utcDate] : 0;
          const previousNextDay = Number.isSafeInteger(counts[nextUtcDate]) && counts[nextUtcDate] >= 0
            ? counts[nextUtcDate] : 0;
          const todayCount = Math.max(previousToday, submittedToday);
          cachedNextCount = Math.max(previousNextDay, submittedNextDay);
          if (todayCount > 0 || Object.hasOwn(counts, utcDate)) counts[utcDate] = todayCount;
          if (cachedNextCount > 0 || Object.hasOwn(counts, nextUtcDate)) counts[nextUtcDate] = cachedNextCount;
          state.postCountByUtcDate = counts;
          statuses[utcDate] = 'available';
          statuses[nextUtcDate] = 'available';
          cachedNextStatus = 'available';
        }
      } catch (error) {
        if (isD1DailyResourceLimitError(error)) throw error;
        statuses[utcDate] = 'unavailable';
        statuses[nextUtcDate] = 'unavailable';
      }
      const cachedCount = statuses[utcDate] === 'available'
        ? state.postCountByUtcDate?.[utcDate] : null;
      postCountReadbackCache.set(cacheKey, {
        status: statuses[utcDate],
        ...(Number.isSafeInteger(cachedCount) && cachedCount >= 0 ? { count: cachedCount } : {}),
        nextUtcDate,
        nextStatus: cachedNextStatus,
        ...(Number.isSafeInteger(cachedNextCount) && cachedNextCount >= 0 ? { nextCount: cachedNextCount } : {})
      });
      readbackSlots[nextUtcDate] = slotAt;
      state.postCountReadbackSlotAtByUtcDate = { ...readbackSlots, [utcDate]: slotAt };
      state.postCountReadbackStatusByUtcDate = statuses;
      return state;
    },
    async inspectStaleRun(at) {
      const timestamp=iso(at??now(),'now');
      const state=await get('heartbeat_state','singleton');
      if(!state?.activeRun) return {status:'no-active-run',inspectedAt:timestamp};
      const runStartedAt=iso(state.activeRun.startedAt,'activeRun.startedAt');
      const expiresAt=iso(state.activeRun.leaseExpiresAt,'lease expiry');
      if(Date.parse(expiresAt)>Date.parse(timestamp)) {
        return {status:'running',runId:state.activeRun.runId,leaseExpiresAt:expiresAt,inspectedAt:timestamp};
      }
      // Recover running jobs in bounded batches. If the result reaches the
      // cap, safeToReleaseLease remains false and the next recovery pass picks
      // up the next oldest batch after these jobs are reconciled.
      const runningRows=await allAdmitted('heartbeat-stale-running-jobs-read');
      const runningJobs=runningRows.map((row)=>parse(row));
      const runningIds=runningJobs.map((job)=>job.id);
      // An interrupted action can be left with its job queued after an earlier
      // recovery/retry path. Include open jobs and jobs with unresolved resource
      // reservations, but build the owner set inside D1 and join outcomes/owners
      // in one bounded round trip rather than materialising IDs and issuing N+1
      // reads for every intent.
      // Read a bounded status-indexed candidate window first. The +1 row is
      // an overflow sentinel: never qualify a truncated reservation set.
      const reservationCandidates=await allAdmitted('heartbeat-stale-usage-reservation-candidates-read');
      const communityCandidates=await allAdmitted('heartbeat-stale-community-reservation-candidates-read');
      const overflowSource = reservationCandidates.length > 2000
        ? 'usage-reservations'
        : communityCandidates.length > 2000 ? 'community-reservations' : null;
      if (overflowSource) {
        return {
          status:'overflow',runId:state.activeRun.runId,startedAt:state.activeRun.startedAt,
          leaseExpiresAt:expiresAt,inspectedAt:timestamp,overflowSource,
          runningJobs:[],actions:[],unresolvedActions:[],pendingReservations:[],
          pendingCommunityReservations:[],orphanedCommunityReservations:[],
          safeToReleaseLease:false
        };
      }
      const runStartedMs=Date.parse(runStartedAt);
      const relevantToRun = item =>
        Date.parse(item.created_at) >= runStartedMs ||
        Date.parse(item.updated_at) >= runStartedMs ||
        Date.parse(item.owner_created_at ?? '') >= runStartedMs ||
        Date.parse(item.owner_updated_at ?? '') >= runStartedMs ||
        item.owner_state === 'running' || item.owner_job_state === 'running';
      const reservations=reservationCandidates.filter(relevantToRun);
      const communityReservations=communityCandidates.filter(relevantToRun);
      // Reuse the running-job and reservation rows already read above.
      // Re-reading those tables inside the owner CTE doubled their daily D1
      // row-read cost on every stale-run inspection.
      const reservationJobIds=reservations.map((item)=>item.job_id).filter(Boolean);
      const communityOwnerJobIds=communityReservations
        .map((item)=>item.owner_job_id).filter(Boolean);
      // Only include work owned by this expired run or by a genuinely open
      // resource reservation. Historical terminal uncertain actions remain held
      // for normal GET-only recovery; they must not consume this run's bounded
      // allowance or pin its lease. Terminal uncertain community reservations
      // remain conservatively charged but are not in-flight work.
      const intentRows=await allAdmitted('heartbeat-stale-action-intent-owners-read',
        runStartedAt,JSON.stringify(runningIds),runStartedAt,
        JSON.stringify(reservationJobIds),JSON.stringify(communityOwnerJobIds));
      const ownerCount = Number(intentRows.find(row => row.record_id === null)?.owner_count);
      const actionRows = intentRows.filter(row => row.record_id !== null);
      const actionOverflow = !Number.isSafeInteger(ownerCount) || ownerCount > 2000 ||
        actionRows.length > 2000;
      if (actionOverflow) {
        return {
          status:'overflow',runId:state.activeRun.runId,startedAt:state.activeRun.startedAt,
          leaseExpiresAt:expiresAt,inspectedAt:timestamp,
          overflowSource: ownerCount > 2000 ? 'action-intent-owners' : 'action-intent-results',
          runningJobs:[],actions:[],unresolvedActions:[],pendingReservations:[],
          pendingCommunityReservations:[],orphanedCommunityReservations:[],
          safeToReleaseLease:false
        };
      }
      // Terminal jobs with a saved visible outcome are included so interrupted
      // local finalisation can complete without another public GET. Terminal
      // uncertain outcomes with a saved stale-recovery readback are excluded.
      const actions=actionRows.map((row)=>{
        const record=parse({payload_json:row.payload_json});
        const outcome=row.outcome_payload_json ? parse({payload_json:row.outcome_payload_json}) : null;
        const { _history, ...latestOutcome } = outcome ?? {};
        const submissionRecord=row.submission_payload_json
          ? parse({payload_json:row.submission_payload_json}) : null;
        const { _history: _submissionHistory, ...latestSubmission } = submissionRecord ?? {};
        const hasSubmission = row.submission_record_id !== null || row.submission_payload_json !== null;
        if (hasSubmission && (
          !submissionRecord ||
          row.submission_record_id !== row.record_id ||
          row.submission_parent_id !== row.parent_id ||
          row.submission_idempotency_key !== record.intent.idempotencyKey ||
          !['prepared','started','receipt-saved','readback-saved'].includes(row.submission_state) ||
          latestSubmission.actionId !== row.record_id ||
          latestSubmission.jobId !== row.parent_id ||
          latestSubmission.idempotencyKey !== record.intent.idempotencyKey ||
          latestSubmission.state !== row.submission_state
        )) {
          throw new Error('stale-action-submission-identity-mismatch');
        }
        return {
          actionId:row.record_id,jobId:row.parent_id,jobState:row.owner_state??null,
          intent:clone(record.intent),
          intentCreatedAt:record.savedAt,
          resolution:latestOutcome.resolution??null,
          publicReadback:latestOutcome.publicReadback??null,
          publicReadbackEvidence:latestOutcome.publicReadbackEvidence
            ? clone(latestOutcome.publicReadbackEvidence) : null,
          submission:hasSubmission ? clone(latestSubmission) : null,
          submissionState:hasSubmission ? row.submission_state : null,
          submissionEvidence:latestOutcome.submissionEvidence
            ? clone(latestOutcome.submissionEvidence) : null,
          outcomeRecorded:!!outcome
        };
      }).sort((left, right) =>
        left.intentCreatedAt.localeCompare(right.intentCreatedAt) ||
        left.actionId.localeCompare(right.actionId)
      );
      const unresolvedActions=actions.filter((item)=>{
        const resolutionState=item.resolution?.state;
        if(['visible','not-visible'].includes(resolutionState)) return false;
        // A terminal uncertain action with saved readback evidence needs no
        // repeated GET. Only terminal actions updated during this expired run
        // reach this list; historical readback-only work is isolated from the
        // stale lease. The public action is never auto-resubmitted.
        if(resolutionState==='uncertain' && ['held','completed','failed'].includes(item.jobState) &&
            item.publicReadbackEvidence?.staleRecoveryReadback === true) return false;
        return true;
      });
      const orphanedCommunityReservations=communityReservations
        .filter((reservation)=>{
          return !reservation.owner_job_id ||
            !['held','completed','failed'].includes(reservation.owner_job_state);
        })
        .map(({owner_job_id,owner_job_state,owner_payload_json,...reservation})=>reservation);
      return {
        status:'stale',runId:state.activeRun.runId,startedAt:state.activeRun.startedAt,
        leaseExpiresAt:expiresAt,inspectedAt:timestamp,runningJobs,actions,
        unresolvedActions,pendingReservations:reservations,
        pendingCommunityReservations:communityReservations,
        orphanedCommunityReservations,
        safeToReleaseLease:runningJobs.length===0 && unresolvedActions.length===0 &&
          reservations.length===0 &&
          !communityReservations.some(reservation => reservation.status === 'pending') &&
          orphanedCommunityReservations.length===0
      };
    },
    async releaseStaleLeaseAfterInspection(runId,at) {
      const id=text(runId,'runId'), timestamp=iso(at??now(),'now');
      const inspection=await this.inspectStaleRun(timestamp);
      if(inspection.status!=='stale' || inspection.runId!==id) {
        return {released:false,reason:'stale-run-not-found',inspection};
      }
      if(!inspection.safeToReleaseLease) {
        return {released:false,reason:'stale-run-has-unresolved-work',inspection};
      }
      const state=await get('heartbeat_state','singleton');
      const lastRun=await this.completeHeartbeat(id,timestamp,{
        status:'partial',reason:'stale-run-inspected-no-inflight-work'
      },state.nextHeartbeatAt??null,state);
      return {released:true,lastRun,inspection};
    },
    async savePublicActionIntent(intent, jobId, attemptNumber) {
      const saved = await savePublicActionIntent(intent, jobId, attemptNumber);
      return Boolean(saved);
    },
    async saveIntent(intent) {
      const id=text(intent?.id,'intent.id');
      const existing=await get('action_intent',id);
      if(existing) {
        const saved=existing.intent;
        if(saved.idempotencyKey!==intent.idempotencyKey || saved.kind!==intent.kind ||
           saved.sourceId!==intent.sourceId || (saved.workProfile ?? null)!==(intent.workProfile ?? null) ||
           !same(saved.payload,intent.payload)) {
          throw new Error('public action intent ID conflict');
        }
        const previousOutcome=await get('action_outcome',id);
        if(previousOutcome) {
          return previousOutcome.resolution?.state==='not-visible' &&
            previousOutcome.resolution.retryable===true;
        }
        const ownerJob=await get('job',id);
        return ['queued','deferred'].includes(ownerJob?.state);
      }
      await savePublicActionIntent(intent,id,1);
      return true;
    },
    async recordOutcome(outcome) {
      await recordPublicOutcome(outcome?.actionId,outcome);
      return true;
    },
    async updateJob(job) {
      const id=text(job?.id,'job.id');
      const changes = await replace('job', id, job, {
        idempotencyKey: job.idempotencyKey,
        state: job.state,
        priority: job.priority,
        scheduledAt:job.scheduledAt??job.createdAt??null,nextAttemptAt:job.nextAttemptAt??null,
        createdAt:job.createdAt??now()});
      if (changes < 1) return false;
      // Keep the dashboard/read-model slot aligned with the durable post job.
      // Otherwise a provider failure can leave a held job displayed as queued.
      const postSlotKey = typeof job.payload?.postSlotKey === 'string'
        ? job.payload.postSlotKey
        : typeof job.sourceId === 'string' ? job.sourceId : null;
      if (job.kind === 'post' && postSlotKey) {
        const slot = await get('post_slot', postSlotKey);
        if (slot && slot.state !== job.state) {
          await replace('post_slot', postSlotKey, { ...slot, state: job.state }, {
            dayUtc: slot.localDate,
            scheduledAt: slot.scheduledAtUtc,
            state: job.state,
            createdAt: slot.scheduledAtUtc
          });
        }
      }
      return true;
    },
    async listDueJobs(at,limit=100) {
      const timestamp=iso(at,'now'), bounded=positive(limit,'limit',500);
      await assertBoundedJobCandidateSet();
      const commonValues = [
        ...READBACK_RECOVERY_HELD_JOB_REASONS,
        timestamp,timestamp,timestamp,timestamp,timestamp
      ];
      // Select fresh work first within each priority band using the existing due index.
      // Query only enough recovery rows to fill the limit, except when a higher-priority
      // recovery could outrank a full fresh lane. Same-priority fresh work stays first.
      const freshRows = await allAdmitted(
        'heartbeat-due-jobs-fresh-read',
        ...commonValues, ...RECOVERABLE_HELD_JOB_REASONS, bounded
      );
      let recoveryRows = [];
      if (freshRows.length < bounded) {
        // A higher-priority recovery can displace a lower-priority fresh row,
        // so the recovery lane must be bounded by the full requested limit.
        // The final merge/slice removes same-priority or lower-priority overfetch.
        recoveryRows = await allAdmitted(
          'heartbeat-due-jobs-recovery-read',
          ...commonValues, ...RECOVERABLE_HELD_JOB_REASONS, bounded
        );
      } else {
        // Fresh work is full, but a higher-priority recovery must still outrank
        // lower-priority fresh work. Same-priority fresh remains ahead of recovery.
        const lastFreshPriority = Number(parse(freshRows[freshRows.length - 1])?.priority);
        if (lastFreshPriority > 1) {
          recoveryRows = await allAdmitted(
            'heartbeat-due-jobs-higher-priority-recovery-read',
            ...commonValues, ...RECOVERABLE_HELD_JOB_REASONS, lastFreshPriority, bounded
          );
        }
      }
      const result = [...freshRows, ...recoveryRows];
      const jobs = result.map(row => {
        const job = parse(row);
        const hasActionIntent = row.has_action_intent === true || Number(row.has_action_intent) === 1;
        return {
          job,
          recovery: hasActionIntent ||
            job.reason === 'retrying-readback-only-recovery' ||
            RECOVERABLE_HELD_JOB_REASONS.includes(job.reason)
        };
      });
      const scheduledTime = job => {
        const value = Date.parse(job.scheduledAt ?? job.createdAt ?? '');
        return Number.isFinite(value) ? value : Number.MAX_SAFE_INTEGER;
      };
      jobs.sort((left, right) => {
        const priority = left.job.priority - right.job.priority;
        if (priority) return priority;
        if (left.recovery !== right.recovery) return left.recovery ? 1 : -1;
        const time = scheduledTime(left.job) - scheduledTime(right.job);
        if (time) return time;
        if (left.job.id < right.job.id) return -1;
        if (left.job.id > right.job.id) return 1;
        return 0;
      });
      return jobs.slice(0, bounded).map(item => item.job);
    },
    savePublicActionIntent, recordPublicOutcome,
    async savePublicActionPreparation(actionId, preparedAt, usageReservationId = null, heartbeatId = null, communityReservationId = null) {
      const id = text(actionId, 'actionId');
      const at = iso(preparedAt, 'preparedAt');
      const reservationId = usageReservationId === null ? null : text(usageReservationId, 'usageReservationId');
      const communityReservationKey = communityReservationId === null ? null : text(communityReservationId, 'communityReservationId');
      const attemptHeartbeatId = heartbeatId === null ? null : text(heartbeatId, 'heartbeatId');
      if (attemptHeartbeatId !== null && attemptHeartbeatId.length > 128) {
        return { status: 'invalid-heartbeat-id', submission: null };
      }
      const intentRecord = await get('action_intent', id);
      if (!intentRecord?.intent || intentRecord.intent.id !== id) return { status: 'not-found', submission: null };
      const job = await get('job', intentRecord.jobId);
      if (!job) return { status: 'not-found', submission: null };
      if (job.kind !== intentRecord.intent.kind) return { status: 'kind-mismatch', submission: null };
      const dueDeferredJob = job.state === 'deferred' &&
        Number.isFinite(Date.parse(job.nextAttemptAt ?? '')) &&
        Date.parse(job.nextAttemptAt) <= Date.parse(at);
      if (!['queued', 'running'].includes(job.state) && !dueDeferredJob) {
        return { status: 'job-not-preparable', submission: null };
      }
      const expectedBucket = job.kind === 'ordinary-comment' ? 'ordinaryComments'
        : job.kind === 'notification-reply' ? 'notificationReplies' : null;
      if ((expectedBucket !== null) !== (reservationId !== null)) {
        return { status: 'reservation-mismatch', submission: null };
      }
      const communityActionKind = ['follow-agent', 'thread-participation'].includes(job.kind);
      if (communityActionKind !== (communityReservationKey !== null) ||
          (communityReservationKey !== null && (reservationId !== null ||
            job.payload?.communityReservationKey !== communityReservationKey))) {
        return { status: 'community-reservation-mismatch', submission: null };
      }
      if (communityReservationKey !== null) {
        const communityReservation = await community.getCommunityActionReservation(communityReservationKey);
        if (!communityReservation || communityReservation.actionType !== job.kind ||
            communityReservation.dayUtc !== at.slice(0, 10) || communityReservation.status !== 'pending') {
          return { status: 'community-reservation-not-pending', submission: null };
        }
      }
      if (reservationId) {
        const reservation = await firstAdmitted('heartbeat-usage-reservation-for-action-read', reservationId);
        if (!reservation || reservation.job_id !== job.id || reservation.bucket !== expectedBucket ||
            reservation.status !== 'pending') {
          return { status: 'reservation-not-pending', submission: null };
        }
      }
      const existing = await get('action_submission', id);
      if (existing) {
        const sameAttempt = existing.jobId === intentRecord.jobId &&
          existing.idempotencyKey === intentRecord.intent.idempotencyKey &&
          existing.actionId === id &&
          (existing.usageReservationId ?? null) === reservationId &&
          (existing.communityReservationId ?? null) === communityReservationKey &&
          (attemptHeartbeatId === null || existing.heartbeatId === undefined ||
            existing.heartbeatId === null || existing.heartbeatId === attemptHeartbeatId);
        if (sameAttempt) {
          return {
            status: existing.state === 'prepared' ? 'already-prepared' :
              existing.state === 'receipt-saved' ? 'receipt-saved' :
                existing.state === 'readback-saved' ? 'readback-saved' : 'already-started',
            submission: clone(existing)
          };
        }

        // A retry is permitted only after the previous attempt has a durable,
        // definitive not-visible outcome and its reservation was released.
        // The action_outcome history retains the previous receipt/evidence;
        // this row is re-armed for the new reservation-bound attempt.
        if (existing.state === 'readback-saved' &&
            existing.resolutionState === 'not-visible' &&
            existing.jobId === intentRecord.jobId &&
            existing.idempotencyKey === intentRecord.intent.idempotencyKey &&
            existing.actionId === id &&
            communityReservationKey !== null &&
            communityReservationKey !== (existing.communityReservationId ?? null) &&
            reservationId === null) {
          const previousOutcome = await get('action_outcome', id);
          const previousReservation = existing.communityReservationId
            ? await community.getCommunityActionReservation(existing.communityReservationId)
            : null;
          if (previousOutcome?.resolution?.state === 'not-visible' &&
              previousOutcome.resolution.retryable === true &&
              previousReservation?.status === 'released') {
            const rearmed = {
              ...existing,
              state: 'prepared',
              preparedAt: at,
              startedAt: null,
              receipt: null,
              receiptSavedAt: null,
              communityReservationId: communityReservationKey,
              ...(attemptHeartbeatId ? { heartbeatId: attemptHeartbeatId } : { heartbeatId: null }),
              resolutionState: null,
              completedAt: null
            };
            const changes = await replace('action_submission', id, rearmed, {
              idempotencyKey: rearmed.idempotencyKey,
              parentId: rearmed.jobId,
              state: 'prepared',
              createdAt: at
            });
            const saved = await get('action_submission', id);
            if (changes === 1 && saved?.state === 'prepared' &&
                saved.communityReservationId === communityReservationKey &&
                saved.actionId === id && saved.jobId === intentRecord.jobId) {
              return { status: 'prepared', submission: clone(saved) };
            }
          }
        }
        return { status: 'conflict', submission: null };
      }
      const record = {
        actionId: id,
        jobId: intentRecord.jobId,
        idempotencyKey: intentRecord.intent.idempotencyKey,
        state: 'prepared',
        preparedAt: at,
        startedAt: null,
        receipt: null,
        receiptSavedAt: null,
        usageReservationId: reservationId,
        ...(communityReservationKey ? { communityReservationId: communityReservationKey } : {}),
        ...(attemptHeartbeatId ? { heartbeatId: attemptHeartbeatId } : {}),
        resolutionState: null,
        completedAt: null
      };
      const inserted = await insert('action_submission', id, record, {
        idempotencyKey: record.idempotencyKey,
        parentId: record.jobId,
        state: 'prepared',
        createdAt: at
      });
      if (inserted === 1) return { status: 'prepared', submission: clone(record) };
      const winner = await get('action_submission', id);
      if (!winner || winner.jobId !== record.jobId || winner.idempotencyKey !== record.idempotencyKey ||
          winner.actionId !== id || (winner.usageReservationId ?? null) !== reservationId ||
          (winner.communityReservationId ?? null) !== communityReservationKey) {
        return { status: 'conflict', submission: null };
      }
      return { status: winner.state === 'prepared' ? 'already-prepared' : 'already-started', submission: clone(winner) };
    },
    async beginPublicActionSubmission(actionId, startedAt, usageReservationId = null, heartbeatId = null, communityReservationId = null) {
      const id = text(actionId, 'actionId');
      const at = iso(startedAt, 'startedAt');
      const reservationId = usageReservationId === null ? null : text(usageReservationId, 'usageReservationId');
      const communityReservationKey = communityReservationId === null ? null : text(communityReservationId, 'communityReservationId');
      const attemptHeartbeatId = heartbeatId === null ? null : text(heartbeatId, 'heartbeatId');
      if (attemptHeartbeatId !== null) {
        const digits = attemptHeartbeatId.slice('rusty-online-'.length);
        if (!attemptHeartbeatId.startsWith('rusty-online-') || digits.length !== 17 ||
            ![...digits].every(character => character >= '0' && character <= '9')) {
          return { status: 'invalid-heartbeat-id', submission: null };
        }
      }
      const intentRecord = await get('action_intent', id);
      if (!intentRecord?.intent || intentRecord.intent.id !== id) return { status: 'not-found', submission: null };
      const job = await get('job', intentRecord.jobId);
      if (!job) return { status: 'not-found', submission: null };
      const communityActionKind = ['follow-agent', 'thread-participation'].includes(job.kind);
      if (communityActionKind !== (communityReservationKey !== null) ||
          (communityReservationKey !== null && (reservationId !== null ||
            job.payload?.communityReservationKey !== communityReservationKey))) {
        return { status: 'community-reservation-mismatch', submission: null };
      }
      const existing = await get('action_submission', id);
      if (existing) {
        if (existing.jobId !== intentRecord.jobId ||
            existing.idempotencyKey !== intentRecord.intent.idempotencyKey ||
            existing.actionId !== id ||
            (reservationId && existing.usageReservationId && existing.usageReservationId !== reservationId) ||
            (existing.communityReservationId ?? null) !== communityReservationKey ||
            (attemptHeartbeatId !== null && existing.heartbeatId !== undefined &&
              existing.heartbeatId !== null && existing.heartbeatId !== attemptHeartbeatId) ||
            (attemptHeartbeatId !== null && existing.state !== 'prepared' &&
              existing.heartbeatId !== attemptHeartbeatId)) {
          return { status: 'conflict', submission: null };
        }
        if (existing.state === 'prepared') {
          if ((existing.usageReservationId ?? null) !== reservationId ||
              (existing.communityReservationId ?? null) !== communityReservationKey) {
            return { status: 'conflict', submission: clone(existing) };
          }
          if (job.kind !== intentRecord.intent.kind) {
            return { status: 'kind-mismatch', submission: clone(existing) };
          }
          const expectedBucket = job.kind === 'ordinary-comment' ? 'ordinaryComments'
            : job.kind === 'notification-reply' ? 'notificationReplies' : null;
          if ((expectedBucket !== null) !== (reservationId !== null)) {
            return { status: 'reservation-mismatch', submission: clone(existing) };
          }
          if (communityReservationKey !== null) {
            const communityReservation = await community.getCommunityActionReservation(communityReservationKey);
            if (!communityReservation || communityReservation.actionType !== job.kind ||
                communityReservation.dayUtc !== at.slice(0, 10) || communityReservation.status !== 'pending') {
              return { status: 'community-reservation-not-pending', submission: clone(existing) };
            }
          }
          if (reservationId) {
            const reservation = await firstAdmitted('heartbeat-pending-usage-reservation-for-action-read',
              reservationId, job.id, expectedBucket, 'pending');
            if (!reservation) return { status: 'reservation-not-pending', submission: clone(existing) };
          }
          if (await get('action_outcome', id)) return { status: 'outcome-exists', submission: clone(existing) };
          if (job.state !== 'running') return { status: 'job-not-running', submission: clone(existing) };
          const started = { ...existing, state: 'started', startedAt: at, ...(attemptHeartbeatId ? { heartbeatId: attemptHeartbeatId } : {}) };
          // The state transition itself is the single-writer claim. Recheck the
          // owning job, terminal outcome and reservation in the same SQL UPDATE
          // so a concurrent recovery/settlement cannot slip between preflight
          // reads and the external POST authorisation.
          const result = communityReservationKey !== null
            ? await runAdmitted(
              'heartbeat-public-action-community-submission-start-write',
              'started', at, JSON.stringify({ ...started, communityReservationId: communityReservationKey }),
              'action_submission', id, 'prepared', communityReservationKey,
              job.id, communityReservationKey, job.kind, id,
              communityReservationKey, at.slice(0, 10), job.kind
            )
            : await runAdmitted(
              'heartbeat-public-action-submission-start-write',
              'started', at, JSON.stringify(started), 'action_submission', id, 'prepared',
              job.id, id, reservationId, reservationId, job.id, expectedBucket
            );
          const changes = result.meta?.changes ?? result.changes ?? 0;
          if (changes === 1) return { status: 'started', submission: clone(started) };
          if (await get('action_outcome', id)) return { status: 'outcome-exists', submission: clone(existing) };
          const latest = await get('action_submission', id);
          if (!latest || latest.jobId !== intentRecord.jobId ||
              latest.idempotencyKey !== intentRecord.intent.idempotencyKey ||
              latest.actionId !== id ||
              (latest.usageReservationId ?? null) !== reservationId ||
              (latest.communityReservationId ?? null) !== communityReservationKey) {
            return { status: 'conflict', submission: null };
          }
          const latestJob = await get('job', intentRecord.jobId);
          if (latest.state === 'prepared' && latestJob?.state !== 'running') {
            return { status: 'job-not-running', submission: clone(latest) };
          }
          if (latest.state === 'prepared' && reservationId) {
            return { status: 'reservation-not-pending', submission: clone(latest) };
          }
          return {
            status: latest.state === 'receipt-saved' ? 'receipt-saved' :
              latest.state === 'readback-saved' ? 'readback-saved' :
                latest.state === 'prepared' ? 'already-prepared' : 'already-started',
            submission: clone(latest)
          };
        }
        return {
          status: existing.state === 'receipt-saved' ? 'receipt-saved' :
            existing.state === 'readback-saved' ? 'readback-saved' : 'already-started',
          submission: clone(existing)
        };
      }
      const previousOutcome = await get('action_outcome', id);
      if (communityReservationKey !== null) {
        const communityReservation = await community.getCommunityActionReservation(communityReservationKey);
        if (!communityReservation || communityReservation.actionType !== job.kind ||
            job.payload?.communityReservationKey !== communityReservationKey) {
          return { status: 'community-reservation-mismatch', submission: null };
        }
        if (!previousOutcome) {
          return { status: 'preparation-required', submission: null };
        }
      }
      if (previousOutcome && previousOutcome.resolution?.state !== 'uncertain') {
        return { status: 'outcome-exists', submission: null };
      }
      const state = previousOutcome ? 'receipt-saved' : 'started';
      if (!previousOutcome && job.state !== 'running') {
        return { status: 'job-not-running', submission: null };
      }
      const receipt = previousOutcome
        ? createPublicActionSubmissionReceipt({
            transportOutcome: previousOutcome.transportOutcome,
            submissionResult: previousOutcome.submissionEvidence
          })
        : null;
      const record = {
        actionId: id,
        jobId: intentRecord.jobId,
        idempotencyKey: intentRecord.intent.idempotencyKey,
        state,
        startedAt: previousOutcome?.submissionEvidence?.submittedAt ?? at,
        receipt,
        receiptSavedAt: previousOutcome?.recordedAt ?? null,
        usageReservationId: previousOutcome?.submissionEvidence?.usageReservationId ?? reservationId,
        ...(communityReservationKey ? { communityReservationId: communityReservationKey } : {}),
        ...(previousOutcome
          ? (previousOutcome.submissionEvidence?.heartbeatId
            ? { heartbeatId: previousOutcome.submissionEvidence.heartbeatId } : {})
          : (attemptHeartbeatId ? { heartbeatId: attemptHeartbeatId } : {})),
        resolutionState: null,
        completedAt: null
      };
      const inserted = await insert('action_submission', id, record, {
        idempotencyKey: record.idempotencyKey,
        parentId: record.jobId,
        state,
        createdAt: record.startedAt
      });
      if (inserted === 1) return { status: state === 'receipt-saved' ? 'receipt-saved' : 'started', submission: clone(record) };
      const winner = await get('action_submission', id);
      if (!winner || winner.jobId !== record.jobId ||
          winner.idempotencyKey !== record.idempotencyKey || winner.actionId !== id ||
          (reservationId && winner.usageReservationId && winner.usageReservationId !== reservationId) ||
          (winner.communityReservationId ?? null) !== communityReservationKey) {
        return { status: 'conflict', submission: null };
      }
      return {
        status: winner.state === 'receipt-saved' ? 'receipt-saved' :
          winner.state === 'readback-saved' ? 'readback-saved' : 'already-started',
        submission: clone(winner)
      };
    },
    async savePublicActionSubmissionReceipt(actionId, receiptInput, receivedAt) {
      const id = text(actionId, 'actionId');
      const at = iso(receivedAt, 'receivedAt');
      const receipt = createPublicActionSubmissionReceipt(receiptInput);
      const current = await get('action_submission', id);
      if (!current) return false;
      if (current.state === 'receipt-saved' || current.state === 'readback-saved') {
        return same(current.receipt, receipt);
      }
      if (current.state !== 'started') return false;
      const next = { ...current, state: 'receipt-saved', receipt, receiptSavedAt: at };
      const result = await runAdmitted(
        'heartbeat-action-submission-state-update-write',
        'receipt-saved', at, JSON.stringify(next), 'action_submission', id, 'started'
      );
      const changes = result.meta?.changes ?? result.changes ?? 0;
      if (changes === 1) return true;
      const latest = await get('action_submission', id);
      return latest?.state === 'receipt-saved' && same(latest.receipt, receipt);
    },
    async completePublicActionSubmissionReadback(actionId, resolution, completedAt) {
      const id = text(actionId, 'actionId');
      const at = iso(completedAt, 'completedAt');
      if (!resolution || typeof resolution !== 'object' ||
          !['visible', 'not-visible', 'uncertain'].includes(resolution.state)) {
        throw new TypeError('public action readback completion requires a valid resolution');
      }
      const current = await get('action_submission', id);
      if (!current) return { status: 'not-found' };
      if (resolution.state === 'uncertain') return { status: 'pending', submission: clone(current) };
      if (current.state === 'readback-saved') {
        return current.resolutionState === resolution.state
          ? { status: 'already-completed', submission: clone(current) }
          : { status: 'conflict', submission: clone(current) };
      }
      if (!['prepared', 'started', 'receipt-saved'].includes(current.state)) {
        return { status: 'conflict', submission: clone(current) };
      }
      const outcome = await get('action_outcome', id);
      if (!outcome || outcome.resolution?.state !== resolution.state) {
        return { status: 'outcome-not-confirmed', submission: clone(current) };
      }
      const next = {
        ...current,
        state: 'readback-saved',
        resolutionState: resolution.state,
        completedAt: at
      };
      const result = await runAdmitted(
        'heartbeat-action-submission-state-update-write',
        'readback-saved', at, JSON.stringify(next), 'action_submission', id, current.state
      );
      const changes = result.meta?.changes ?? result.changes ?? 0;
      if (changes === 1) return { status: 'completed', submission: clone(next) };
      const latest = await get('action_submission', id);
      return latest?.state === 'readback-saved' && latest.resolutionState === resolution.state
        ? { status: 'already-completed', submission: clone(latest) }
        : { status: 'conflict', submission: clone(latest) };
    },
    async getPublicActionSubmission(actionId) {
      return clone(await get('action_submission', text(actionId, 'actionId')));
    },
    async getSubmittedPostAttemptCountForUtcDate(utcDate) {
      const day = text(utcDate, 'utcDate');
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(day)) throw new TypeError('utcDate must be a YYYY-MM-DD UTC date');
      const dayMs = Date.parse(day + 'T00:00:00.000Z');
      if (!Number.isFinite(dayMs) || new Date(dayMs).toISOString().slice(0, 10) !== day) {
        throw new TypeError('utcDate must be a real calendar date');
      }
      const nextDay = new Date(dayMs + 86_400_000).toISOString().slice(0, 10);
      const afterNextDay = new Date(dayMs + 172_800_000).toISOString().slice(0, 10);
      const dayStart = day + 'T00:00:00.000Z';
      const afterNextDayStart = afterNextDay + 'T00:00:00.000Z';
      const row = await firstAdmitted(
        'heartbeat-submitted-post-attempt-count-read',
        day, nextDay, day, nextDay, dayStart, afterNextDayStart
      );
      const submittedCount = Number(row?.submitted_count ?? 0);
      const invalidStartedAtCount = Number(row?.invalid_started_at_count ?? 0);
      const count = Number(row?.utc_day_count ?? 0);
      const nextUtcDateCount = Number(row?.next_utc_day_count ?? 0);
      if (![submittedCount, invalidStartedAtCount, count, nextUtcDateCount].every(Number.isSafeInteger) ||
          submittedCount < 0 || invalidStartedAtCount < 0 || count < 0 || nextUtcDateCount < 0) {
        throw new Error('submitted-post-attempt-count-readback-invalid');
      }
      if (invalidStartedAtCount > 0) {
        return { status: 'unavailable', count: null, submittedCount, invalidStartedAtCount,
          reason: 'submitted-post-started-at-invalid' };
      }
      return { status: 'available', count, submittedCount, invalidStartedAtCount: 0,
        nextUtcDate: nextDay, nextUtcDateCount };
    },
    async listPendingPublicActionSubmissions(limit = 9, at = now()) {
      const bounded = positive(limit, 'limit', 50);
      const timestamp = iso(at, 'now');
      const rows = await allAdmitted('heartbeat-pending-public-action-submissions-read', timestamp, bounded);
      return rows.map(row => ({
        submission: parse({ payload_json: row.submission_json }),
        intent: parse({ payload_json: row.intent_json })?.intent ?? null,
        job: parse({ payload_json: row.job_json }),
        outcome: row.outcome_json ? (() => {
          const value = parse({ payload_json: row.outcome_json });
          const { _history, ...latest } = value ?? {};
          return latest;
        })() : null
      })).filter(item => item.submission && item.intent && item.job);
    },
    async getPublicActionIntent(id) {
      const record=await get('action_intent',text(id,'actionId'));
      return record ? clone(record.intent) : null;
    },
    async getPublicOutcome(id) {
      const value = await get('action_outcome', text(id, 'actionId'));
      if (!value) return null;
      const { _history, ...latest } = value;
      return clone(latest);
    },
    async listPublicActionStatesForJobs(jobIds) {
      if (!Array.isArray(jobIds)) throw new TypeError('jobIds must be an array');
      const ids = [...new Set(jobIds.map(id => text(id, 'jobId')))];
      if (ids.length > 500) throw new RangeError('public action state lookup is limited to 500 jobs');
      const states = [];
      for (let offset = 0; offset < ids.length; offset += 90) {
        const chunk = ids.slice(offset, offset + 90);
        const rows = await allAdmitted('heartbeat-public-action-states-for-jobs-read', JSON.stringify(chunk));
        const seen = new Set();
        for (const row of rows) {
          if (seen.has(row.job_id)) continue;
          seen.add(row.job_id);
          const record = parse({ payload_json: row.intent_payload_json });
          if (!record?.intent) throw new Error('public-action-state-intent-missing');
          const outcomeRecord = row.outcome_payload_json
            ? parse({ payload_json: row.outcome_payload_json }) : null;
          const { _history, ...latestOutcome } = outcomeRecord ?? {};
          const submissionRecord = row.submission_payload_json
            ? parse({ payload_json: row.submission_payload_json }) : null;
          states.push({
            jobId: row.job_id,
            intent: clone(record.intent),
            outcome: outcomeRecord ? clone(latestOutcome) : null,
            outcomeHistory: outcomeRecord && Array.isArray(_history)
              ? _history.slice(0, 21).map(entry => ({
                actionId: entry?.actionId ?? null,
                idempotencyKey: entry?.idempotencyKey ?? null,
                kind: entry?.kind ?? null,
                transportOutcome: entry?.transportOutcome ?? null,
                resolution: entry?.resolution && typeof entry.resolution === 'object'
                  ? clone(entry.resolution) : null,
                communityReservationReleased: entry?.communityReservationReleased === true,
                recordedAt: entry?.recordedAt ?? null,
                sequence: entry?.sequence ?? null
              }))
              : outcomeRecord ? null : [],
            submission: submissionRecord ? {
              ...clone(submissionRecord),
              recordId: row.submission_record_id,
              parentId: row.submission_parent_id,
              recordIdempotencyKey: row.submission_idempotency_key,
              recordState: row.submission_state,
              recordCreatedAt: row.submission_created_at,
              recordUpdatedAt: row.submission_updated_at
            } : null
          });
        }
      }
      return states;
    },
    getPublicOutcomeHistory,
    async listPublicActionHistory(limit = 50) {
      const bounded = positive(limit, 'limit', 200);
      // Filter and bound in D1, then join outcomes in the same query. The
      // previous implementation scanned up to 2,000 intents and issued one
      // additional D1 lookup per matching action on every history request.
      const result = await allAdmitted('heartbeat-public-action-history-read', bounded);
      return result.map((row) => {
        const record = parse({ payload_json: row.intent_payload_json });
        const intent = record?.intent;
        const outcome = row.outcome_payload_json ? parse({ payload_json: row.outcome_payload_json }) : null;
        if (!intent) throw new Error('public-action-history-intent-missing');
        const payload = intent.payload && typeof intent.payload === 'object' ? intent.payload : {};
        const readback = outcome?.publicReadbackEvidence ??
          (outcome?.publicReadback && typeof outcome.publicReadback === 'object' ? outcome.publicReadback : null);
        const submission = outcome?.submissionEvidence && typeof outcome.submissionEvidence === 'object'
          ? outcome.submissionEvidence : null;
        return {
          actionId: intent.id,
          jobId: record.jobId ?? null,
          attemptNumber: record.attemptNumber ?? 1,
          kind: intent.kind,
          sourceId: intent.sourceId ?? null,
          createdAt: intent.createdAt ?? record.savedAt ?? null,
          publicText: typeof (payload.text ?? payload.commentText ?? payload.content) === 'string'
            ? (payload.text ?? payload.commentText ?? payload.content).slice(0, 1000) : null,
          postId: typeof (payload.postId ?? payload.post_id ?? payload.threadId ?? intent.sourceId) === 'string'
            ? (payload.postId ?? payload.post_id ?? payload.threadId ?? intent.sourceId) : null,
          parentCommentId: typeof (payload.parentCommentId ?? payload.parent_id) === 'string'
            ? (payload.parentCommentId ?? payload.parent_id) : null,
          transportOutcome: outcome?.transportOutcome ?? 'unknown',
          publicReadback: readback ? {
            available: readback.available === true,
            visible: readback.visible === true,
            remoteId: typeof readback.remoteId === 'string' ? readback.remoteId : null,
            threadPostId: typeof readback.threadPostId === 'string' ? readback.threadPostId : null,
            publicUrl: typeof readback.publicUrl === 'string' ? readback.publicUrl : null,
            verificationStatus: typeof readback.verificationStatus === 'string' ? readback.verificationStatus : 'unknown',
            evidence: typeof readback.evidence === 'string' ? [readback.evidence.slice(0, 240)]
              : Array.isArray(readback.evidence) ? readback.evidence.slice(0, 5) : [],
            readbackAt: typeof readback.readbackAt === 'string' ? readback.readbackAt : null,
            errorCode: typeof readback.errorCode === 'string' ? readback.errorCode : null
          } : null,
          submissionEvidence: submission ? {
            status: Number.isInteger(submission.status) ? submission.status : null,
            remoteId: typeof submission.remoteId === 'string' ? submission.remoteId : null,
            verificationRequired: submission.verificationRequired === true,
            verificationStatus: typeof submission.verificationStatus === 'string' ? submission.verificationStatus : 'unknown',
            verified: submission.verified === true,
            verificationReason: typeof submission.verificationReason === 'string' ? submission.verificationReason : null,
            verificationAttemptCount: Number.isInteger(submission.verificationAttemptCount) ? submission.verificationAttemptCount : 0,
            verificationAnswerSubmitted: typeof submission.verificationAnswerSubmitted === 'string' ? submission.verificationAnswerSubmitted : null,
            verificationLearningRecordSaved: submission.verificationLearningRecordSaved === true
          } : null,
          resolutionState: outcome?.resolution?.state ?? 'unresolved',
          resolutionReason: outcome?.resolution?.reason ?? null
        };
      });
    },
    async listRecentPublicComments(limit = 10) {
      const bounded = positive(limit, 'limit', 50);
      const records = await allAdmitted('heartbeat-recent-public-comments-read', bounded);
      return records.map(row => {
        const saved = parse({ payload_json: row.intent_payload_json });
        const intent = saved?.intent;
        const payload = intent?.payload && typeof intent.payload === 'object' ? intent.payload : {};
        const publicText = payload.text ?? payload.commentText ?? payload.content;
        if (!intent || typeof publicText !== 'string' || !publicText.trim()) return null;
        return {
          actionId: intent.id,
          kind: intent.kind,
          createdAt: intent.createdAt ?? saved.savedAt ?? row.intent_created_at,
          publicText: publicText.slice(0, 1000),
          sourceId: intent.sourceId ?? null,
          submolt: typeof payload.submolt === 'string' && payload.submolt.trim()
            ? payload.submolt.trim().slice(0, 80) : null,
          inspirationIds: Array.isArray(payload.creativeInspirationIds)
            ? payload.creativeInspirationIds.filter(value => typeof value === 'string' && value.trim()).slice(0, 9)
            : [],
          publicReadback: { visible: true }
        };
      }).filter(Boolean);
    },
    async upsertPostSlot(slot) {
      const key=text(slot?.key,'postSlot.key'); text(slot?.localDate,'postSlot.localDate'); iso(slot.scheduledAtUtc,'postSlot.scheduledAtUtc');
      const existing=await get('post_slot',key);
      if (existing) { if (same(existing,slot)) return clone(existing); throw new Error('post slot key conflict'); }
      await insert('post_slot',key,slot,{dayUtc:slot.localDate,scheduledAt:slot.scheduledAtUtc,state:slot.state??null,createdAt:slot.scheduledAtUtc});
      return clone(await get('post_slot',key));
    },
    async updatePostSlot(slot) {
      const key=text(slot?.key,'postSlot.key');
      text(slot?.localDate,'postSlot.localDate');
      iso(slot.scheduledAtUtc,'postSlot.scheduledAtUtc');
      const existing=await get('post_slot',key);
      if (!existing) return false;
      if (existing.localDate !== slot.localDate || existing.scheduledAtUtc !== slot.scheduledAtUtc) {
        throw new Error('post slot identity conflict');
      }
      return await replace('post_slot',key,slot,{
        dayUtc:slot.localDate,scheduledAt:slot.scheduledAtUtc,state:slot.state??null,createdAt:slot.scheduledAtUtc
      }) === 1;
    },
    async listPostSlots(localDate) {
      const result = await allAdmitted('heartbeat-post-slots-by-day-read', localDate);
      return result.map(parse);
    },
    async saveNotification(notification) {
      const id=text(notification?.id,'notification.id'), receivedAt=iso(notification.receivedAt,'notification.receivedAt');
      const value={...clone(notification),id,receivedAt,acknowledgedAt:null,replyJobId:null};
      const existing=await get('notification',id);
      if (existing) { const comparable={...existing,acknowledgedAt:null,replyJobId:null}; if(same(comparable,value)) return clone(existing); throw new Error('notification ID conflict'); }
      await insert('notification',id,value,{createdAt:receivedAt,state:'pending'});
      return clone(await get('notification',id));
    },
    async getNotification(notificationId) {
      return clone(await get('notification', text(notificationId, 'notificationId')));
    },
    async getNotificationsByIds(ids) {
      if (!Array.isArray(ids) || ids.length > 1_000) throw new TypeError('notification IDs must be an array of at most 1,000 items');
      const unique = [...new Set(ids.map((id) => text(id, 'notificationId')))];
      if (!unique.length) return [];
      const result = [];
      for (let offset = 0; offset < unique.length; offset += 90) {
        const chunk = unique.slice(offset, offset + 90);
        result.push(...await allAdmitted(
          'heartbeat-notifications-by-ids-read', JSON.stringify(chunk)
        ));
      }
      return result.map((row) => clone(parse(row)));
    },
    async getNotificationScanCursor() {
      return clone(await get('notification_scan_cursor', 'singleton'));
    },
    async setNotificationScanCursor(postId, {
      pageCursor = null,
      pagePostIds = []
    } = {}) {
      if (postId !== null && (typeof postId !== 'string' || !postId.trim())) throw new TypeError('postId must be null or a non-empty string');
      if (pageCursor !== null && (typeof pageCursor !== 'string' || pageCursor.length > 512 ||
          /[\u0000-\u001f]/u.test(pageCursor))) throw new TypeError('pageCursor must be null or a valid inbox cursor');
      if (!Array.isArray(pagePostIds) || pagePostIds.length > 100 ||
          pagePostIds.some(id => typeof id !== 'string' || !id.trim() || id.length > 160 ||
            /[\u0000-\u001f]/u.test(id))) throw new TypeError('pagePostIds must be a bounded list of valid post IDs');
      const timestamp = now();
      const value = {
        postId: postId === null ? null : postId.trim(),
        pageCursor,
        pagePostIds: [...new Set(pagePostIds.map(id => id.trim()))],
        updatedAt: timestamp
      };
      const existing = await get('notification_scan_cursor', 'singleton');
      if (existing) {
        await replace('notification_scan_cursor', 'singleton', value, { state: 'active', updatedAt: timestamp });
      } else {
        await insert('notification_scan_cursor', 'singleton', value, { state: 'active', createdAt: timestamp, updatedAt: timestamp });
      }
      return clone(value);
    },
    async setNotificationContinuationCheckpoint(input = {}) {
      const { pageCursor, scanCursor } = input;
      if (pageCursor !== null && (typeof pageCursor !== 'string' || !pageCursor.trim())) {
        throw new TypeError('pageCursor must be null or a non-empty string');
      }
      if (scanCursor !== null && (typeof scanCursor !== 'string' || !scanCursor.trim())) {
        throw new TypeError('scanCursor must be null or a non-empty string');
      }
      if (Object.hasOwn(input, 'expectedPageCursor')) {
        const expectedPageCursor = input.expectedPageCursor;
        if (expectedPageCursor !== null &&
            (typeof expectedPageCursor !== 'string' || !expectedPageCursor.trim())) {
          throw new TypeError('expectedPageCursor must be null or a non-empty string');
        }
        const existingPage = await get('notification_page_cursor', 'singleton');
        if ((existingPage?.cursor ?? null) !== expectedPageCursor) return false;
      }
      if (typeof db.batchAdmitted !== 'function') throw new Error('atomic notification checkpoint storage is unavailable');
      const timestamp = now();
      const pageValue = { cursor: pageCursor === null ? null : pageCursor.trim(), updatedAt: timestamp };
      const scanValue = { postId: scanCursor === null ? null : scanCursor.trim(), pageCursor: null, pagePostIds: [], updatedAt: timestamp };
      const results = await db.batchAdmitted([
        { queryId: 'heartbeat-notification-page-checkpoint',
          values: ['notification_page_cursor', timestamp, timestamp, JSON.stringify(pageValue)] },
        { queryId: 'heartbeat-notification-scan-checkpoint',
          values: ['notification_scan_cursor', timestamp, timestamp, JSON.stringify(scanValue)] }
      ]);
      if (!Array.isArray(results) || results.length !== 2 ||
          results.some(result => (result?.meta?.changes ?? result?.changes ?? 0) !== 1)) {
        throw new Error('notification continuation checkpoint batch was not confirmed');
      }
      const [savedPage, savedScan] = await Promise.all([
        get('notification_page_cursor', 'singleton'),
        get('notification_scan_cursor', 'singleton')
      ]);
      if (savedPage?.cursor !== pageValue.cursor || savedScan?.postId !== scanValue.postId) {
        throw new Error('notification continuation checkpoint readback was not confirmed');
      }
      return { pageCursor: savedPage.cursor, scanCursor: savedScan.postId, updatedAt: timestamp };
    },

    async getNotificationDraftPacing() {
      return clone(await get('notification_draft_pacing', 'singleton'));
    },
    async setNotificationDraftPacing(value) {
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('notification draft pacing is required');
      const lastDraftAt = iso(value.lastDraftAt, 'lastDraftAt');
      const nextDraftAt = iso(value.nextDraftAt, 'nextDraftAt');
      if (Date.parse(nextDraftAt) <= Date.parse(lastDraftAt)) throw new TypeError('nextDraftAt must follow lastDraftAt');
      const existing = await get('notification_draft_pacing', 'singleton');
      if (existing && Date.parse(existing.lastDraftAt) >= Date.parse(lastDraftAt)) {
        return { ...clone(existing), reserved: false };
      }
      const timestamp = now();
      const stored = { lastDraftAt, nextDraftAt, updatedAt: timestamp };
      if (existing) await replace('notification_draft_pacing', 'singleton', stored, { state: 'active', updatedAt: timestamp });
      else await insert('notification_draft_pacing', 'singleton', stored, { state: 'active', createdAt: timestamp, updatedAt: timestamp });
      const saved = await get('notification_draft_pacing', 'singleton');
      if (!saved || saved.lastDraftAt !== lastDraftAt || saved.nextDraftAt !== nextDraftAt) {
        throw new Error('notification-draft-pacing-readback-mismatch');
      }
      return { ...clone(saved), reserved: true };
    },
    async releaseNotificationDraftPacing(value) {
      const lastDraftAt = iso(
        typeof value === 'string' ? value : value?.lastDraftAt,
        'lastDraftAt'
      );
      // Compare-and-delete makes rollback safe under overlapping heartbeats:
      // a newer reservation cannot be removed by an older failed attempt.
      const result = await runAdmitted(
        'heartbeat-notification-draft-pacing-release-write',
        'notification_draft_pacing', 'singleton', lastDraftAt
      );
      return (result.meta?.changes ?? result.changes ?? 0) === 1;
    },
    async getNotificationPageCursor() {
      const value = await get('notification_page_cursor', 'singleton');
      return typeof value?.cursor === 'string' && value.cursor.trim() ? value.cursor : null;
    },
    async setNotificationPageCursor(cursor, options = {}) {
      if (cursor !== null && (typeof cursor !== 'string' || !cursor.trim())) throw new TypeError('page cursor must be null or a non-empty string');
      if (!options || typeof options !== 'object' || Array.isArray(options)) throw new TypeError('page cursor options must be an object');
      const hasExpectedCursor = Object.hasOwn(options, 'expectedCursor');
      const expectedCursor = options.expectedCursor;
      if (hasExpectedCursor && expectedCursor !== null &&
          (typeof expectedCursor !== 'string' || !expectedCursor.trim())) {
        throw new TypeError('expected page cursor must be null or a non-empty string');
      }
      const timestamp = now();
      const value = { cursor, updatedAt: timestamp };
      const existing = await get('notification_page_cursor', 'singleton');
      if (hasExpectedCursor && (existing?.cursor ?? null) !== expectedCursor) return false;
      if (existing) await replace('notification_page_cursor', 'singleton', value, { state: 'active', updatedAt: timestamp });
      else await insert('notification_page_cursor', 'singleton', value, { state: 'active', createdAt: timestamp, updatedAt: timestamp });
      return clone(value);
    },
    async getNotificationCommentPageState(postId) {
      return clone(await get('notification_comment_page_cursor', text(postId, 'postId')));
    },
    async getNotificationCommentPageStates(postIds) {
      if (!Array.isArray(postIds)) throw new TypeError('postIds must be an array');
      const ids = [...new Set(postIds.map(postId => text(postId, 'postId')))].slice(0, 500);
      const states = [];
      const positions = new Map(ids.map((id, index) => [id, index]));
      for (let offset = 0; offset < ids.length; offset += 90) {
        const chunk = ids.slice(offset, offset + 90);
        const rows = await allAdmitted(
          'heartbeat-notification-comment-page-states-by-ids-read',
          'notification_comment_page_cursor', JSON.stringify(chunk)
        );
        for (const row of rows) states.push({ ...parse(row), postId: row.record_id });
      }
      return states.sort((a, b) => (positions.get(a.postId) ?? 0) - (positions.get(b.postId) ?? 0));
    },
    async listPendingNotificationCommentPageStates(limit = 100) {
      const bounded = positive(limit, 'limit', 500);
      const pending = await allAdmitted(
        'heartbeat-pending-notification-comment-page-states-read',
        'notification_comment_page_cursor', bounded
      );
      return pending.map((row) => ({ postId: row.record_id, ...parse(row) }));
    },
    async setNotificationCommentPageState(postId, state) {
      const id = text(postId, 'postId');
      if (state === null) {
        await runAdmitted(
          'heartbeat-notification-comment-page-state-delete-write',
          'notification_comment_page_cursor', id
        );
        return true;
      }
      if (!state || typeof state !== 'object' || Array.isArray(state)) {
        throw new TypeError('comment page state must be an object or null');
      }
      const existing = await get('notification_comment_page_cursor', id);
      const previous = existing && typeof existing === 'object' && !Array.isArray(existing) ? existing : {};
      const choose = (key, fallback) => state[key] !== undefined
        ? state[key] : previous[key] !== undefined ? previous[key] : fallback;
      const normalizeIds = (raw, label, maximum, maximumLength) => {
        if (!Array.isArray(raw) || raw.length > maximum ||
            raw.some(value => typeof value !== 'string' || !value.trim() ||
              value.length > maximumLength || /[\u0000-\u001f]/u.test(value))) {
          throw new TypeError(label + ' must be a bounded list of valid IDs');
        }
        return [...new Set(raw.map(value => value.trim()))].slice(-maximum);
      };
      const cursor = choose('cursor', null);
      const nextCursor = choose('nextCursor', null);
      for (const [field, value] of [['cursor', cursor], ['next cursor', nextCursor]]) {
        if (value !== null && (typeof value !== 'string' || !value.trim() ||
            value.length > 512 || /[\u0000-\u001f]/u.test(value))) {
          throw new TypeError('comment page ' + field + ' must be null or a bounded non-empty string');
        }
      }
      const limit = choose('limit', 100);
      if (!Number.isInteger(limit) || limit < 1 || limit > 200) {
        throw new TypeError('comment page limit must be an integer from 1 to 200');
      }
      const processedCommentIds = normalizeIds(
        choose('processedCommentIds', []), 'processed comment IDs', 500, 160
      );
      const pendingCommentIds = normalizeIds(
        choose('pendingCommentIds', []), 'pending comment IDs', 100, 160
      );
      const hasMoreSelected = choose('hasMoreSelected', false);
      const hasMorePages = choose('hasMorePages', false);
      const retry = choose('retry', false);
      const readFailed = choose('readFailed', false);
      for (const [field, value] of Object.entries({ hasMoreSelected, hasMorePages, retry, readFailed })) {
        if (typeof value !== 'boolean') throw new TypeError('comment page ' + field + ' flag must be boolean');
      }
      const timestamp = now();
      const value = {
        cursor: cursor === null ? null : cursor.trim(),
        limit,
        processedCommentIds,
        pendingCommentIds,
        nextCursor: nextCursor === null ? null : nextCursor.trim(),
        hasMoreSelected,
        hasMorePages,
        retry,
        readFailed,
        updatedAt: timestamp
      };
      if (existing) await replace('notification_comment_page_cursor', id, value, { state: 'active', updatedAt: timestamp });
      else await insert('notification_comment_page_cursor', id, value, { state: 'active', createdAt: timestamp, updatedAt: timestamp });
      return clone(value);
    },
    async linkNotificationReplyJob(notificationId, replyJobId) {
      const id = text(notificationId, 'notificationId');
      const reply = text(replyJobId, 'replyJobId');
      const notification = await get('notification', id);
      if (!notification) throw new Error('notification not found');
      if (notification.retiredAt || notification.expiredAt) {
        throw new Error('terminal-notification-cannot-be-linked-to-reply');
      }
      if (notification.acknowledgedAt && notification.replyJobId === reply) return clone(notification);
      if (notification.acknowledgedAt) throw new Error('notification already acknowledged by a different reply');
      const job = await get('job', reply);
      if (!job || job.kind !== 'notification-reply') throw new Error('notification reply job must be saved before linking');
      if (notification.replyJobId === reply) return clone(notification);
      if (notification.replyJobId) throw new Error('notification already linked to a different reply');
      const updated = { ...notification, replyJobId: reply };
      const result = await runAdmitted(
        'heartbeat-link-notification-reply-job-write',
        JSON.stringify(updated), now(), id, reply
      );
      if (!(result.meta?.changes ?? result.changes ?? 0)) {
        const current = await get('notification', id);
        if (current?.replyJobId === reply && !current.retiredAt && !current.expiredAt) return clone(current);
        if (current?.retiredAt || current?.expiredAt) throw new Error('terminal-notification-cannot-be-linked-to-reply');
        if (current?.acknowledgedAt) throw new Error('notification already acknowledged by a different reply');
        throw new Error('notification already linked to a different reply');
      }
      return clone(await get('notification', id));
    },
    async listPendingNotifications(limit=100) {
      const bounded=positive(limit,'limit',500);
      const result=await allAdmitted('heartbeat-pending-notifications-read', bounded);
      return result.map(parse).filter((item)=>!item.acknowledgedAt);
    },
    async listPendingNotificationsWithJobs(limit=100) {
      const bounded=positive(limit,'limit',500);
      const result=await allAdmitted('heartbeat-pending-notifications-with-jobs-read', bounded);
      return result.map((row)=>{
        const notification=parse({payload_json:row.notification_payload_json});
        return notification.acknowledgedAt ? null : {
          ...notification,
          linkedReplyJob: row.linked_reply_job_payload_json
            ? parse({payload_json:row.linked_reply_job_payload_json}) : null
        };
      }).filter(Boolean);
    },
    async expireNotification(notificationId, at, reason = 'notification-reply-expired') {
      const id = text(notificationId, 'notificationId');
      const timestamp = iso(at ?? now(), 'expiredAt');
      const expiryReason = text(reason, 'expiryReason');
      const existing = await get('notification', id);
      if (!existing) return null;
      if (existing.acknowledgedAt || existing.expiredAt || existing.retiredAt) return clone(existing);
      const updated = { ...existing, state: 'expired', expiredAt: timestamp, expiryReason };
      await replace('notification', id, updated, { state: 'expired', updatedAt: timestamp });
      const saved = await get('notification', id);
      if (!saved?.expiredAt || saved.state !== 'expired') throw new Error('notification-expiry-save-not-confirmed');
      return clone(saved);
    },
    async expireNotifications(entries) {
      if (!Array.isArray(entries) || entries.length > 500) {
        throw new TypeError('notification expiry entries must be an array of at most 500 items');
      }
      if (!entries.length) return [];
      if (typeof db.batchAdmitted !== 'function') throw new Error('notification-expiry-batch-unavailable');

      const outcomes = [];
      // Keep each atomic D1 batch comfortably below the statement ceiling while
      // collapsing per-notification read/verify round-trips into one request.
      for (let offset = 0; offset < entries.length; offset += 200) {
        const chunk = entries.slice(offset, offset + 200);
        const statements = [];
        const slots = [];

        for (const entry of chunk) {
          const notification = entry?.notification;
          const id = text(notification?.id, 'notification.id');
          const timestamp = iso(entry.at ?? now(), 'expiredAt');
          const expiryReason = text(entry.reason ?? 'notification-reply-expired', 'expiryReason');
          let jobResultIndex = null;
          const expectedJob = entry.expectedReplyJob ?? null;
          const jobUpdate = entry.replyJobUpdate ?? null;

          if (jobUpdate) {
            if (!expectedJob || expectedJob.id !== jobUpdate.id ||
                expectedJob.kind !== 'notification-reply' || jobUpdate.kind !== 'notification-reply' ||
                !['queued', 'deferred', 'held'].includes(expectedJob.state) ||
                jobUpdate.state !== 'failed' || jobUpdate.reason !== 'notification-reply-expired') {
              throw new TypeError('notification expiry reply-job transition is invalid');
            }
            jobResultIndex = statements.length;
            statements.push({
              queryId: 'heartbeat-notification-expiry-job',
              values: [
                jobUpdate.idempotencyKey ?? null,
                jobUpdate.state,
                jobUpdate.priority ?? null,
                jobUpdate.scheduledAt ?? jobUpdate.createdAt ?? null,
                timestamp,
                JSON.stringify(jobUpdate),
                jobUpdate.id,
                expectedJob.state,
                expectedJob.reason ?? null
              ]
            });
          }

          const { linkedReplyJob: _linkedReplyJob, ...persistedNotification } = notification;
          const updatedNotification = {
            ...persistedNotification,
            state: 'expired',
            expiredAt: timestamp,
            expiryReason
          };
          const notificationResultIndex = statements.length;
          statements.push({
            queryId: 'heartbeat-notification-expiry-record',
            values: [timestamp, JSON.stringify(updatedNotification), id]
          });
          slots.push({ notificationId: id, replyJobId: jobUpdate?.id ?? null, jobResultIndex, notificationResultIndex });
        }

        const batchResults = await db.batchAdmitted(statements);
        if (!Array.isArray(batchResults) || batchResults.length !== statements.length) {
          throw new Error('notification-expiry-batch-result-invalid');
        }
        const changesAt = index => Number(batchResults[index]?.meta?.changes ?? batchResults[index]?.changes ?? 0);
        for (const slot of slots) {
          const notificationExpired = changesAt(slot.notificationResultIndex) > 0;
          const replyJobExpired = slot.jobResultIndex !== null && changesAt(slot.jobResultIndex) > 0;
          outcomes.push({
            notificationId: slot.notificationId,
            notificationExpired,
            replyJobExpired,
            replyJobId: replyJobExpired ? slot.replyJobId : null
          });
        }
      }
      return outcomes;
    },
    async retireNotification(notificationId, at, reason = 'no-reply-needed', category = null) {
      const id = text(notificationId, 'notificationId');
      const timestamp = iso(at ?? now(), 'retiredAt');
      const retirementReason = text(reason, 'retirementReason');
      const notificationCategory = category === null || category === undefined
        ? null : text(category, 'notification.category');
      if (notificationCategory && !/^[a-z][a-z0-9_-]{0,31}$/u.test(notificationCategory)) {
        throw new TypeError('notification.category is invalid');
      }
      const existing = await get('notification', id);
      if (!existing) return null;
      if (existing.retiredAt) return clone(existing);
      if (existing.acknowledgedAt || existing.replyJobId || existing.expiredAt) {
        throw new Error('notification-is-already-linked-to-reply-or-terminal-state');
      }
      const updated = {
        ...existing,
        ...(notificationCategory ? { category: notificationCategory } : {}),
        state: 'retired',
        retiredAt: timestamp,
        retirementReason
      };
      const result = await runAdmitted(
        'heartbeat-retire-notification-write',
        JSON.stringify(updated), timestamp, id
      );
      if (!(result.meta?.changes ?? result.changes ?? 0)) {
        const current = await get('notification', id);
        if (current?.retiredAt) return clone(current);
        throw new Error('notification-is-already-linked-to-reply-or-terminal-state');
      }
      const saved = await get('notification', id);
      if (!saved?.retiredAt || saved.state !== 'retired' ||
          saved.retirementReason !== retirementReason ||
          (notificationCategory && saved.category !== notificationCategory)) {
        throw new Error('notification-retirement-save-not-confirmed');
      }
      return clone(saved);
    },
    async acknowledgeNotification(notificationId,replyJobId,at) {
      const id=text(notificationId,'notificationId'), reply=text(replyJobId,'replyJobId'), timestamp=iso(at,'now');
      const notification=await get('notification',id);
      if (!notification) throw new Error('notification not found');
      if (notification.retiredAt || notification.expiredAt) {
        throw new Error('terminal-notification-cannot-be-acknowledged-by-reply');
      }
      if (notification.acknowledgedAt) {
        if (notification.replyJobId===reply) return clone(notification);
        throw new Error('notification already acknowledged by a different reply');
      }
      const replyJob=await get('job',reply);
      if (!replyJob || replyJob.kind!=='notification-reply') throw new Error('notification reply job must be saved before acknowledgement');
      const updated={...notification,acknowledgedAt:timestamp,replyJobId:reply};
      const result=await runAdmitted(
        'heartbeat-acknowledge-notification-write',
        JSON.stringify(updated), timestamp, id
      );
      if(!(result.meta?.changes??result.changes??0)) {
        const current=await get('notification',id);
        if(current?.replyJobId===reply) return clone(current);
        throw new Error('notification already acknowledged by a different reply');
      }
      return clone(updated);
    },
    async saveIdeaUse(ideaUse) {
      const id=text(ideaUse?.id,'ideaUse.id'), cardId=text(ideaUse?.cardId,'ideaUse.cardId');
      const slot=text(ideaUse?.postSlotKey,'ideaUse.postSlotKey'), theme=text(ideaUse?.theme,'ideaUse.theme');
      const selectedAt=iso(ideaUse?.selectedAt,'ideaUse.selectedAt');
      if (!ideaUse.creativeFingerprint || typeof ideaUse.creativeFingerprint!=='object') throw new TypeError('ideaUse.creativeFingerprint must be an object');
      if (ideaUse.status!=='reserved') throw new TypeError('new idea use must have reserved status');
      const value={...clone(ideaUse),id,cardId,postSlotKey:slot,theme,selectedAt,status:'reserved'};
      const existing=await get('idea_use',id);
      if (existing) { if(same(existing,value)) return clone(existing); throw new Error('idea use ID conflict'); }
      const byCard=await firstAdmitted('heartbeat-runtime-record-by-type-secondary-key-read', 'idea_use', cardId);
      if(byCard) throw new Error('idea card already used');
      const bySlot=await firstAdmitted('heartbeat-runtime-record-by-type-tertiary-key-read', 'idea_use', slot);
      if(bySlot) throw new Error('post slot already has an idea');
      await insert('idea_use',id,value,{secondaryKey:cardId,tertiaryKey:slot,createdAt:selectedAt});
      const saved=await get('idea_use',id);
      if(!saved) throw new Error('idea-use-save-not-confirmed');
      return clone(saved);
    },
    async listIdeaHistory(limit=500) { return rows('idea_use',positive(limit,'limit',5000)); },
    async recordIdeaPerformance(performance) {
      const cardId=text(performance?.cardId,'performance.cardId');
      const postId=text(performance?.postId,'performance.postId');
      const observedAt=iso(performance?.observedAt,'observedAt');
      if(performance.outcome!=='published_and_verified') throw new Error('idea performance requires an independently verified public post');
      const metrics=performance.metrics??{};
      if(!metrics || typeof metrics!=='object' || Array.isArray(metrics)) throw new TypeError('performance.metrics must be an object');
      const clean={};
      for(const key of ['impressions','likes','comments','replies']) {
        if(metrics[key]===undefined || metrics[key]===null) continue;
        if(!Number.isFinite(metrics[key]) || metrics[key]<0) throw new RangeError('performance metrics must be non-negative numbers');
        clean[key]=metrics[key];
      }
      const useRow=await firstAdmitted('heartbeat-runtime-record-by-type-secondary-key-read', 'idea_use', cardId);
      if(!useRow) throw new Error('idea use not found');
      const use=parse(useRow);
      const existing=await get('idea_performance',postId);
      if(existing) {
        if(existing.cardId!==cardId) throw new Error('public post ID already recorded');
        if(Date.parse(observedAt)<Date.parse(existing.observedAt)) throw new Error('stale idea performance update');
        const merged={...existing.metrics,...clean};
        const updated={...use,observedAt,performance:{outcome:'published_and_verified',metrics:merged}};
        await replace('idea_use',use.id,updated,{secondaryKey:cardId,tertiaryKey:use.postSlotKey,createdAt:use.selectedAt});
        await replace('idea_performance',postId,{cardId,postId,observedAt,outcome:'published_and_verified',metrics:merged},{secondaryKey:cardId,createdAt:existing.observedAt});
        return clone(updated);
      }
      if(use.postId && use.postId!==postId) throw new Error('idea card already linked to a different public post');
      const updated={...use,postId,observedAt,performance:{outcome:'published_and_verified',metrics:clean}};
      await replace('idea_use',use.id,updated,{secondaryKey:cardId,tertiaryKey:use.postSlotKey,createdAt:use.selectedAt});
      await insert('idea_performance',postId,{cardId,postId,observedAt,outcome:'published_and_verified',metrics:clean},{secondaryKey:cardId,createdAt:observedAt});
      return clone(updated);
    },
    async savePostDraft(draft) {
      const id=text(draft?.draftId,'draft.draftId'), cardId=text(draft?.cardId,'draft.cardId');
      const slot=text(draft?.postSlotKey,'draft.postSlotKey'), createdAt=iso(draft?.createdAt,'draft.createdAt');
      const body=text(draft?.text,'draft.text'), contentHash=text(draft?.contentHash,'draft.contentHash');
      const { createHash } = await import('node:crypto');
      if(contentHash!==createHash('sha256').update(body).digest('hex')) throw new Error('draft content hash does not match saved text');
      for(const field of ['openingKey','structureKey','mechanismKey','premiseKey']) text(draft?.[field],`draft.${field}`);
      if(draft.status!=='ready') throw new TypeError('only a ready draft can be saved');
      if(draft.claimType!=='satire_or_opinion') throw new TypeError('draft claim type must be satire or opinion');
      const bySlot=await firstAdmitted('heartbeat-runtime-record-by-type-secondary-key-read', 'post_draft', slot);
      if(bySlot) {
        const existing=parse(bySlot);
        if(existing.cardId===cardId && existing.text===body) return clone(existing);
        throw new Error('post slot already has a different saved draft');
      }
      if(await get('post_draft',id)) throw new Error('post draft ID already exists');
      const value={...clone(draft),draftId:id,cardId,postSlotKey:slot,createdAt,text:body,contentHash,status:'ready'};
      await insert('post_draft',id,value,{secondaryKey:slot,createdAt});
      const saved=await get('post_draft',id);
      if(!saved) throw new Error('post-draft-save-not-confirmed');
      return clone(saved);
    },
    async getPostDraftBySlot(postSlotKey) {
      const slot=text(postSlotKey,'postSlotKey');
      const row=await firstAdmitted('heartbeat-runtime-record-by-type-secondary-key-read', 'post_draft', slot);
      return clone(parse(row));
    },
    async listPostDraftHistory(limit=100) { return rows('post_draft',positive(limit,'limit',5000)); },

    async acquireHeartbeatLease(runId,at,leaseMs) {
      const id=text(runId,'runId'), timestamp=iso(at,'now');
      if(!Number.isFinite(leaseMs)||leaseMs<=0) throw new TypeError('leaseMs must be positive');
      let state=await get('heartbeat_state','singleton');
      if(state?.activeRun) {
        const expires=iso(state.activeRun.leaseExpiresAt,'lease expiry');
        if(Date.parse(expires)>Date.parse(timestamp)) return {acquired:false,reason:'heartbeat-already-running',retryAt:expires};
        return {acquired:false,reason:'stale-run-requires-inspection',retryAt:timestamp};
      }
      state??={activeRun:null,recoveryAlarm:null,nextHeartbeatAt:null,lastRun:null};
      const expiry=new Date(Date.parse(timestamp)+leaseMs).toISOString();
      const updated={...state,activeRun:{runId:id,startedAt:timestamp,leaseExpiresAt:expiry},recoveryAlarm:expiry};
      if(await get('heartbeat_state','singleton')) {
        const result=await runAdmitted('heartbeat-lease-acquire-write', JSON.stringify(updated), timestamp);
        const changed=result.meta?.changes??result.changes??0;
        if(!changed) {
          const current=await get('heartbeat_state','singleton');
          if(current?.activeRun) return {acquired:false,reason:'heartbeat-already-running',retryAt:current.activeRun.leaseExpiresAt};
          return {acquired:false,reason:'heartbeat-state-changed-retry'};
        }
      } else {
        const inserted=await insert('heartbeat_state','singleton',updated,{createdAt:timestamp,updatedAt:timestamp});
        if(!inserted) return {acquired:false,reason:'heartbeat-state-changed-retry'};
      }
      return {acquired:true,runId:id,leaseExpiresAt:expiry};
    },
    async completeHeartbeat(runId,at,outcome,nextHeartbeatAt,statePatch = {}) {
      const id=text(runId,'runId'), timestamp=iso(at,'now');
      if(!outcome || !['completed','failed','partial'].includes(outcome.status)) throw new TypeError('invalid heartbeat outcome');
      const state=await get('heartbeat_state','singleton');
      if(!state?.activeRun || state.activeRun.runId!==id) throw new Error('Only the matching active run can release its lease');
      const next=nextHeartbeatAt ? iso(nextHeartbeatAt,'nextHeartbeatAt') : state.nextHeartbeatAt;
      const updated={...state,...clone(statePatch),
        lastRun:{runId:id,status:outcome.status,finishedAt:timestamp,reason:outcome.reason??null},
        activeRun:null,nextHeartbeatAt:next,recoveryAlarm:next??null};
      if (Object.prototype.hasOwnProperty.call(statePatch, 'notificationReplyDailyLimitHold') &&
          statePatch.notificationReplyDailyLimitHold === null) {
        delete updated.notificationReplyDailyLimitHold;
      }
      const result=await runAdmitted('heartbeat-lease-complete-write', JSON.stringify(updated), timestamp, id);
      if(!(result.meta?.changes??result.changes??0)) throw new Error('heartbeat-lease-owner-changed');
      return clone(updated.lastRun);
    },

    async reserveUsage(bucketName,estimate,jobId,at) {
      const bucket=text(bucketName,'bucket');
      if(!Object.hasOwn(limits,bucket)) throw new TypeError(`unknown resource bucket: ${bucket}`);
      if(!Number.isFinite(estimate)||estimate<=0) throw new TypeError('estimate must be positive');
      const owner=text(jobId,'jobId'), timestamp=iso(at??now(),'now'), day=timestamp.slice(0,10);
      const chain=[]; for(let current=bucket;current!==null;current=limits[current].parent) chain.push(current);
      // All daily JSON-ledger aggregates expand at most three chain entries
      // per reservation. Refuse a deeper future hierarchy rather than silently
      // multiplying the bounded daily candidate set.
      if (chain.length > maxUsageReservationChainDepth) throw new Error('usage-reservation-chain-depth-exceeded');
      const aiBucket = bucket.startsWith('ai');
      const chainJson = JSON.stringify(chain);
      const id = aiBucket ? await stableAiUsageReservationId(owner) : `usage-${crypto.randomUUID()}`;
      if (aiBucket) {
        const existing = await firstAdmitted('heartbeat-usage-reservation-by-id-read', id);
        if (existing) return usageReservationReplayResult(existing, {
          bucket, chainJson, estimate, jobId: owner
        });
      }
      const reservationSlots = await reserveDailyUsageReservationSlot(day,timestamp,aiBucket);
      if (!reservationSlots.aiAllowed) return {ok:false,reason:'daily-ai-invocation-limit'};
      if (!reservationSlots.usageAllowed) return {ok:false,reason:'daily-usage-reservation-attempt-limit'};
      // Validate legacy chains after the monotonic counter has seeded/refused
      // over-cap history, but before the reservation INSERT expands JSON.
      await assertDailyUsageReservationWindow(day);
      const caps=chain.map((name)=>({name,limit:limits[name].workingLimit}));
      const capArgs=caps.flatMap((item)=>[item.name,item.limit]);
      const usesCommentReplyBudget = chain.includes('commentReplyAttempts');
      const includeLegacyCommunity = Boolean(limits.aiCommunityWriting);
      const queryId = 'heartbeat-usage-reservation-insert-' + chain.length + '-' +
        Number(includeLegacyCommunity) + '-' + Number(usesCommentReplyBudget);
      const legacyCommunityArgs = includeLegacyCommunity ? [day] : [];
      const sharedCommentArgs = usesCommentReplyBudget
        ? [day, day, day, day, estimate, limits.commentReplyAttempts.workingLimit]
        : [];
      const result=await runAdmitted(queryId,id,bucket,chainJson,estimate,owner,day,
        timestamp,timestamp,...capArgs,day,...legacyCommunityArgs,estimate,...sharedCommentArgs);
      if(!(result.meta?.changes??result.changes??0)) {
        if (aiBucket) {
          const existing = await firstAdmitted('heartbeat-usage-reservation-by-id-read', id);
          if (existing) return usageReservationReplayResult(existing, {
            bucket, chainJson, estimate, jobId: owner
          });
        }
        return {ok:false,reason:'exhausted'};
      }
      return {ok:true,reservation:{id,bucket,chain,estimate,jobId:owner,dayUtc:day,status:'pending'}};
    },
    async settleUsage(reservationId,actual,{usageSource=null}={}) {
      const id=text(reservationId,'reservationId');
      if(!Number.isFinite(actual)||actual<0) throw new TypeError('actual usage must be non-negative');
      if(usageSource!==null&&!['measured','estimated'].includes(usageSource)) throw new TypeError('usageSource must be measured or estimated');
      const row=await firstAdmitted('heartbeat-usage-reservation-by-id-read',id);
      if(!row) throw new Error('reservation not open');
      if(row.status==='settled') {
        if(Number(row.actual)!==actual) throw new Error('reservation already settled with different actual');
        return {id:row.id,bucket:row.bucket,chain:JSON.parse(row.chain_json),estimate:row.estimate,
          actual,jobId:row.job_id,dayUtc:row.day_utc,status:'settled',usageSource:row.usage_source??null};
      }
      if(!['pending','unknown'].includes(row.status)) throw new Error('reservation not open');
      const timestamp=now();
      const result=await runAdmitted('heartbeat-usage-reservation-settle-write',actual,usageSource,timestamp,id);
      if(!(result.meta?.changes??result.changes??0)) throw new Error('reservation state changed');
      return {id:row.id,bucket:row.bucket,chain:JSON.parse(row.chain_json),estimate:row.estimate,
        actual,jobId:row.job_id,dayUtc:row.day_utc,status:'settled',usageSource};
    },
    async getPendingUsageReservationForJob(jobId, bucketName) {
      const owner = text(jobId, 'jobId');
      const bucket = text(bucketName, 'bucket');
      // A public action can outlive its UTC day. Search all days and fail closed
      // if more than one outstanding reservation could belong to this intent.
      const matches = await allAdmitted(
        'heartbeat-pending-usage-reservation-for-job-read', owner, bucket
      );
      if (matches.length > 1) return { status: 'ambiguous', reservation: null };
      if (!matches.length) return { status: 'not-found', reservation: null };
      const row = matches[0];
      return { status: 'found', reservation: {
        id: row.id, bucket: row.bucket, estimate: Number(row.estimate),
        actual: row.actual === null ? null : Number(row.actual),
        jobId: row.job_id, dayUtc: row.day_utc, status: row.status,
        createdAt: row.created_at, updatedAt: row.updated_at
      } };
    },
    async markUsageUncertain(reservationId) {
      const id=text(reservationId,'reservationId');
      const row=await firstAdmitted('heartbeat-usage-reservation-by-id-read',id);
      if(!row) throw new Error('reservation not found');
      // Settled usage is terminal. A later unavailable public readback must
      // not downgrade an earlier measured charge or fail the recovery Workflow.
      if(row.status==='settled') return {id:row.id,bucket:row.bucket,chain:JSON.parse(row.chain_json),
        estimate:row.estimate,actual:row.actual,jobId:row.job_id,dayUtc:row.day_utc,
        status:'settled',usageSource:row.usage_source??null};
      if(row.status==='unknown') return {id:row.id,bucket:row.bucket,chain:JSON.parse(row.chain_json),
        estimate:row.estimate,actual:row.actual,jobId:row.job_id,dayUtc:row.day_utc,status:'unknown'};
      if(row.status!=='pending') throw new Error('reservation is not pending');
      const timestamp=now();
      const result=await runAdmitted('heartbeat-usage-reservation-mark-unknown-write',timestamp,id);
      if(!(result.meta?.changes??result.changes??0)) throw new Error('reservation state changed');
      return {id:row.id,bucket:row.bucket,chain:JSON.parse(row.chain_json),estimate:row.estimate,
        actual:row.actual,jobId:row.job_id,dayUtc:row.day_utc,status:'unknown'};
    },
    async getBudgetSnapshots(at) {
      const timestamp = iso(at ?? now(), 'now');
      const day = timestamp.slice(0, 10);
      await assertDailyUsageReservationWindow(day);
      const rowsForDay = limits.aiCommunityWriting
        ? await allAdmitted('heartbeat-budget-snapshots-read', day, day)
        : await allAdmitted('heartbeat-budget-snapshots-no-legacy-read', day);
      // Aggregate the grouped D1 rows once. The previous bucket-by-row nested
      // loop repeated the same scan for every budget bucket on each heartbeat.
      const totalsByBucket = new Map();
      for (const row of rowsForDay) {
        const totals = totalsByBucket.get(row.bucket) ??
          { used: 0, pending: 0, uncertain: 0, publiclyVisible: 0, unverified: 0 };
        if (row.status === 'settled') {
          totals.used += Number(row.amount ?? 0);
          totals.publiclyVisible += Number(row.publiclyVisible ?? 0);
          totals.unverified += Number(row.unverified ?? 0);
        }
        if (row.status === 'pending') totals.pending += Number(row.amount ?? 0);
        if (row.status === 'unknown') totals.uncertain += Number(row.amount ?? 0);
        totalsByBucket.set(row.bucket, totals);
      }
      const snapshots = {};
      for (const [bucket, limit] of Object.entries(limits)) {
        const totals = totalsByBucket.get(bucket) ??
          { used: 0, pending: 0, uncertain: 0, publiclyVisible: 0, unverified: 0 };
        const committed = totals.used + totals.pending + totals.uncertain;
        const remaining = limit.workingLimit === null ? null : Math.max(0, limit.workingLimit - committed);
        const base = { bucket, dayUtc: day, ...totals, committed, dailyLimit: limit.dailyLimit,
          workingLimit: limit.workingLimit, remaining };
        if (limit.workingLimit !== null && committed >= limit.workingLimit) {
          snapshots[bucket] = { ...base, status: 'exhausted', reason: 'working-limit-reached' };
        } else if (limit.workingLimit !== null && committed > 0 && remaining <= limit.warningThreshold) {
          snapshots[bucket] = { ...base, status: 'warning', reason: 'low-remaining-balance' };
        } else {
          snapshots[bucket] = { ...base, status: 'available', reason: null };
        }
      }
      return snapshots;
    },

    async getBudgetSnapshot(bucketName,at) {
      const bucket=text(bucketName,'bucket');
      if(!Object.hasOwn(limits,bucket)) throw new TypeError(`unknown resource bucket: ${bucket}`);
      const timestamp=iso(at??now(),'now'),day=timestamp.slice(0,10),limit=limits[bucket];
      await assertDailyUsageReservationWindow(day);
      const rowsForDay = bucket === 'aiCommunityWriting'
        ? await allAdmitted('heartbeat-budget-snapshot-read', day, bucket, day)
        : await allAdmitted('heartbeat-budget-snapshot-no-legacy-read', day, bucket);
      const totals={used:0,pending:0,uncertain:0};
      for(const row of rowsForDay) {
        if(row.status==='settled') totals.used+=row.amount??0;
        if(row.status==='pending') totals.pending+=row.amount??0;
        if(row.status==='unknown') totals.uncertain+=row.amount??0;
      }
      const committed=totals.used+totals.pending+totals.uncertain;
      const remaining=limit.workingLimit===null?null:Math.max(0,limit.workingLimit-committed);
      const base={bucket,dayUtc:day,...totals,committed,dailyLimit:limit.dailyLimit,workingLimit:limit.workingLimit,remaining};
      if(limit.workingLimit!==null && committed>=limit.workingLimit) return {...base,status:'exhausted',reason:'working-limit-reached'};
      if(limit.workingLimit!==null && committed>0 && remaining<=limit.warningThreshold) return {...base,status:'warning',reason:'low-remaining-balance'};
      return {...base,status:'available',reason:null};
    },

    async getAiUsageReport(at) {
      const timestamp=iso(at??now(),'now'), day=timestamp.slice(0,10);
      await assertDailyUsageReservationWindow(day);
      // Aggregate reservations in D1 before returning them to the Worker. The
      // previous implementation materialised every reservation and performed
      // all per-row accounting in JavaScript on each heartbeat.
      const rows=await allAdmitted('heartbeat-ai-usage-report-read',day);
      const totals={calls:0,used:0,measured:0,estimated:0,unverified:0,pending:0,uncertain:0};
      const purposes={};
      for(const row of rows) {
        const purpose=row.purpose;
        const group=purposes[purpose]??(purposes[purpose]={calls:0,used:0,measured:0,estimated:0,unverified:0,pending:0,uncertain:0});
        for(const key of ['calls','used','measured','estimated','unverified','pending','uncertain']) {
          const amount=Number(row[key]??0);
          totals[key]+=amount;
          group[key]+=amount;
        }
      }
      totals.committed=totals.used+totals.pending+totals.uncertain;
      const limit=limits.aiNeurons;
      const workingLimit=limit.workingLimit,dailyLimit=limit.dailyLimit;
      const elapsedMinutes=Math.max(0,Math.min(1440,(Date.parse(timestamp)-Date.parse(day+'T00:00:00.000Z'))/60000));
      const projectedDailyUsage=elapsedMinutes>0?totals.committed/(elapsedMinutes/1440):totals.committed;
      return {dayUtc:day,...totals,workingLimit,dailyLimit,
        protectedReserve:dailyLimit!==null&&workingLimit!==null?dailyLimit-workingLimit:null,
        remaining:workingLimit===null?null:Math.max(0,workingLimit-totals.committed),
        elapsedMinutes,projectedDailyUsage,
        paceStatus:workingLimit===null?'unknown':projectedDailyUsage>workingLimit?'at-risk':'on-track',purposes};
    },

    async recordHeartbeatEvents(events) {
      if (!Array.isArray(events) || events.length > 100) throw new TypeError('heartbeat events must be an array of at most 100 items');
      const values = events.map((event) => {
        if (!event || typeof event !== 'object') throw new TypeError('heartbeat event is required');
        const id = text(event.id, 'event.id');
        const heartbeatId = text(event.heartbeatId, 'event.heartbeatId');
        const at = iso(event.at, 'event.at');
        if (typeof event.type !== 'string' || !event.type.trim()) throw new TypeError('event.type is required');
        return { ...clone(event), id, heartbeatId, at };
      });
      if (!values.length) return [];
      const uniqueIds = new Set(values.map((event) => event.id));
      if (uniqueIds.size !== values.length) throw new Error('duplicate heartbeat event IDs in batch');
      // Keep insert chunks at 18 events to bound the JSON payload and
      // preserve the existing readback chunk size. ON CONFLICT makes a
      // partially completed multi-statement retry idempotent.
      for (let offset = 0; offset < values.length; offset += 18) {
        const chunk = values.slice(offset, offset + 18);
        const payload = JSON.stringify(chunk.map(event => ({
          id: event.id,
          heartbeatId: event.heartbeatId,
          at: event.at,
          payloadJson: JSON.stringify(event)
        })));
        await runAdmitted('heartbeat-events-bulk-insert', payload);
      }
      const savedRows = [];
      for (let offset = 0; offset < values.length; offset += 90) {
        const chunk = values.slice(offset, offset + 90);
        savedRows.push(...await allAdmitted(
          'heartbeat-events-by-ids-read', JSON.stringify(chunk.map(event => event.id))
        ));
      }
      const savedById = new Map(savedRows.map((row) => [row.record_id, parse(row)]));
      const confirmed = values.map((event) => {
        const saved = savedById.get(event.id);
        if (!saved || !same(saved, event)) throw new Error('heartbeat event batch save not confirmed');
        return { saved: true, event: clone(saved) };
      });
      cacheHeartbeatEvents(confirmed.map(item => item.event));
      return confirmed;
    },
    async recordHeartbeatEvent(event) {
      if (!event || typeof event !== 'object') throw new TypeError('heartbeat event is required');
      const id = text(event.id, 'event.id');
      const heartbeatId = text(event.heartbeatId, 'event.heartbeatId');
      const at = iso(event.at, 'event.at');
      if (typeof event.type !== 'string' || !event.type.trim()) throw new TypeError('event.type is required');
      const value = { ...clone(event), id, heartbeatId, at };
      const inserted = parse(await firstAdmitted(
        'heartbeat-event-insert-returning', id, heartbeatId, at, at, JSON.stringify(value)
      ));
      if (inserted) {
        if (!same(inserted, value)) throw new Error('heartbeat event save not confirmed');
        rememberHeartbeatEvent(inserted);
        return { saved: true, duplicate: false, event: clone(inserted) };
      }
      const cached = heartbeatEventCache.get(heartbeatId)?.events.find(item => item.id === id);
      if (cached && same(cached, value)) {
        return { saved: true, duplicate: true, event: clone(cached) };
      }
      const existing = await get('heartbeat_event', id);
      if (!existing || !same(existing, value)) throw new Error('heartbeat event ID conflict');
      rememberHeartbeatEvent(existing);
      return { saved: true, duplicate: true, event: clone(existing) };
    },
    async listHeartbeatEvents(heartbeatId, limit = 500) {
      const parent = text(heartbeatId, 'heartbeatId');
      const bounded = positive(limit, 'limit', 2000);
      const cached = heartbeatEventCache.get(parent);
      if (cached && cached.limit >= bounded) {
        touchHeartbeatEventCache(parent, cached);
        return cached.events.slice(0, bounded).map(clone);
      }
      const result = await allAdmitted(
        'heartbeat-events-by-parent-read', parent, bounded
      );
      const events = result.map(parse).map(clone);
      heartbeatEventCache.set(parent, {
        limit: bounded,
        events,
        ids: new Set(events.map(event => event.id))
      });
      trimHeartbeatEventCache();
      return events.map(clone);
    },
    async getHeartbeatReport(heartbeatId) {
      return clone(await get('heartbeat_report', text(heartbeatId, 'heartbeatId')));
    },
    async saveHeartbeatReport(report) {
      if (!report || typeof report !== 'object') throw new TypeError('heartbeat report is required');
      const id = text(report.heartbeatId, 'report.heartbeatId');
      const updatedAt = iso(report.updatedAt, 'report.updatedAt');
      const startedAt = iso(report.startedAt, 'report.startedAt');
      const value = clone(report);
      const saved = parse(await firstAdmitted(
        'heartbeat-report-upsert-returning', id, id, startedAt, updatedAt, JSON.stringify(value)
      ));
      if (!saved || !same(saved, value)) throw new Error('heartbeat report save not confirmed');
      return { saved: true, report: clone(saved) };
    },
    async listHeartbeatReports(limit = 100) {
      return (await rows('heartbeat_report', positive(limit, 'limit', 2000))).map(clone);
    },
    async getAiQuotaLock(dayUtc) {
      const day = text(dayUtc, 'dayUtc');
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(day)) throw new TypeError('dayUtc must be a UTC calendar date');
      return clone(await get('ai_quota_lock', day));
    },
    async saveAiQuotaLock(lock) {
      if (!lock || typeof lock !== 'object') throw new TypeError('AI quota lock is required');
      const dayUtc = text(lock.dayUtc, 'lock.dayUtc');
      if (!/^\d{4}-\d{2}-\d{2}$/u.test(dayUtc)) throw new TypeError('lock.dayUtc must be a UTC calendar date');
      const lockedAt = iso(lock.lockedAt, 'lock.lockedAt');
      const resetAt = iso(lock.resetAt, 'lock.resetAt');
      const dayStart = new Date(dayUtc + 'T00:00:00.000Z');
      if (!Number.isFinite(dayStart.getTime()) || dayStart.toISOString().slice(0, 10) !== dayUtc ||
          lockedAt.slice(0, 10) !== dayUtc ||
          new Date(Date.UTC(dayStart.getUTCFullYear(), dayStart.getUTCMonth(), dayStart.getUTCDate() + 1)).toISOString() !== resetAt) {
        throw new TypeError('AI quota lock must reset at the next UTC midnight');
      }
      if (lock.reason !== 'cloudflare-daily-neuron-quota-exhausted') {
        throw new TypeError('AI quota lock reason is not recognised');
      }
      const value = {
        dayUtc, lockedAt, resetAt, reason: lock.reason,
        model: typeof lock.model === 'string' ? lock.model.slice(0, 120) : null
      };
      const inserted = await insert('ai_quota_lock', dayUtc, value, {
        dayUtc, createdAt: lockedAt, updatedAt: lockedAt
      });
      const saved = await get('ai_quota_lock', dayUtc);
      if (!saved || saved.dayUtc !== dayUtc || saved.reason !== value.reason) {
        throw new Error('AI quota lock save not confirmed');
      }
      return { saved: true, duplicate: inserted !== 1, lock: clone(saved) };
    },
    async getOperationModeState() {
      return clone(await get('operation_mode', 'singleton')) ?? {
        mode: 'online',
        version: 0,
        pendingNormalSlots: [],
        activeLogicalHeartbeat: null,
        lastLogicalHeartbeat: null
      };
    },
    async saveOperationModeStateAfterReadLimit(state, expectedVersion = 0) {
      if (!state || typeof state !== 'object' || state.mode !== 'offline' ||
          state.stopReason !== 'allowance-exhausted' ||
          state.resource !== 'Cloudflare D1 daily row-read allowance') {
        throw new TypeError('a confirmed D1 OFFLINE state is required');
      }
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0 ||
          expectedVersion >= Number.MAX_SAFE_INTEGER) {
        throw new TypeError('expectedVersion must be a non-negative safe integer below MAX_SAFE_INTEGER');
      }
      // The normal saver reads before and after its CAS update. That is unsafe
      // after D1 has confirmed its daily row-read limit. Use one indexed,
      // version-checked UPDATE and trust only its affected-row count.
      const updated = { ...clone(state), version: expectedVersion + 1 };
      const at = now();
      const result = await runAdmitted(
        'heartbeat-operation-mode-versioned-update-write',
        JSON.stringify(updated), at, expectedVersion
      );
      const changes = result.meta?.changes ?? result.changes ?? 0;
      if (changes === 1) return { saved: true, state: clone(updated), readbackPerformed: false };
      // The row may not exist yet when version zero is the default state. An
      // idempotent INSERT handles that case without a SELECT; conflicts remain
      // a safe no-save result rather than overwriting a newer version.
      if (expectedVersion === 0) {
        const inserted = await insert('operation_mode', 'singleton', updated, {
          createdAt: at, updatedAt: at
        });
        if (inserted === 1) return { saved: true, state: clone(updated), readbackPerformed: false };
      }
      return { saved: false, reason: 'operation-mode-version-conflict', readbackPerformed: false };
    },
    async saveOperationModeState(state, expectedVersion = 0) {
      if (!state || typeof state !== 'object' || typeof state.mode !== 'string') {
        throw new TypeError('valid operation mode state is required');
      }
      if (!Number.isSafeInteger(expectedVersion) || expectedVersion < 0 ||
          expectedVersion >= Number.MAX_SAFE_INTEGER) {
        throw new TypeError('expectedVersion must be a non-negative safe integer below MAX_SAFE_INTEGER');
      }
      const current = await get('operation_mode', 'singleton');
      const currentVersion = current?.version ?? 0;
      if (currentVersion !== expectedVersion) throw new Error('operation mode version conflict');
      const updated = { ...clone(state), version: expectedVersion + 1 };
      const at = now();
      if (!current) {
        const changes = await insert('operation_mode', 'singleton', updated, {
          createdAt: at, updatedAt: at
        });
        if (changes !== 1) throw new Error('operation mode create not confirmed');
      } else {
        const result = await runAdmitted(
          'heartbeat-operation-mode-versioned-update-write',
          JSON.stringify(updated), at, expectedVersion
        );
        const changes = result.meta?.changes ?? result.changes ?? 0;
        if (changes !== 1) throw new Error('operation mode update not confirmed');
      }
      const saved = await get('operation_mode', 'singleton');
      if (!saved || !same(saved, updated)) throw new Error('operation mode save not confirmed');
      return { saved: true, state: clone(saved) };
    },

    listCommunityActionReservations: community.listCommunityActionReservations,
    async listUnresolvedCommunityActionReservationOwnerCandidates() {
      // Reuse the existing bounded, indexed owner-join query. It returns a
      // 2001-row sentinel so callers can fail closed on overflow.
      return allAdmitted('heartbeat-stale-community-reservation-candidates-read');
    },
    async listUnresolvedPublicActionUsageReservationOwnerCandidates() {
      // Reuse the bounded stale-usage owner join. It covers pending/unknown
      // reservations across UTC days and returns a 2001-row overflow sentinel.
      return allAdmitted('heartbeat-stale-usage-reservation-candidates-read');
    },
    getCommunityActionReservation: community.getCommunityActionReservation,
    reserveCommunityAction: community.reserveCommunityAction,
    markCommunityActionUncertain: community.markCommunityActionUncertain,
    reconcileCommunityActionReservations: community.reconcileCommunityActionReservations,
    settleCommunityAction: community.settleCommunityAction,
    releaseCommunityAction: community.releaseCommunityAction,
    getCommunityActionBudgetSnapshot: community.getCommunityActionBudgetSnapshot,
    async getSharedCommentReplyBudgetSnapshot(at) {
      const timestamp = iso(at ?? now(), 'now');
      const day = timestamp.slice(0, 10);
      await assertDailyUsageReservationWindow(day);
      // Read both durable ledgers in one D1 statement. Separate snapshots can
      // straddle a reservation settlement and produce contradictory 35/55
      // versus 50/50 reports for the same heartbeat.
      const row = await firstAdmitted(
        'heartbeat-shared-comment-reply-budget-snapshot-read', day, day, day, day
      );
      const sharedCommitted = Number(row?.shared_committed ?? 0);
      const joinedCommitted = Number(row?.joined_committed ?? 0);
      const limit = Number(limits.commentReplyAttempts?.workingLimit ?? 50);
      const committed = sharedCommitted + joinedCommitted;
      return {
        dayUtc: day,
        snapshotAt: timestamp,
        sharedCommitted,
        joinedCommitted,
        committed,
        sharedUsed: Number(row?.shared_used ?? 0),
        sharedPending: Number(row?.shared_pending ?? 0),
        sharedUncertain: Number(row?.shared_uncertain ?? 0),
        joinedUsed: Number(row?.joined_used ?? 0),
        joinedPending: Number(row?.joined_pending ?? 0),
        joinedUncertain: Number(row?.joined_uncertain ?? 0),
        profileACommitted: Number(row?.profile_a_committed ?? 0),
        profileBCommitted: Number(row?.profile_b_committed ?? 0),
        profileUnknownCommitted: Number(row?.profile_unknown_committed ?? 0),
        limit,
        remaining: Math.max(0, limit - committed)
      };
    }
  });
}

export function assertD1HeartbeatRepository(repository) {
  assertRepositoryContract(repository);
  const missing=REPOSITORY_METHODS.filter((method)=>typeof repository[method]!=='function');
  if(missing.length) throw new TypeError(`incomplete persistent repository: ${missing.join(', ')}`);
  return repository;
}
