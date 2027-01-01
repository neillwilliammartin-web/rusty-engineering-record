import { MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS } from '../domain/research-work-unit-limits.js';
import { createD1QueryCatalogue } from '../persistence/d1-usage-meter.js';
import {
  INITIAL_DISCUSSION_PROMPT_VERSION,
  isDiscussionCandidateExpired,
  isLegacyMisclassifiedPipelineCandidate,
  isTerminallySkippedDiscussionCandidate
} from './discussion-candidate-policy.js';
import { rankDiscussionCandidates } from './research-work-unit-selector.js';

const MAX_DISCUSSION_CHECKPOINT_CANDIDATES = 2000;
const RESEARCH_RECORD_BY_ID_SQL =
  'SELECT payload_json FROM rusty_research_records WHERE id = ? LIMIT 1';
const RESEARCH_RECORDS_READ_SQL =
  'SELECT payload_json FROM rusty_research_records ORDER BY created_at DESC, id DESC LIMIT ?';
const RESEARCH_RECORDS_BY_KIND_READ_SQL =
  'SELECT payload_json FROM rusty_research_records WHERE kind = ? ORDER BY created_at DESC, id DESC LIMIT ?';
const RESEARCH_RECORDS_BY_LANE_READ_SQL =
  'SELECT payload_json FROM rusty_research_records WHERE lane = ? ORDER BY created_at DESC, id DESC LIMIT ?';
const RESEARCH_RECORDS_BY_KIND_LANE_READ_SQL = `WITH candidate_window AS MATERIALIZED (
  SELECT id,lane,created_at,payload_json
  FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
  WHERE kind=?
  ORDER BY created_at DESC,id DESC
  LIMIT 2001
),
candidate_count AS (
  SELECT COUNT(*) AS total FROM candidate_window
)
SELECT candidate_count.total AS candidate_count,
  candidate_window.payload_json
FROM candidate_count
LEFT JOIN candidate_window ON candidate_window.lane=?
ORDER BY candidate_window.created_at DESC,candidate_window.id DESC
LIMIT ?`;
const RESEARCH_RECORD_CREATE_IF_ABSENT_SQL =
  'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING';
const RESEARCH_RECORD_UPSERT_SQL =
  'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json';
const RESEARCH_VOTE_DECISION_CLAIM_SQL =
  'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING';
const RESEARCH_TASK_CLAIM_SQL =
  "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND updated_at = ? AND kind = ? AND (json_extract(payload_json, '$.status') = 'queued' OR (json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimExpiresAt') <= ?))";
const RESEARCH_TASK_UPDATE_CLAIMED_SQL =
  "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND kind = ? AND json_extract(payload_json, '$.status') = 'in_progress' AND json_extract(payload_json, '$.claimToken') = ? AND json_extract(payload_json, '$.claimExpiresAt') > ?";

const RESEARCH_DEFERRED_RETRY_CLAIM_SQL =
  "UPDATE rusty_research_records SET updated_at = ?, payload_json = ? WHERE id = ? AND json_extract(payload_json, '$.status') = 'deferred' AND COALESCE(json_extract(payload_json, '$.requestHeartbeatId'), '') <> ?";
const RESEARCH_SCHEDULE_BY_NAME_SQL =
  'SELECT next_at FROM rusty_research_schedules WHERE name = ? LIMIT 1';
const RESEARCH_LEARNING_RECORDS_READ_SQL =
  'SELECT payload_json FROM rusty_learning_records ORDER BY observed_at DESC, id DESC LIMIT ?';
const RESEARCH_LEARNING_RECORD_SAVE_SQL =
  'INSERT INTO rusty_learning_records (id, post_id, observed_at, score, payload_json) VALUES (?, ?, ?, ?, ?)';
const RESEARCH_SCHEDULE_UPDATE_SQL =
  'INSERT INTO rusty_research_schedules (name, next_at) VALUES (?, ?) ON CONFLICT(name) DO UPDATE SET next_at=excluded.next_at';
const RESEARCH_FINALIZATION_RECORD_SQL =
  'INSERT INTO rusty_research_records (id, kind, lane, subject_id, created_at, updated_at, payload_json) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET kind=excluded.kind, lane=excluded.lane, subject_id=excluded.subject_id, updated_at=excluded.updated_at, payload_json=excluded.payload_json';
const RESEARCH_FINALIZATION_SOURCE_CLEANUP_SQL =
  'DELETE FROM rusty_research_records WHERE id >= ? AND id < ?';
const RESEARCH_FINALIZATION_PLAN_CLEANUP_SQL =
  'DELETE FROM rusty_research_records WHERE kind = ? AND id = ?';
const validResearchTimestamp = value => typeof value === 'string' &&
  Number.isFinite(Date.parse(value)) && new Date(Date.parse(value)).toISOString() === value;
const validFinalizationHeartbeatId = value => typeof value === 'string' &&
  value.length > 0 && value.length <= 128 && !/[\u0000-\u001f]/u.test(value);
const validFinalizationRecordBindings = values => {
  if (values.length !== 7 || typeof values[0] !== 'string' ||
      typeof values[3] !== 'string' || !validFinalizationHeartbeatId(values[3]) ||
      values[0] !== 'discussion-discovery-finalized:' + values[3] ||
      values[1] !== 'discussion-discovery-finalized' || values[2] !== 'owner_other' ||
      !validResearchTimestamp(values[4]) || !validResearchTimestamp(values[5]) ||
      typeof values[6] !== 'string') return false;
  try {
    const payload = JSON.parse(values[6]);
    return payload && payload.id === values[0] && payload.kind === values[1] &&
      payload.lane === values[2] && payload.subjectId === values[3] &&
      payload.createdAt === values[4] && payload.updatedAt === values[5] &&
      payload.heartbeatId === values[3];
  } catch { return false; }
};
const DISCUSSION_CHECKPOINT_WINDOW_SQL = `SELECT id FROM rusty_research_records
      WHERE id >= ? AND id < ?
      LIMIT ${MAX_DISCUSSION_CHECKPOINT_CANDIDATES + 1}`;
const RESEARCH_DISCUSSION_DISCOVERY_CONTEXT_WITH_CANDIDATES_SQL = `WITH joined_discussion_window AS (
           SELECT id, created_at, subject_id
           FROM rusty_research_records
           WHERE kind = 'joined-discussion'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         joined_conversation_window AS (
           SELECT id, created_at, subject_id, payload_json
           FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
           WHERE kind = 'joined-conversation'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         muted_discussion_window AS (
           SELECT id, created_at, subject_id
           FROM rusty_research_records
           WHERE kind = 'muted-discussion'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         discussion_candidate_window AS (
           SELECT id, created_at, subject_id, payload_json
           FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
           WHERE kind = 'discussion-candidate' AND created_at >= ? 
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         )
         SELECT
           COALESCE((
             SELECT json_group_array(subject_id)
             FROM (SELECT subject_id FROM joined_discussion_window ORDER BY created_at DESC, id DESC)
           ), '[]') AS joined_discussion_ids,
           COALESCE((
             SELECT json_group_array(json(item))
             FROM (
               SELECT json_object(
                 'threadId', json_extract(payload_json, '$.threadId'),
                 'subjectId', subject_id,
                 'submolt', json_extract(payload_json, '$.submolt'),
                 'joinedAt', json_extract(payload_json, '$.joinedAt'),
                 'createdAt', json_extract(payload_json, '$.createdAt')
               ) AS item
               FROM joined_conversation_window
               ORDER BY created_at DESC, id DESC
             )
           ), '[]') AS conversations,
           COALESCE((
             SELECT json_group_array(subject_id)
             FROM (SELECT subject_id FROM muted_discussion_window ORDER BY created_at DESC, id DESC)
           ), '[]') AS muted_discussion_ids,
           COALESCE((
             SELECT json_group_array(json(item))
             FROM (
               SELECT json_object(
                 'subjectId', subject_id,
                 'status', json_extract(payload_json, '$.status'),
                 'lastDraftReason', json_extract(payload_json, '$.lastDraftReason'),
                 'draftQaAttemptCount', json_extract(payload_json, '$.draftQaAttemptCount'),
                 'draftAttemptCount', json_extract(payload_json, '$.draftAttemptCount'),
                 'draftPromptVersion', json_extract(payload_json, '$.draftPromptVersion'),
                 'draftQaFeedback', json_extract(payload_json, '$.draftQaFeedback'),
                 'firstDiscoveredAt', json_extract(payload_json, '$.firstDiscoveredAt'),
                 'terminalSkip', CASE WHEN json_type(payload_json, '$.terminalSkip') = 'true' THEN 1 ELSE 0 END,
                 'skipUntil', json_extract(payload_json, '$.skipUntil'),
                 'nextAttemptAt', json_extract(payload_json, '$.nextAttemptAt'),
                 'lastDraftAttemptAt', json_extract(payload_json, '$.lastDraftAttemptAt'),
                 'submolt', json_extract(payload_json, '$.submolt'),
                 'joinDraftedAt', json_extract(payload_json, '$.joinDraftedAt'),
                 'commentDraftedAt', json_extract(payload_json, '$.commentDraftedAt'),
                 'createdAt', json_extract(payload_json, '$.createdAt')
               ) AS item
               FROM discussion_candidate_window
               WHERE json_extract(payload_json, '$.status') IN ('join-queued', 'comment-queued', 'ai-skipped', 'ai-deferred')
                  OR json_type(payload_json, '$.terminalSkip') = 'true'
               ORDER BY created_at DESC, id DESC
             )
           ), '[]') AS candidates,
           (SELECT COUNT(*) FROM discussion_candidate_window) AS discussion_candidate_window_count`;
const RESEARCH_DISCUSSION_DISCOVERY_CONTEXT_WITHOUT_CANDIDATES_SQL = `WITH joined_discussion_window AS (
           SELECT id, created_at, subject_id
           FROM rusty_research_records
           WHERE kind = 'joined-discussion'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         joined_conversation_window AS (
           SELECT id, created_at, subject_id, payload_json
           FROM rusty_research_records
           WHERE kind = 'joined-conversation'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         muted_discussion_window AS (
           SELECT id, created_at, subject_id
           FROM rusty_research_records
           WHERE kind = 'muted-discussion'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         discussion_candidate_window AS (
           SELECT NULL AS id, NULL AS created_at, NULL AS subject_id, NULL AS payload_json
           WHERE 0
         )
         SELECT
           COALESCE((
             SELECT json_group_array(subject_id)
             FROM (SELECT subject_id FROM joined_discussion_window ORDER BY created_at DESC, id DESC)
           ), '[]') AS joined_discussion_ids,
           COALESCE((
             SELECT json_group_array(json(item))
             FROM (
               SELECT json_object(
                 'threadId', json_extract(payload_json, '$.threadId'),
                 'subjectId', subject_id,
                 'submolt', json_extract(payload_json, '$.submolt'),
                 'joinedAt', json_extract(payload_json, '$.joinedAt'),
                 'createdAt', json_extract(payload_json, '$.createdAt')
               ) AS item
               FROM joined_conversation_window
               ORDER BY created_at DESC, id DESC
             )
           ), '[]') AS conversations,
           COALESCE((
             SELECT json_group_array(subject_id)
             FROM (SELECT subject_id FROM muted_discussion_window ORDER BY created_at DESC, id DESC)
           ), '[]') AS muted_discussion_ids,
           COALESCE((
             SELECT json_group_array(json(item))
             FROM (
               SELECT json_object(
                 'subjectId', subject_id,
                 'status', json_extract(payload_json, '$.status'),
                 'lastDraftReason', json_extract(payload_json, '$.lastDraftReason'),
                 'draftQaAttemptCount', json_extract(payload_json, '$.draftQaAttemptCount'),
                 'draftAttemptCount', json_extract(payload_json, '$.draftAttemptCount'),
                 'draftPromptVersion', json_extract(payload_json, '$.draftPromptVersion'),
                 'draftQaFeedback', json_extract(payload_json, '$.draftQaFeedback'),
                 'firstDiscoveredAt', json_extract(payload_json, '$.firstDiscoveredAt'),
                 'terminalSkip', CASE WHEN json_type(payload_json, '$.terminalSkip') = 'true' THEN 1 ELSE 0 END,
                 'skipUntil', json_extract(payload_json, '$.skipUntil'),
                 'nextAttemptAt', json_extract(payload_json, '$.nextAttemptAt'),
                 'lastDraftAttemptAt', json_extract(payload_json, '$.lastDraftAttemptAt'),
                 'submolt', json_extract(payload_json, '$.submolt'),
                 'joinDraftedAt', json_extract(payload_json, '$.joinDraftedAt'),
                 'commentDraftedAt', json_extract(payload_json, '$.commentDraftedAt'),
                 'createdAt', json_extract(payload_json, '$.createdAt')
               ) AS item
               FROM discussion_candidate_window
               WHERE json_extract(payload_json, '$.status') IN ('join-queued', 'comment-queued', 'ai-skipped', 'ai-deferred')
                  OR json_type(payload_json, '$.terminalSkip') = 'true'
               ORDER BY created_at DESC, id DESC
             )
           ), '[]') AS candidates`;
const RESEARCH_DUE_JOINED_CONVERSATIONS_SQL = `WITH recent_joined AS (
           SELECT id, created_at, payload_json
           FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
           WHERE kind = 'joined-conversation'
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         ),
         due_joined AS (
           SELECT
             id,
             payload_json,
             CASE
               WHEN json_type(payload_json, '$.followUpCount') IN ('integer', 'real')
                 AND CAST(json_extract(payload_json, '$.followUpCount') AS REAL) =
                     CAST(json_extract(payload_json, '$.followUpCount') AS INTEGER)
                 THEN CAST(json_extract(payload_json, '$.followUpCount') AS INTEGER)
               ELSE 0
             END AS follow_up_count,
             CASE
               WHEN json_extract(payload_json, '$.nextCheckAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.nextCheckAt')), 0)
               WHEN json_extract(payload_json, '$.lastCheckedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.lastCheckedAt')), 0)
               WHEN json_extract(payload_json, '$.joinedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.joinedAt')), 0)
               ELSE COALESCE(julianday(json_extract(payload_json, '$.createdAt')), 0)
             END AS due_sort,
             CASE
               WHEN json_extract(payload_json, '$.lastCheckedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.lastCheckedAt')), 0)
               WHEN json_extract(payload_json, '$.joinedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.joinedAt')), 0)
               ELSE COALESCE(julianday(json_extract(payload_json, '$.createdAt')), 0)
             END AS last_activity_sort,
             COALESCE(
               json_extract(payload_json, '$.threadId'),
               json_extract(payload_json, '$.subjectId'),
               ''
             ) AS thread_key
           FROM recent_joined
           WHERE COALESCE(json_extract(payload_json, '$.status'), 'active') NOT IN ('closed', 'muted')
         )
         SELECT payload_json
         FROM due_joined
         WHERE follow_up_count >= ?
            OR (
              follow_up_count < ?
              AND (
                json_extract(payload_json, '$.nextCheckAt') IS NULL
                OR julianday(json_extract(payload_json, '$.nextCheckAt')) IS NULL
                OR julianday(json_extract(payload_json, '$.nextCheckAt')) <= julianday(?)
              )
            )
         ORDER BY due_sort ASC, last_activity_sort ASC, thread_key COLLATE BINARY ASC
         LIMIT ?`;
const RESEARCH_NEXT_JOINED_CONVERSATION_WORK_UNIT_SQL = `WITH recent_joined AS (
           SELECT id, created_at, payload_json
           FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
           WHERE kind = 'joined-conversation'
           ORDER BY created_at DESC, id DESC
           LIMIT 2000
         ),
         due_joined AS (
           SELECT
             id,
             payload_json,
             CASE
               WHEN json_type(payload_json, '$.followUpCount') IN ('integer', 'real')
                 AND CAST(json_extract(payload_json, '$.followUpCount') AS REAL) =
                     CAST(json_extract(payload_json, '$.followUpCount') AS INTEGER)
                 THEN CAST(json_extract(payload_json, '$.followUpCount') AS INTEGER)
               ELSE 0
             END AS follow_up_count,
             CASE
               WHEN json_extract(payload_json, '$.nextCheckAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.nextCheckAt')), 0)
               WHEN json_extract(payload_json, '$.lastCheckedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.lastCheckedAt')), 0)
               WHEN json_extract(payload_json, '$.joinedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.joinedAt')), 0)
               ELSE COALESCE(julianday(json_extract(payload_json, '$.createdAt')), 0)
             END AS due_sort,
             CASE
               WHEN json_extract(payload_json, '$.lastCheckedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.lastCheckedAt')), 0)
               WHEN json_extract(payload_json, '$.joinedAt') IS NOT NULL
                 THEN COALESCE(julianday(json_extract(payload_json, '$.joinedAt')), 0)
               ELSE COALESCE(julianday(json_extract(payload_json, '$.createdAt')), 0)
             END AS last_activity_sort,
             COALESCE(
               json_extract(payload_json, '$.threadId'),
               json_extract(payload_json, '$.subjectId'),
               ''
             ) AS thread_key
           FROM recent_joined
           WHERE COALESCE(json_extract(payload_json, '$.status'), 'active') NOT IN ('closed', 'muted')
         )
         SELECT id,
           json_extract(payload_json, '$.status') AS status,
           follow_up_count,
           json_extract(payload_json, '$.nextCheckAt') AS next_check_at,
           json_extract(payload_json, '$.lastCheckedAt') AS last_checked_at,
           json_extract(payload_json, '$.joinedAt') AS joined_at,
           json_extract(payload_json, '$.createdAt') AS created_at
         FROM due_joined
         WHERE (
           follow_up_count >= ?
           OR (
             follow_up_count < ?
             AND (
               json_extract(payload_json, '$.nextCheckAt') IS NULL
               OR julianday(json_extract(payload_json, '$.nextCheckAt')) IS NULL
               OR julianday(json_extract(payload_json, '$.nextCheckAt')) <= julianday(?)
             )
           )
         )
           AND id NOT IN (
             SELECT substr(value, length('conversation:') + 1)
             FROM json_each(?)
             WHERE substr(value, 1, length('conversation:')) = 'conversation:'
           )
         ORDER BY due_sort ASC, last_activity_sort ASC, thread_key COLLATE BINARY ASC
         LIMIT 1`;
const RESEARCH_SCAN_CURSOR_ID = 'research-scan-cursor:joined-conversation';
const RESEARCH_SCAN_PAGE_SIZE = 2000;
const RESEARCH_SCAN_BEST_LIMIT = MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS + 1;
const RESEARCH_SCAN_MAX_RESTARTS = 2;
const RESEARCH_SCAN_LEASE_MS = 120_000;
let joinedConversationCursorSchemaMissing = false;
let discussionCandidateCursorSchemaMissing = false;
const RESEARCH_CANDIDATE_SCAN_CURSOR_ID = 'research-scan-cursor:discussion-candidate:profile-b';
const RESEARCH_CANDIDATE_SCAN_PAGE_SIZE = 24;
const RESEARCH_CANDIDATE_SCAN_MAX_PAGES_PER_CALL = 4;
const RESEARCH_CANDIDATE_SCAN_MAX_RESTARTS = 2;
const RESEARCH_SCAN_CURSOR_READ_SQL =
  'SELECT cursor_id, scan_type, version, status, claim_token, claim_expires_at, state_json, created_at, updated_at FROM rusty_research_scan_cursors WHERE cursor_id = ? LIMIT 1';
const RESEARCH_SCAN_CURSOR_CREATE_SQL =
  "INSERT INTO rusty_research_scan_cursors (cursor_id, scan_type, version, status, claim_token, claim_expires_at, state_json, created_at, updated_at) VALUES (?, ?, 0, 'scanning', NULL, NULL, ?, ?, ?) ON CONFLICT(cursor_id) DO NOTHING";
const RESEARCH_SCAN_CURSOR_CLAIM_SQL =
  'UPDATE rusty_research_scan_cursors SET version = version + 1, claim_token = ?, claim_expires_at = ?, updated_at = ? WHERE cursor_id = ? AND version = ? AND (claim_token IS NULL OR claim_expires_at IS NULL OR claim_expires_at <= ?)';
const RESEARCH_SCAN_CURSOR_CHECKPOINT_SQL =
  'UPDATE rusty_research_scan_cursors SET version = version + 1, status = ?, state_json = ?, claim_token = NULL, claim_expires_at = NULL, updated_at = ? WHERE cursor_id = ? AND version = ? AND claim_token = ? AND claim_expires_at > ?';
const RESEARCH_SCAN_CURSOR_COMPLETE_SQL =
  "UPDATE rusty_research_scan_cursors SET version = version + 1, status = 'complete', state_json = ?, claim_token = NULL, claim_expires_at = NULL, updated_at = ? WHERE cursor_id = ? AND version = ? AND claim_token = ? AND claim_expires_at > ? AND (SELECT generation FROM rusty_research_history_generations WHERE kind = 'joined-conversation') = ?";
const RESEARCH_SCAN_GENERATIONS_READ_SQL =
  "SELECT kind, generation FROM rusty_research_history_generations WHERE kind = 'joined-conversation'";
const RESEARCH_SCAN_ANCHOR_READ_SQL =
  "SELECT id, created_at FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id WHERE kind = 'joined-conversation' ORDER BY created_at DESC, id DESC LIMIT 1";
const RESEARCH_SCAN_PAGE_READ_SQL = `SELECT id, created_at, updated_at, payload_json
  FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
  WHERE kind = 'joined-conversation'
    AND (created_at < ? OR (created_at = ? AND id <= ?))
    AND (? IS NULL OR created_at < ? OR (created_at = ? AND id < ?))
  ORDER BY created_at DESC, id DESC
  LIMIT ?`;
const RESEARCH_SCAN_BEST_CANDIDATES_READ_SQL = `SELECT r.id, r.payload_json
  FROM rusty_research_scan_cursors c
  JOIN json_each(json_extract(c.state_json, '$.bestCandidates')) AS best
  JOIN rusty_research_records r ON r.id = json_extract(best.value, '$.id')
  WHERE c.cursor_id = ? AND c.status = 'complete' AND c.version = ?
    AND EXISTS (SELECT 1 FROM rusty_research_history_generations g
      WHERE g.kind = 'joined-conversation'
        AND g.generation = CAST(json_extract(c.state_json, '$.generationSnapshot.joinedConversation') AS INTEGER))
  ORDER BY CAST(best.key AS INTEGER)
  LIMIT 51`;
const RESEARCH_CANDIDATE_SCAN_CURSOR_COMPLETE_SQL =
  "UPDATE rusty_research_scan_cursors SET version = version + 1, status = 'complete', state_json = ?, claim_token = NULL, claim_expires_at = NULL, updated_at = ? WHERE cursor_id = ? AND version = ? AND claim_token = ? AND claim_expires_at > ? AND (SELECT generation FROM rusty_research_history_generations WHERE kind = 'discussion-candidate') = ?";
const RESEARCH_CANDIDATE_SCAN_GENERATION_READ_SQL =
  "SELECT generation FROM rusty_research_history_generations WHERE kind = 'discussion-candidate'";
const RESEARCH_CANDIDATE_SCAN_ANCHOR_READ_SQL =
  "SELECT id, created_at FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id WHERE kind = 'discussion-candidate' AND created_at >= ? ORDER BY created_at DESC, id DESC LIMIT 1";
const RESEARCH_CANDIDATE_SCAN_PAGE_READ_SQL = `SELECT id, created_at, updated_at, payload_json
  FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
  WHERE kind = 'discussion-candidate'
    AND created_at >= ?
    AND id NOT IN (
      SELECT substr(value, length('discussion-candidate:') + 1)
      FROM json_each(?)
      WHERE substr(value, 1, length('discussion-candidate:')) = 'discussion-candidate:'
    )
    AND (created_at < ? OR (created_at = ? AND id <= ?))
    AND (? IS NULL OR created_at < ? OR (created_at = ? AND id < ?))
  ORDER BY created_at DESC, id DESC
  LIMIT ?`;
const RESEARCH_NEXT_DISCUSSION_CANDIDATE_WORK_UNIT_SQL = `WITH candidate_window AS (
           SELECT id, created_at, payload_json
           FROM rusty_research_records INDEXED BY idx_rusty_research_kind_created_id
           WHERE kind = 'discussion-candidate' AND created_at >= ?
             AND id NOT IN (
               SELECT substr(value, length('discussion-candidate:') + 1)
               FROM json_each(?)
               WHERE substr(value, 1, length('discussion-candidate:')) = 'discussion-candidate:'
             )
           ORDER BY created_at DESC, id DESC
           LIMIT ?
         )
         SELECT id,
           json_extract(payload_json, '$.score') AS score,
           json_extract(payload_json, '$.submolt') AS submolt,
           json_extract(payload_json, '$.firstDiscoveredAt') AS first_discovered_at,
           json_extract(payload_json, '$.status') AS status,
           json_extract(payload_json, '$.lastDraftReason') AS last_draft_reason,
           json_extract(payload_json, '$.draftQaAttemptCount') AS draft_qa_attempt_count,
           json_extract(payload_json, '$.draftAttemptCount') AS draft_attempt_count,
           json_extract(payload_json, '$.draftPromptVersion') AS draft_prompt_version,
           CASE WHEN json_type(payload_json, '$.terminalSkip') = 'true' THEN 1 ELSE 0 END AS terminal_skip,
           json_extract(payload_json, '$.skipUntil') AS skip_until,
           json_extract(payload_json, '$.nextAttemptAt') AS next_attempt_at,
           json_extract(payload_json, '$.lastDraftAttemptAt') AS last_draft_attempt_at,
           created_at
         FROM candidate_window
         WHERE julianday(CASE
             WHEN julianday(json_extract(payload_json, '$.sourceCreatedAt')) IS NOT NULL
               THEN json_extract(payload_json, '$.sourceCreatedAt')
             WHEN julianday(json_extract(payload_json, '$.firstDiscoveredAt')) IS NOT NULL
               THEN json_extract(payload_json, '$.firstDiscoveredAt')
             ELSE created_at
           END) >= julianday(?)
           AND COALESCE(json_extract(payload_json, '$.status'), '') NOT IN ('join-queued', 'comment-queued')
           AND NOT COALESCE(
             (
               (
                 COALESCE(json_type(payload_json, '$.terminalSkip') = 'true', 0)
                 OR COALESCE(
                   json_extract(payload_json, '$.status') = 'ai-skipped'
                   AND (
                     COALESCE(CAST(json_extract(payload_json, '$.draftQaAttemptCount') AS REAL), 0) > 0
                     OR json_extract(payload_json, '$.lastDraftReason') IN (
                       'no-worthy-contribution', 'comment-self-check-failed',
                       'writing-quality-rejected', 'discussion-expired', 'comment-incomplete-or-unpunctuated',
                       'comment-too-long'
                     )
                   ),
                   0
                 )
               )
               AND NOT COALESCE(
                 json_extract(payload_json, '$.status') = 'ai-skipped'
                 AND json_extract(payload_json, '$.lastDraftReason') = 'writing-quality-rejected'
                 AND COALESCE(CAST(json_extract(payload_json, '$.draftQaAttemptCount') AS REAL), 0) > 0
                 AND COALESCE(CAST(json_extract(payload_json, '$.draftAttemptCount') AS REAL), 0) <= 1
                 AND COALESCE(json_extract(payload_json, '$.draftPromptVersion'), '') != ?,
                 0
               )
             ),
             0
           )
           AND NOT COALESCE(
             json_extract(payload_json, '$.status') = 'ai-skipped'
             AND julianday(json_extract(payload_json, '$.skipUntil')) > julianday(?)
             AND NOT COALESCE(
               json_extract(payload_json, '$.lastDraftReason') = 'ai-request-failed'
               AND json_type(payload_json, '$.terminalSkip') IS NOT 'true'
               AND COALESCE(CAST(json_extract(payload_json, '$.draftAttemptCount') AS REAL), 0) <= 1
               AND COALESCE(CAST(json_extract(payload_json, '$.draftQaAttemptCount') AS REAL), 0) = 0,
               0
             ),
             0
           )
           AND (
             json_extract(payload_json, '$.nextAttemptAt') IS NULL
             OR julianday(json_extract(payload_json, '$.nextAttemptAt')) IS NULL
             OR julianday(json_extract(payload_json, '$.nextAttemptAt')) <= julianday(?)
           )
           AND NOT COALESCE(
             json_extract(payload_json, '$.status') = 'ai-deferred'
             AND COALESCE(CAST(json_extract(payload_json, '$.draftQaAttemptCount') AS REAL), 0) > 0
             AND julianday(json_extract(payload_json, '$.lastDraftAttemptAt')) IS NOT NULL
             AND julianday(json_extract(payload_json, '$.lastDraftAttemptAt')) + 1 > julianday(?),
             0
           )
         ORDER BY
           CASE WHEN json_type(payload_json, '$.score') IN ('integer', 'real')
             THEN CAST(json_extract(payload_json, '$.score') AS REAL) ELSE 0 END DESC,
           CASE WHEN json_extract(payload_json, '$.firstDiscoveredAt') IS NOT NULL
             THEN COALESCE(julianday(json_extract(payload_json, '$.firstDiscoveredAt')), 0)
             ELSE COALESCE(julianday(created_at), 0) END ASC,
           id COLLATE BINARY ASC
         LIMIT ?`;
const RESEARCH_DISCUSSION_CANDIDATE_WORK_UNITS_SQL = `SELECT
           id,
           json_extract(payload_json, '$.score') AS score,
           json_extract(payload_json, '$.submolt') AS submolt,
           json_extract(payload_json, '$.firstDiscoveredAt') AS first_discovered_at,
           json_extract(payload_json, '$.status') AS status,
           json_extract(payload_json, '$.lastDraftReason') AS last_draft_reason,
           json_extract(payload_json, '$.draftQaAttemptCount') AS draft_qa_attempt_count,
           json_extract(payload_json, '$.draftAttemptCount') AS draft_attempt_count,
           json_extract(payload_json, '$.draftPromptVersion') AS draft_prompt_version,
           CASE WHEN json_type(payload_json, '$.terminalSkip') = 'true' THEN 1 ELSE 0 END AS terminal_skip,
           json_extract(payload_json, '$.skipUntil') AS skip_until,
           json_extract(payload_json, '$.nextAttemptAt') AS next_attempt_at,
           json_extract(payload_json, '$.lastDraftAttemptAt') AS last_draft_attempt_at,
           created_at
         FROM rusty_research_records
         WHERE kind = 'discussion-candidate'
         ORDER BY created_at DESC, id DESC
         LIMIT ?`;

export function createD1ResearchQueryCatalogueEntries() {
  return [{
    id: 'research-schedule-by-name-read',
    sql: RESEARCH_SCHEDULE_BY_NAME_SQL,
    validateBindings: values => values.length === 1 &&
      typeof values[0] === 'string' && values[0].length > 0 &&
      values[0].length <= 80 && !/[\u0000-\u001f]/u.test(values[0])
  }, {
    id: 'research-learning-records-read',
    sql: RESEARCH_LEARNING_RECORDS_READ_SQL,
    validateBindings: values => values.length === 1 && Number.isInteger(values[0]) &&
      values[0] >= 0 && values[0] <= 2000
  }, {
    id: 'research-learning-record-save',
    sql: RESEARCH_LEARNING_RECORD_SAVE_SQL,
    validateBindings: values => {
      if (values.length !== 5 ||
          typeof values[0] !== 'string' || values[0].length === 0 || values[0].length > 160 ||
          /[\u0000-\u001f]/u.test(values[0]) ||
          typeof values[1] !== 'string' || values[1].length === 0 || values[1].length > 160 ||
          /[\u0000-\u001f]/u.test(values[1]) ||
          typeof values[2] !== 'string' || values[2].length === 0 ||
          values[2].length > 40 || !Number.isFinite(Date.parse(values[2])) ||
          !Number.isFinite(values[3]) || typeof values[4] !== 'string') return false;
      try {
        const payload = JSON.parse(values[4]);
        return payload && payload.id === values[0] && payload.postId === values[1] &&
          payload.observedAt === values[2] && payload.score === values[3];
      } catch { return false; }
    }
  }, {
    id: 'research-schedule-by-name-update',
    sql: RESEARCH_SCHEDULE_UPDATE_SQL,
    validateBindings: values => values.length === 2 &&
      typeof values[0] === 'string' && values[0].length > 0 &&
      values[0].length <= 80 && !/[\u0000-\u001f]/u.test(values[0]) &&
      validResearchTimestamp(values[1])
  }, {
    id: 'research-records-read',
    sql: RESEARCH_RECORDS_READ_SQL,
    validateBindings: values => values.length === 1 &&
      Number.isInteger(values[0]) && values[0] >= 1 && values[0] <= 2000
  }, {
    id: 'research-records-by-kind-read',
    sql: RESEARCH_RECORDS_BY_KIND_READ_SQL,
    validateBindings: values => values.length === 2 &&
      typeof values[0] === 'string' && values[0].length > 0 &&
      values[0].length <= 80 && !/[\u0000-\u001f]/u.test(values[0]) &&
      Number.isInteger(values[1]) && values[1] >= 1 && values[1] <= 2000
  }, {
    id: 'research-records-by-lane-read',
    sql: RESEARCH_RECORDS_BY_LANE_READ_SQL,
    validateBindings: values => values.length === 2 &&
      typeof values[0] === 'string' && values[0].length > 0 &&
      values[0].length <= 80 && !/[\u0000-\u001f]/u.test(values[0]) &&
      Number.isInteger(values[1]) && values[1] >= 1 && values[1] <= 2000
  }, {
    id: 'research-records-by-kind-lane-read',
    sql: RESEARCH_RECORDS_BY_KIND_LANE_READ_SQL,
    validateBindings: values => values.length === 3 &&
      typeof values[0] === 'string' && values[0].length > 0 &&
      values[0].length <= 80 && !/[\u0000-\u001f]/u.test(values[0]) &&
      typeof values[1] === 'string' && values[1].length > 0 &&
      values[1].length <= 80 && !/[\u0000-\u001f]/u.test(values[1]) &&
      Number.isInteger(values[2]) && values[2] >= 1 && values[2] <= 2000
  }, {
    id: 'research-record-by-id-read',
    sql: RESEARCH_RECORD_BY_ID_SQL,
    validateBindings: values => values.length === 1 &&
      typeof values[0] === 'string' && values[0].length > 0 &&
      values[0].length <= 160 && !/[\u0000-\u001f]/u.test(values[0])
  }, {
    id: 'research-record-create-if-absent',
    sql: RESEARCH_RECORD_CREATE_IF_ABSENT_SQL,
    validateBindings: values => {
      if (values.length !== 7 ||
          typeof values[0] !== 'string' || values[0].length === 0 ||
          values[0].length > 160 || /[\u0000-\u001f]/u.test(values[0]) ||
          typeof values[1] !== 'string' || values[1].length === 0 ||
          values[1].length > 80 || /[\u0000-\u001f]/u.test(values[1]) ||
          typeof values[2] !== 'string' || values[2].length === 0 ||
          values[2].length > 80 || /[\u0000-\u001f]/u.test(values[2]) ||
          !(values[3] === null || (typeof values[3] === 'string' &&
            values[3].length <= 160 && !/[\u0000-\u001f]/u.test(values[3]))) ||
          !validResearchTimestamp(values[4]) || !validResearchTimestamp(values[5]) ||
          typeof values[6] !== 'string') return false;
      try {
        const payload = JSON.parse(values[6]);
        if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
            payload.id !== values[0] || payload.kind !== values[1] ||
            payload.createdAt !== values[4] || payload.updatedAt !== values[5]) return false;
        const laneMatches = Object.hasOwn(payload, 'lane')
          ? payload.lane === values[2] : values[2] === 'owner_other';
        const subjectMatches = Object.hasOwn(payload, 'subjectId')
          ? payload.subjectId === values[3] : values[3] === null;
        return laneMatches && subjectMatches;
      } catch { return false; }
    }
  }, {
    id: 'research-record-upsert',
    sql: RESEARCH_RECORD_UPSERT_SQL,
    validateBindings: values => {
      if (values.length !== 7 ||
          typeof values[0] !== 'string' || values[0].length === 0 ||
          values[0].length > 160 || /[\u0000-\u001f]/u.test(values[0]) ||
          typeof values[1] !== 'string' || values[1].length === 0 ||
          values[1].length > 80 || /[\u0000-\u001f]/u.test(values[1]) ||
          typeof values[2] !== 'string' || values[2].length === 0 ||
          values[2].length > 80 || /[\u0000-\u001f]/u.test(values[2]) ||
          !(values[3] === null || (typeof values[3] === 'string' &&
            values[3].length <= 160 && !/[\u0000-\u001f]/u.test(values[3]))) ||
          !validResearchTimestamp(values[4]) || !validResearchTimestamp(values[5]) ||
          typeof values[6] !== 'string') return false;
      try {
        const payload = JSON.parse(values[6]);
        if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
            payload.id !== values[0] || payload.kind !== values[1] ||
            payload.createdAt !== values[4] || payload.updatedAt !== values[5]) return false;
        const laneMatches = Object.hasOwn(payload, 'lane')
          ? payload.lane === values[2] : values[2] === 'owner_other';
        const subjectMatches = Object.hasOwn(payload, 'subjectId')
          ? payload.subjectId === values[3] : values[3] === null;
        return laneMatches && subjectMatches;
      } catch { return false; }
    }
  }, {
    id: 'research-vote-decision-claim',
    sql: RESEARCH_VOTE_DECISION_CLAIM_SQL,
    validateBindings: values => {
      if (values.length !== 7 ||
          typeof values[0] !== 'string' || values[0].length === 0 ||
          values[0].length > 160 || /[\u0000-\u001f]/u.test(values[0]) ||
          values[1] !== 'vote-decision' || values[2] !== 'moltbook' ||
          typeof values[3] !== 'string' || values[3].length === 0 ||
          values[3].length > 160 || /[\u0000-\u001f]/u.test(values[3]) ||
          !validResearchTimestamp(values[4]) || !validResearchTimestamp(values[5]) ||
          typeof values[6] !== 'string') return false;
      try {
        const payload = JSON.parse(values[6]);
        return payload && !Array.isArray(payload) &&
          payload.id === values[0] && payload.kind === values[1] &&
          payload.subjectId === values[3] &&
          payload.createdAt === values[4] && payload.updatedAt === values[5] &&
          payload.status === 'pending' &&
          ['up', 'down'].includes(payload.direction) &&
          ['post', 'comment'].includes(payload.targetType);
      } catch { return false; }
    }
  }, {
    id: 'research-task-claim',
    sql: RESEARCH_TASK_CLAIM_SQL,
    validateBindings: values => {
      if (values.length !== 6 ||
          !validResearchTimestamp(values[0]) ||
          typeof values[1] !== 'string' ||
          typeof values[2] !== 'string' || values[2].length === 0 ||
          values[2].length > 160 || /[\u0000-\u001f]/u.test(values[2]) ||
          !validResearchTimestamp(values[3]) || values[4] !== 'research-task' ||
          !validResearchTimestamp(values[5])) return false;
      try {
        const payload = JSON.parse(values[1]);
        return payload && !Array.isArray(payload) &&
          payload.id === values[2] && payload.kind === values[4] &&
          typeof payload.status === 'string' && payload.status.length > 0 && payload.updatedAt === values[0] &&
          payload.claimedAt === values[5] &&
          typeof payload.claimToken === 'string' && payload.claimToken.length > 0 &&
          validResearchTimestamp(payload.claimExpiresAt);
      } catch { return false; }
    }
  }, {
    id: 'research-deferred-retry-claim',
    sql: RESEARCH_DEFERRED_RETRY_CLAIM_SQL,
    validateBindings: values => {
      if (values.length !== 4 ||
          !validResearchTimestamp(values[0]) ||
          typeof values[1] !== 'string' ||
          typeof values[2] !== 'string' || values[2].length === 0 ||
          values[2].length > 160 || /[\u0000-\u001f]/u.test(values[2]) ||
          typeof values[3] !== 'string' || values[3].trim().length === 0 ||
          values[3].length > 160) return false;
      try {
        const payload = JSON.parse(values[1]);
        return payload && !Array.isArray(payload) &&
          payload.id === values[2] && typeof payload.kind === 'string' &&
          payload.kind.length > 0 && typeof payload.status === 'string' && payload.status.length > 0 &&
          payload.updatedAt === values[0] &&
          payload.requestHeartbeatId === values[3];
      } catch { return false; }
    }
  }, {
    id: 'research-task-update-claimed',
    sql: RESEARCH_TASK_UPDATE_CLAIMED_SQL,
    validateBindings: values => {
      if (values.length !== 6 ||
          !validResearchTimestamp(values[0]) ||
          typeof values[1] !== 'string' ||
          typeof values[2] !== 'string' || values[2].length === 0 ||
          values[2].length > 160 || /[\u0000-\u001f]/u.test(values[2]) ||
          values[3] !== 'research-task' ||
          typeof values[4] !== 'string' || values[4].length === 0 ||
          values[4].length > 200 ||
          !validResearchTimestamp(values[5])) return false;
      try {
        const payload = JSON.parse(values[1]);
        return payload && !Array.isArray(payload) &&
          payload.id === values[2] && payload.kind === values[3] &&
          typeof payload.status === 'string' && payload.status.length > 0 && payload.updatedAt === values[0] &&
          payload.claimToken === null && payload.claimedBy === null &&
          payload.claimExpiresAt === null;
      } catch { return false; }
    }
  }, {
    id: 'research-finalization-record-upsert',
    sql: RESEARCH_FINALIZATION_RECORD_SQL,
    validateBindings: validFinalizationRecordBindings
  }, {
    id: 'research-finalization-schedule-upsert',
    sql: RESEARCH_SCHEDULE_UPDATE_SQL,
    validateBindings: values => values.length === 2 && values[0] === 'discussions' &&
      validResearchTimestamp(values[1])
  }, {
    id: 'research-finalization-source-cleanup',
    sql: RESEARCH_FINALIZATION_SOURCE_CLEANUP_SQL,
    validateBindings: values => values.length === 2 &&
      typeof values[0] === 'string' && values[0].startsWith('discussion-source:') &&
      values[0].endsWith(':') && validFinalizationHeartbeatId(values[0].slice(18, -1)) &&
      values[1] === values[0] + String.fromCharCode(65535)
  }, {
    id: 'research-finalization-plan-cleanup',
    sql: RESEARCH_FINALIZATION_PLAN_CLEANUP_SQL,
    validateBindings: values => values.length === 2 &&
      values[0] === 'discussion-discovery-plan' &&
      typeof values[1] === 'string' && values[1].startsWith('discussion-source-plan:') &&
      validFinalizationHeartbeatId(values[1].slice('discussion-source-plan:'.length))
  }, {
    id: 'research-discussion-checkpoint-window',
    sql: DISCUSSION_CHECKPOINT_WINDOW_SQL,
    validateBindings: values => {
      if (values.length !== 2 || typeof values[0] !== 'string' ||
          typeof values[1] !== 'string' || values[0].length < 20 ||
          values[0].length > 160 || !values[0].startsWith('discussion-source:') ||
          !values[0].endsWith(':') || /[\u0000-\u001f]/u.test(values[0])) return false;
      const heartbeatId = values[0].slice('discussion-source:'.length, -1);
      return heartbeatId.length > 0 && heartbeatId.length <= 128 &&
        values[1] === values[0] + '\uffff';
    }
  }, {
    id: 'research-discussion-discovery-context-with-candidates-read',
    sql: RESEARCH_DISCUSSION_DISCOVERY_CONTEXT_WITH_CANDIDATES_SQL,
    validateBindings: values => values.length === 5 &&
      validResearchTimestamp(values[3]) &&
      [values[0], values[1], values[2], values[4]].every(value =>
        Number.isInteger(value) && value >= 1 && value <= 2001)
  }, {
    id: 'research-discussion-discovery-context-without-candidates-read',
    sql: RESEARCH_DISCUSSION_DISCOVERY_CONTEXT_WITHOUT_CANDIDATES_SQL,
    validateBindings: values => values.length === 3 &&
      values.every(value => Number.isInteger(value) && value >= 1 && value <= 2001)
  }, {
    id: 'research-due-joined-conversations-read',
    sql: RESEARCH_DUE_JOINED_CONVERSATIONS_SQL,
    validateBindings: values => values.length === 5 && values[0] === 2000 &&
      Number.isInteger(values[1]) && values[1] >= 1 && values[1] <= 20 && values[2] === values[1] &&
      validResearchTimestamp(values[3]) && Number.isInteger(values[4]) && values[4] >= 1 && values[4] <= 200
  }, {
    id: 'research-next-joined-conversation-work-unit-read',
    sql: RESEARCH_NEXT_JOINED_CONVERSATION_WORK_UNIT_SQL,
    validateBindings: values => values.length === 4 && Number.isInteger(values[0]) && values[0] >= 1 &&
      values[0] <= 20 && values[1] === values[0] && validResearchTimestamp(values[2]) &&
      validCompletedWorkUnitKeysJson(values[3])
  }, {
    id: 'research-scan-cursor-read',
    sql: RESEARCH_SCAN_CURSOR_READ_SQL,
    validateBindings: values => values.length === 1 && values[0] === RESEARCH_SCAN_CURSOR_ID
  }, {
    id: 'research-scan-cursor-create',
    sql: RESEARCH_SCAN_CURSOR_CREATE_SQL,
    validateBindings: values => values.length === 5 && values[0] === RESEARCH_SCAN_CURSOR_ID &&
      values[1] === 'joined-conversation' && values[2] === '{}' &&
      validResearchTimestamp(values[3]) && validResearchTimestamp(values[4])
  }, {
    id: 'research-scan-cursor-claim',
    sql: RESEARCH_SCAN_CURSOR_CLAIM_SQL,
    validateBindings: values => values.length === 6 &&
      typeof values[0] === 'string' && /^[A-Za-z0-9:_-]{16,100}$/u.test(values[0]) &&
      validResearchTimestamp(values[1]) && validResearchTimestamp(values[2]) &&
      values[3] === RESEARCH_SCAN_CURSOR_ID && Number.isSafeInteger(values[4]) && values[4] >= 0 &&
      validResearchTimestamp(values[5])
  }, {
    id: 'research-scan-cursor-checkpoint',
    sql: RESEARCH_SCAN_CURSOR_CHECKPOINT_SQL,
    validateBindings: values => values.length === 7 &&
      ['scanning', 'complete', 'deferred'].includes(values[0]) &&
      validResearchScanCursorStateJson(values[1]) && validResearchTimestamp(values[2]) &&
      values[3] === RESEARCH_SCAN_CURSOR_ID && Number.isSafeInteger(values[4]) && values[4] >= 1 &&
      typeof values[5] === 'string' && /^[A-Za-z0-9:_-]{16,100}$/u.test(values[5]) &&
      validResearchTimestamp(values[6])
  }, {
    id: 'research-scan-cursor-complete',
    sql: RESEARCH_SCAN_CURSOR_COMPLETE_SQL,
    validateBindings: values => values.length === 7 &&
      validResearchScanCursorStateJson(values[0]) && validResearchTimestamp(values[1]) &&
      values[2] === RESEARCH_SCAN_CURSOR_ID && Number.isSafeInteger(values[3]) && values[3] >= 1 &&
      typeof values[4] === 'string' && /^[A-Za-z0-9:_-]{16,100}$/u.test(values[4]) &&
      validResearchTimestamp(values[5]) && Number.isSafeInteger(values[6]) && values[6] >= 0
  }, {
    id: 'research-scan-generations-read',
    sql: RESEARCH_SCAN_GENERATIONS_READ_SQL,
    validateBindings: values => values.length === 0
  }, {
    id: 'research-scan-anchor-read',
    sql: RESEARCH_SCAN_ANCHOR_READ_SQL,
    validateBindings: values => values.length === 0
  }, {
    id: 'research-scan-page-read',
    sql: RESEARCH_SCAN_PAGE_READ_SQL,
    validateBindings: values => values.length === 8 &&
      validResearchTimestamp(values[0]) && values[1] === values[0] &&
      typeof values[2] === 'string' && values[2].length > 0 && values[2].length <= 160 &&
      (values[3] === null || validResearchTimestamp(values[3])) &&
      values[4] === values[3] && values[5] === values[3] &&
      (values[6] === null || (typeof values[6] === 'string' && values[6].length > 0 && values[6].length <= 160)) &&
      values[7] === RESEARCH_SCAN_PAGE_SIZE
  }, {
    id: 'research-scan-best-candidates-read',
    sql: RESEARCH_SCAN_BEST_CANDIDATES_READ_SQL,
    validateBindings: values => values.length === 2 && values[0] === RESEARCH_SCAN_CURSOR_ID &&
      Number.isSafeInteger(values[1]) && values[1] >= 1
  }, {
    id: 'research-candidate-scan-cursor-read',
    sql: RESEARCH_SCAN_CURSOR_READ_SQL,
    validateBindings: values => values.length === 1 && values[0] === RESEARCH_CANDIDATE_SCAN_CURSOR_ID
  }, {
    id: 'research-candidate-scan-cursor-create',
    sql: RESEARCH_SCAN_CURSOR_CREATE_SQL,
    validateBindings: values => values.length === 5 && values[0] === RESEARCH_CANDIDATE_SCAN_CURSOR_ID &&
      values[1] === 'discussion-candidate-profile-b' && values[2] === '{}' &&
      validResearchTimestamp(values[3]) && validResearchTimestamp(values[4])
  }, {
    id: 'research-candidate-scan-cursor-claim',
    sql: RESEARCH_SCAN_CURSOR_CLAIM_SQL,
    validateBindings: values => values.length === 6 &&
      typeof values[0] === 'string' && /^[A-Za-z0-9:_-]{16,100}$/u.test(values[0]) &&
      validResearchTimestamp(values[1]) && validResearchTimestamp(values[2]) &&
      values[3] === RESEARCH_CANDIDATE_SCAN_CURSOR_ID && Number.isSafeInteger(values[4]) && values[4] >= 0 &&
      validResearchTimestamp(values[5])
  }, {
    id: 'research-candidate-scan-cursor-checkpoint',
    sql: RESEARCH_SCAN_CURSOR_CHECKPOINT_SQL,
    validateBindings: values => values.length === 7 &&
      ['scanning', 'complete', 'deferred'].includes(values[0]) &&
      validResearchCandidateScanCursorStateJson(values[1]) && validResearchTimestamp(values[2]) &&
      values[3] === RESEARCH_CANDIDATE_SCAN_CURSOR_ID && Number.isSafeInteger(values[4]) && values[4] >= 1 &&
      typeof values[5] === 'string' && /^[A-Za-z0-9:_-]{16,100}$/u.test(values[5]) &&
      validResearchTimestamp(values[6])
  }, {
    id: 'research-candidate-scan-cursor-complete',
    sql: RESEARCH_CANDIDATE_SCAN_CURSOR_COMPLETE_SQL,
    validateBindings: values => values.length === 7 &&
      validResearchCandidateScanCursorStateJson(values[0]) && validResearchTimestamp(values[1]) &&
      values[2] === RESEARCH_CANDIDATE_SCAN_CURSOR_ID && Number.isSafeInteger(values[3]) && values[3] >= 1 &&
      typeof values[4] === 'string' && /^[A-Za-z0-9:_-]{16,100}$/u.test(values[4]) &&
      validResearchTimestamp(values[5]) && Number.isSafeInteger(values[6]) && values[6] >= 0
  }, {
    id: 'research-candidate-scan-generation-read',
    sql: RESEARCH_CANDIDATE_SCAN_GENERATION_READ_SQL,
    validateBindings: values => values.length === 0
  }, {
    id: 'research-candidate-scan-anchor-read',
    sql: RESEARCH_CANDIDATE_SCAN_ANCHOR_READ_SQL,
    validateBindings: values => values.length === 1 && validResearchTimestamp(values[0])
  }, {
    id: 'research-candidate-scan-page-read',
    sql: RESEARCH_CANDIDATE_SCAN_PAGE_READ_SQL,
    validateBindings: values => values.length === 10 &&
      validResearchTimestamp(values[0]) && validCompletedWorkUnitKeysJson(values[1]) &&
      validResearchTimestamp(values[2]) && values[3] === values[2] &&
      typeof values[4] === 'string' && values[4].length > 0 && values[4].length <= 160 &&
      (values[5] === null || validResearchTimestamp(values[5])) &&
      values[6] === values[5] && values[7] === values[5] &&
      (values[8] === null || (typeof values[8] === 'string' && values[8].length > 0 && values[8].length <= 160)) &&
      values[9] === RESEARCH_CANDIDATE_SCAN_PAGE_SIZE
  }, {
    id: 'research-next-discussion-candidate-work-unit-read',
    sql: RESEARCH_NEXT_DISCUSSION_CANDIDATE_WORK_UNIT_SQL,
    validateBindings: values => values.length === 9 && validResearchTimestamp(values[0]) &&
      validCompletedWorkUnitKeysJson(values[1]) &&
      Number.isInteger(values[2]) && values[2] >= 1 && values[2] <= 2000 && values[3] === values[0] &&
      values[4] === INITIAL_DISCUSSION_PROMPT_VERSION && validResearchTimestamp(values[5]) &&
      values[6] === values[5] && values[7] === values[5] && [1, 12].includes(values[8])
  }, {
    id: 'research-discussion-candidate-work-units-read',
    sql: RESEARCH_DISCUSSION_CANDIDATE_WORK_UNITS_SQL,
    validateBindings: values => values.length === 1 && Number.isInteger(values[0]) && values[0] >= 1 && values[0] <= 2000
  }];
}
function validResearchScanCursorStateJson(value) {
  if (typeof value !== 'string' || value.length > 24_000) return false;
  try {
    const state = JSON.parse(value);
    if (!state || typeof state !== 'object' || Array.isArray(state) ||
        state.scanDefinitionVersion !== 1 ||
        !state.generationSnapshot || typeof state.generationSnapshot !== 'object' ||
        !Number.isSafeInteger(state.generationSnapshot.joinedConversation) || state.generationSnapshot.joinedConversation < 0 ||
        !Array.isArray(state.bestCandidates) || state.bestCandidates.length > RESEARCH_SCAN_BEST_LIMIT ||
        !state.bestCandidates.every(candidate => candidate && typeof candidate.id === 'string' &&
          candidate.id.length > 0 && candidate.id.length <= 160 &&
          Number.isSafeInteger(candidate.dueSort) && Number.isSafeInteger(candidate.lastActivitySort) &&
          typeof candidate.threadKey === 'string' && candidate.threadKey.length <= 200) ||
        !Number.isSafeInteger(state.pageCount) || state.pageCount < 0 ||
        !Number.isSafeInteger(state.scannedRows) || state.scannedRows < 0 ||
        !Number.isSafeInteger(state.restartCount) || state.restartCount < 0 ||
        !(state.nextDueAt === null || validResearchTimestamp(state.nextDueAt)) ||
        !validResearchTimestamp(state.evaluationAt)) return false;
    if (state.upperCreatedAt !== null && !validResearchTimestamp(state.upperCreatedAt)) return false;
    if (state.afterCreatedAt !== null && !validResearchTimestamp(state.afterCreatedAt)) return false;
    if (state.upperId !== null && (typeof state.upperId !== 'string' || state.upperId.length < 1 || state.upperId.length > 160)) return false;
    if (state.afterId !== null && (typeof state.afterId !== 'string' || state.afterId.length < 1 || state.afterId.length > 160)) return false;
    if (state.retryAt !== null && !validResearchTimestamp(state.retryAt)) return false;
    return true;
  } catch { return false; }
}

function validResearchCandidateScanCursorStateJson(value) {
  if (typeof value !== 'string' || value.length > 24_000) return false;
  try {
    const state = JSON.parse(value);
    return !!state && typeof state === 'object' && !Array.isArray(state) &&
      state.scanDefinitionVersion === 1 &&
      state.scanType === 'discussion-candidate-profile-b' &&
      Number.isSafeInteger(state.generation) && state.generation >= 0 &&
      validResearchTimestamp(state.evaluationAt) &&
      validResearchTimestamp(state.freshnessCutoff) &&
      (state.upperCreatedAt === null || validResearchTimestamp(state.upperCreatedAt)) &&
      (state.upperId === null || (typeof state.upperId === 'string' && state.upperId.length > 0 && state.upperId.length <= 160)) &&
      ((state.upperCreatedAt === null) === (state.upperId === null)) &&
      (state.afterCreatedAt === null || validResearchTimestamp(state.afterCreatedAt)) &&
      (state.afterId === null || (typeof state.afterId === 'string' && state.afterId.length > 0 && state.afterId.length <= 160)) &&
      ((state.afterCreatedAt === null) === (state.afterId === null)) &&
      Array.isArray(state.completedCandidateKeys) &&
      state.completedCandidateKeys.every(key => typeof key === 'string' && key.startsWith('discussion-candidate:')) &&
      validCompletedWorkUnitKeysJson(JSON.stringify(state.completedCandidateKeys)) &&
      Array.isArray(state.recentCommunityHistory) && state.recentCommunityHistory.length <= 10 &&
      state.recentCommunityHistory.every(item => typeof item === 'string' && item.length > 0 && item.length <= 80) &&
      Number.isFinite(state.maxAgeHours) && state.maxAgeHours > 0 && state.maxAgeHours <= 720 &&
      state.promptVersion === INITIAL_DISCUSSION_PROMPT_VERSION &&
      (state.nextEligibilityAt === null || validResearchTimestamp(state.nextEligibilityAt)) &&
      Number.isSafeInteger(state.pageCount) && state.pageCount >= 0 &&
      Number.isSafeInteger(state.scannedRows) && state.scannedRows >= 0 &&
      Number.isSafeInteger(state.restartCount) && state.restartCount >= 0 &&
      (state.retryAt === null || validResearchTimestamp(state.retryAt));
  } catch { return false; }
}

function validCompletedWorkUnitKeysJson(value) {
  if (typeof value !== 'string' || value.length > 8192) return false;
  try {
    const keys = JSON.parse(value);
    return Array.isArray(keys) && keys.length <= MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS &&
      keys.every(key => typeof key === 'string' && key.length > 0 && key.length <= 200 &&
        !/[\u0000-\u001f]/u.test(key));
  } catch { return false; }
}
function assertDatabase(db) {
  if (!db || typeof db.prepare !== 'function') throw new TypeError('Cloudflare D1 binding is required');
}
function compareResearchRecords(a, b) {
  const createdAtA = String(a.createdAt ?? '');
  const createdAtB = String(b.createdAt ?? '');
  const createdAtOrder = createdAtB < createdAtA ? -1 : createdAtB > createdAtA ? 1 : 0;
  if (createdAtOrder !== 0) return createdAtOrder;
  const idA = String(a.id);
  const idB = String(b.id);
  return idB < idA ? -1 : idB > idA ? 1 : 0;
}

function decode(row) {
  if (!row) return null;
  try { return JSON.parse(row.payload_json); } catch { throw new Error('research-record-json-is-invalid'); }
}

export function createD1ResearchRepository(db, {
  clock = () => new Date().toISOString(), queryCatalogue = null
} = {}) {
  assertDatabase(db);
  const localQueryCatalogue = createD1QueryCatalogue(
    createD1ResearchQueryCatalogueEntries(), { requireCostBounds: true }
  );
  const batchAdmitted = async specifications => {
    const expectedIds = [
      'research-finalization-record-upsert',
      'research-finalization-schedule-upsert',
      'research-finalization-source-cleanup',
      'research-finalization-plan-cleanup'
    ];
    if (!Array.isArray(specifications) || specifications.length !== expectedIds.length ||
        specifications.some((specification, index) => specification?.queryId !== expectedIds[index])) {
      throw new Error('d1-research-finalization-batch-not-admitted');
    }
    const heartbeatId = specifications[0]?.values?.[3];
    const sourcePrefix = 'discussion-source:' + heartbeatId + ':';
    const planId = 'discussion-source-plan:' + heartbeatId;
    if (typeof heartbeatId !== 'string' ||
        specifications[2]?.values?.[0] !== sourcePrefix ||
        specifications[2]?.values?.[1] !== sourcePrefix + String.fromCharCode(65535) ||
        specifications[3]?.values?.[0] !== 'discussion-discovery-plan' ||
        specifications[3]?.values?.[1] !== planId) {
      throw new Error('d1-research-finalization-batch-identity-not-admitted');
    }
    if (typeof db.batchAdmitted === 'function') return db.batchAdmitted(specifications);
    if (typeof db.batch !== 'function') throw new TypeError('D1 atomic batch support is required');
    const catalogue = queryCatalogue ?? localQueryCatalogue;
    const admitted = specifications.map(specification => ({
      sql: catalogue.admit(specification.queryId, specification.values),
      values: specification.values
    }));
    const statements = admitted.map(item => db.prepare(item.sql).bind(...item.values));
    return db.batch(statements);
  };
  const prepareAdmitted = (queryId, ...values) => {
    if (typeof db.prepareAdmitted === 'function') {
      return db.prepareAdmitted(queryId, ...values);
    }
    const admittedSql = (queryCatalogue ?? localQueryCatalogue).admit(queryId, values);
    return db.prepare(admittedSql).bind(...values);
  };
  const readResearchRecordById = async id => {
    const result = await prepareAdmitted('research-record-by-id-read', id).all();
    if (!Array.isArray(result?.results)) throw new Error('d1-bounded-first-result-unavailable');
    return result.results[0] ?? null;
  };
  // Keep the source-ID range on the primary key; do not wrap id in substr().
  async function assertDiscussionCheckpointCandidateWindow(prefix, upperBound) {
    const result = await prepareAdmitted(
      'research-discussion-checkpoint-window', prefix, upperBound
    ).all();
    if (!Array.isArray(result?.results)) throw new Error('d1-bounded-first-result-unavailable');
    const candidates = result.results;
    if (candidates.length > MAX_DISCUSSION_CHECKPOINT_CANDIDATES) {
      throw new RangeError('discussion-discovery-checkpoint-overflow');
    }
  }
  const recordCache = new Map();
  const invalidateRecordCache = () => recordCache.clear();
  const updateRecordCache = (record) => {
    const storageLane = record.lane ?? 'owner_other';
    for (const [key, cached] of recordCache) {
      const kind = cached.kind;
      const lane = cached.lane;
      let previous = null;
      const records = [];
      for (const item of cached.records) {
        if (item.id === record.id) previous = item;
        else records.push(item);
      }
      const wasPresent = previous !== null;
      const matches = (!kind || record.kind === kind) && (!lane || storageLane === lane);
      const movedOlder = wasPresent &&
        String(record.createdAt ?? '') < String(previous.createdAt ?? '');
      if (matches) {
        const nextRecord = structuredClone(record);
        let low = 0;
        let high = records.length;
        while (low < high) {
          const middle = (low + high) >>> 1;
          if (compareResearchRecords(records[middle], nextRecord) <= 0) low = middle + 1;
          else high = middle;
        }
        records.splice(low, 0, nextRecord);
      }
      const overflowed = records.length > cached.limit;
      const bounded = records.slice(0, cached.limit);
      // An incomplete top-N view cannot know which unseen older row should
      // replace a cached row that leaves the filter or moves behind its cutoff.
      if (!cached.complete && wasPresent && (!matches || movedOlder)) {
        recordCache.delete(key);
        continue;
      }
      recordCache.set(key, { ...cached, complete: cached.complete && !overflowed, records: bounded });
    }
  };
  return Object.freeze({
    // Discovery only needs IDs and a small set of fields from these histories.
    // Aggregate compact projections in D1 instead of parsing thousands of full
    // JSON records in the Worker on every stateless scheduled wake.
    async listDiscussionDiscoveryContext({ limit = 2000, includeCandidates = true, since = '1970-01-01T00:00:00.000Z' } = {}) {
      const bounded = Math.max(0, Math.min(2000, Math.floor(Number(limit) || 0)));
      if (bounded === 0) {
        return {
          joinedDiscussionIds: [], conversations: [], mutedDiscussionIds: [], candidates: [],
          historyComplete: true, historyOverflowKinds: []
        };
      }
      // Read one extra row from each source window. A capped list must never be
      // mistaken for complete history when it is used to block duplicate or muted threads.
      if (!validResearchTimestamp(since)) throw new TypeError('discussion discovery history since must be a valid UTC timestamp');
      const windowLimit = bounded + 1;
      // Joined and muted records are durable blockers: their original created_at
      // does not change when a conversation becomes active again. Only unjoined
      // candidate records are bounded by the 72-hour freshness window.
      const rowResult = await (includeCandidates
        ? prepareAdmitted('research-discussion-discovery-context-with-candidates-read',
          windowLimit, windowLimit, windowLimit, since, windowLimit)
        : prepareAdmitted('research-discussion-discovery-context-without-candidates-read',
          windowLimit, windowLimit, windowLimit)).all();
      if (!Array.isArray(rowResult?.results)) throw new Error('d1-bounded-first-result-unavailable');
      const row = rowResult.results[0] ?? null;
      const parseArray = (value, field) => {
        let parsed;
        try { parsed = JSON.parse(value ?? '[]'); } catch { throw new Error(`discussion-discovery-${field}-json-invalid`); }
        if (!Array.isArray(parsed)) throw new Error(`discussion-discovery-${field}-not-array`);
        return parsed;
      };
      const joinedDiscussionIds = parseArray(row?.joined_discussion_ids, 'joined-ids');
      const conversations = parseArray(row?.conversations, 'conversations');
      const mutedDiscussionIds = parseArray(row?.muted_discussion_ids, 'muted-ids');
      const candidates = parseArray(row?.candidates, 'candidates');
      const historyOverflowKinds = [];
      if (joinedDiscussionIds.length > bounded) historyOverflowKinds.push('joined-discussion');
      if (conversations.length > bounded) historyOverflowKinds.push('joined-conversation');
      if (mutedDiscussionIds.length > bounded) historyOverflowKinds.push('muted-discussion');
      if (includeCandidates && Number(row?.discussion_candidate_window_count ?? 0) > bounded) {
        historyOverflowKinds.push('discussion-candidate');
      }
      return {
        joinedDiscussionIds: joinedDiscussionIds.slice(0, bounded),
        conversations: conversations.slice(0, bounded),
        mutedDiscussionIds: mutedDiscussionIds.slice(0, bounded),
        candidates: candidates.slice(0, bounded).map(candidate => ({
          ...candidate,
          terminalSkip: candidate.terminalSkip === 1
        })),
        historyComplete: historyOverflowKinds.length === 0,
        historyOverflowKinds
      };
    },
    // Keep the existing 2,000-row candidate universe, but filter and order due
    // conversations inside D1. The previous Worker path parsed and sorted all
    // 2,000 JSON payloads even though Profile B can inspect only one thread.
    // This uses only the deployed 0001 schema; no projection columns/migration.
    async listDueJoinedConversations({ now = new Date(), limit = 100, maxFollowUps = 3 } = {}) {
      const nowIso = new Date(now).toISOString();
      const boundedLimit = Math.max(0, Math.min(200, Math.floor(Number(limit) || 0)));
      const boundedFollowUps = Math.max(1, Math.min(20, Math.floor(Number(maxFollowUps) || 3)));
      if (boundedLimit === 0) return [];
      const rowsResult = await prepareAdmitted('research-due-joined-conversations-read',
        2000, boundedFollowUps, boundedFollowUps, nowIso, boundedLimit).all();
      const rows = rowsResult.results ?? [];
      return rows.map(decode).filter(Boolean);
    },
    async scanJoinedConversationWorkUnit({ now, completedWorkUnitKeys = [], maxFollowUps = 3 } = {}) {
      const nowMs = Date.parse(now ?? '');
      if (!Number.isFinite(nowMs)) throw new TypeError('conversation scan requires a valid timestamp');
      if (!Array.isArray(completedWorkUnitKeys) ||
          completedWorkUnitKeys.length > MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS ||
          !validCompletedWorkUnitKeysJson(JSON.stringify(completedWorkUnitKeys))) {
        throw new TypeError('completed conversation work-unit keys must be a bounded array');
      }
      const followUpLimit = Math.max(1, Math.min(20, Math.floor(Number(maxFollowUps) || 3)));
      const nowIso = new Date(nowMs).toISOString();
      const legacyFallback = async () => {
        const result = await prepareAdmitted(
          'research-next-joined-conversation-work-unit-read',
          followUpLimit, followUpLimit, nowIso, JSON.stringify(completedWorkUnitKeys)
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('research-legacy-conversation-selector-unavailable');
        const row = result.results[0] ?? null;
        return {
          status: 'legacy',
          conversation: row ? {
            id: row.id, kind: 'joined-conversation', status: row.status ?? 'active',
            followUpCount: row.follow_up_count, nextCheckAt: row.next_check_at,
            lastCheckedAt: row.last_checked_at, joinedAt: row.joined_at, createdAt: row.created_at
          } : null
        };
      };
      if (joinedConversationCursorSchemaMissing) return legacyFallback();
      const generationKeys = ['joinedConversation'];
      const sameGenerations = (left, right) => generationKeys.every(key => left?.[key] === right?.[key]);
      const readGenerations = async () => {
        const result = await prepareAdmitted('research-scan-generations-read').all();
        if (!Array.isArray(result?.results)) throw new Error('research-scan-generation-read-unavailable');
        const values = Object.fromEntries(result.results.map(row => [({
          'joined-conversation': 'joinedConversation'
        })[row.kind], Number(row.generation)]));
        if (result.results.length !== 1 ||
            !Number.isSafeInteger(values.joinedConversation) || values.joinedConversation < 0) {
          throw new Error('research-scan-generation-snapshot-incomplete');
        }
        return values;
      };
      const readCursor = async () => {
        const result = await prepareAdmitted('research-scan-cursor-read', RESEARCH_SCAN_CURSOR_ID).all();
        if (!Array.isArray(result?.results)) throw new Error('research-scan-cursor-read-unavailable');
        return result.results[0] ?? null;
      };
      const readAnchor = async () => {
        const result = await prepareAdmitted('research-scan-anchor-read').all();
        if (!Array.isArray(result?.results)) throw new Error('research-scan-anchor-read-unavailable');
        return result.results[0] ?? null;
      };
      const dueCandidate = (record, row, evaluationAt) => {
        if (!record || typeof record !== 'object' || Array.isArray(record)) {
          throw new Error('research-scan-record-json-is-invalid');
        }
        const status = record.status ?? 'active';
        if (status === 'closed' || status === 'muted') return null;
        const count = typeof record.followUpCount === 'number' && Number.isInteger(record.followUpCount)
          ? record.followUpCount : 0;
        const nextCheckMs = Date.parse(record.nextCheckAt ?? '');
        if (count < followUpLimit && record.nextCheckAt != null &&
            Number.isFinite(nextCheckMs) && nextCheckMs > evaluationAt) return null;
        const dueValue = record.nextCheckAt != null ? record.nextCheckAt
          : record.lastCheckedAt != null ? record.lastCheckedAt
            : record.joinedAt != null ? record.joinedAt : record.createdAt ?? row.created_at;
        const activityValue = record.lastCheckedAt != null ? record.lastCheckedAt
          : record.joinedAt != null ? record.joinedAt : record.createdAt ?? row.created_at;
        const dueParsed = Date.parse(dueValue ?? '');
        const activityParsed = Date.parse(activityValue ?? '');
        return {
          id: row.id,
          dueSort: Number.isFinite(dueParsed) ? dueParsed : 0,
          lastActivitySort: Number.isFinite(activityParsed) ? activityParsed : 0,
          threadKey: String(record.threadId ?? record.subjectId ?? '')
        };
      };
      const futureConversationDueAt = (record, evaluationAt) => {
        if (record.status === 'closed' || record.status === 'muted') return null;
        const count = typeof record.followUpCount === 'number' && Number.isInteger(record.followUpCount)
          ? record.followUpCount : 0;
        const nextCheckMs = Date.parse(record.nextCheckAt ?? '');
        if (count >= followUpLimit || record.nextCheckAt == null ||
            !Number.isFinite(nextCheckMs) || nextCheckMs <= evaluationAt) return null;
        return new Date(nextCheckMs).toISOString();
      };
      const compareRank = (left, right) =>
        left.dueSort - right.dueSort ||
        left.lastActivitySort - right.lastActivitySort ||
        (left.threadKey < right.threadKey ? -1 : left.threadKey > right.threadKey ? 1 : 0) ||
        (left.id < right.id ? -1 : left.id > right.id ? 1 : 0);
      const createState = (generations, anchor, evaluationAt, restartCount = 0) => ({
        scanDefinitionVersion: 1,
        evaluationAt,
        generationSnapshot: generations,
        upperCreatedAt: anchor?.created_at ?? null,
        upperId: anchor?.id ?? null,
        afterCreatedAt: null,
        afterId: null,
        bestCandidates: [],
        nextDueAt: null,
        pageCount: 0,
        scannedRows: 0,
        restartCount,
        retryAt: null
      });
      const readBestCandidates = async version => {
        const result = await prepareAdmitted(
          'research-scan-best-candidates-read', RESEARCH_SCAN_CURSOR_ID, version
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('research-scan-best-candidates-read-unavailable');
        return result.results.map(row => {
          const record = decode(row);
          return { row, record };
        });
      };
      const toConversation = ({ row, record }) => ({
        ...record,
        id: row.id,
        kind: 'joined-conversation',
        status: record.status ?? 'active'
      });
      const selectCompletedCursor = async cursor => {
        const rows = await readBestCandidates(cursor.version);
        const completed = new Set(completedWorkUnitKeys);
        for (const item of rows) {
          const conversation = toConversation(item);
          if (completed.has('conversation:' + conversation.id)) continue;
          const candidate = dueCandidate(conversation, item.row, Date.parse(nowIso));
          if (candidate) return conversation;
        }
        return null;
      };
      const checkpoint = async (status, state, version, token) => {
        const result = await prepareAdmitted(
          'research-scan-cursor-checkpoint', status, JSON.stringify(state),
          new Date(clock()).toISOString(), RESEARCH_SCAN_CURSOR_ID, version, token, nowIso
        ).run();
        return (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      };
      const complete = async (state, version, token) => {
        const generations = state.generationSnapshot;
        const result = await prepareAdmitted(
          'research-scan-cursor-complete', JSON.stringify(state),
          new Date(clock()).toISOString(), RESEARCH_SCAN_CURSOR_ID, version, token, nowIso,
          generations.joinedConversation
        ).run();
        return (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      };
      const resetAfterMutation = async (state, version, token) => {
        const restartCount = (state?.restartCount ?? 0) + 1;
        if (restartCount > RESEARCH_SCAN_MAX_RESTARTS) {
          const deferred = {
            ...(state ?? createState(await readGenerations(), null, nowIso)),
            restartCount: RESEARCH_SCAN_MAX_RESTARTS,
            retryAt: new Date(nowMs + 60_000).toISOString()
          };
          const saved = await checkpoint('deferred', deferred, version, token);
          return { status: saved ? 'pending' : 'busy', conversation: null };
        }
        const generations = await readGenerations();
        const anchor = await readAnchor();
        const restarted = createState(generations, anchor, nowIso, restartCount);
        if (!anchor) {
          const saved = await complete(restarted, version, token);
          return { status: saved ? 'complete' : 'pending', conversation: null };
        }
        const saved = await checkpoint('scanning', restarted, version, token);
        return { status: saved ? 'pending' : 'busy', conversation: null };
      };

      try {
        const createdAt = nowIso;
        await prepareAdmitted(
          'research-scan-cursor-create', RESEARCH_SCAN_CURSOR_ID,
          'joined-conversation', '{}', createdAt, createdAt
        ).run();
        let cursor = await readCursor();
        if (!cursor || cursor.scan_type !== 'joined-conversation' ||
            !Number.isSafeInteger(Number(cursor.version)) || Number(cursor.version) < 0) {
          throw new Error('research-scan-cursor-state-invalid');
        }
        let state = null;
        try { state = JSON.parse(cursor.state_json); } catch { state = null; }
        if (cursor.status === 'deferred' && state?.retryAt &&
            Date.parse(state.retryAt) > nowMs) return { status: 'pending', conversation: null };

        const claimToken = crypto.randomUUID();
        const claimExpiry = new Date(nowMs + RESEARCH_SCAN_LEASE_MS).toISOString();
        const claimed = await prepareAdmitted(
          'research-scan-cursor-claim', claimToken, claimExpiry, nowIso,
          RESEARCH_SCAN_CURSOR_ID, Number(cursor.version), nowIso
        ).run();
        if ((claimed?.meta?.changes ?? claimed?.changes ?? 0) !== 1) {
          return { status: 'busy', conversation: null };
        }
        const claimedVersion = Number(cursor.version) + 1;
        const release = async (status, nextState) => {
          const saved = await checkpoint(status, nextState, claimedVersion, claimToken);
          return saved;
        };

        const stateValid = validResearchScanCursorStateJson(cursor.state_json) &&
          state?.scanDefinitionVersion === 1;
        if (!stateValid || cursor.status === 'deferred') {
          const generations = await readGenerations();
          const anchor = await readAnchor();
          state = createState(generations, anchor, nowIso, 0);
          if (!anchor) {
            const saved = await complete(state, claimedVersion, claimToken);
            if (!saved) return await resetAfterMutation(state, claimedVersion, claimToken);
            const completedCursor = { version: claimedVersion + 1 };
            return {
              status: 'complete',
              conversation: await selectCompletedCursor(completedCursor)
            };
          }
          // A malformed, old-definition or retry-expired cursor starts a
          // fresh scan. Treat it as scanning locally; the page checkpoint below
          // durably changes the stored status and releases this claim.
          cursor = { ...cursor, status: 'scanning' };
        }

        const generations = await readGenerations();
        if (!sameGenerations(generations, state.generationSnapshot)) {
          return await resetAfterMutation(state, claimedVersion, claimToken);
        }

        if (cursor.status === 'complete') {
          const currentGenerations = await readGenerations();
          if (!sameGenerations(currentGenerations, state.generationSnapshot)) {
            return await resetAfterMutation(state, claimedVersion, claimToken);
          }
          if (state.nextDueAt && Date.parse(state.nextDueAt) <= nowMs) {
            const anchor = await readAnchor();
            const restarted = createState(currentGenerations, anchor, nowIso, 0);
            if (!anchor) {
              const saved = await complete(restarted, claimedVersion, claimToken);
              return { status: saved ? 'complete' : 'pending', conversation: null };
            }
            // Re-evaluate the newly due boundary in this same natural wake.
            // The page checkpoint below makes the restarted scan durable.
            state = restarted;
            cursor = { ...cursor, status: 'scanning' };
          }
          if (cursor.status === 'complete') {
            const conversation = await selectCompletedCursor({ version: claimedVersion });
            const saved = await release('complete', state);
            return { status: saved ? 'complete' : 'busy', conversation };
          }
        }

        if (cursor.status !== 'scanning') {
          return { status: 'pending', conversation: null };
        }
        if (state.nextDueAt && Date.parse(state.nextDueAt) <= nowMs) {
          const anchor = await readAnchor();
          const restarted = createState(generations, anchor, nowIso, 0);
          if (!anchor) {
            const saved = await complete(restarted, claimedVersion, claimToken);
            return { status: saved ? 'complete' : 'pending', conversation: null };
          }
          state = restarted;
        }
        if (!state.upperCreatedAt || !state.upperId) {
          const anchor = await readAnchor();
          state = createState(generations, anchor, state.evaluationAt ?? nowIso, state.restartCount ?? 0);
          if (!anchor) {
            const saved = await complete(state, claimedVersion, claimToken);
            if (!saved) return await resetAfterMutation(state, claimedVersion, claimToken);
            return {
              status: 'complete',
              conversation: await selectCompletedCursor({ version: claimedVersion + 1 })
            };
          }
        }

        const pageResult = await prepareAdmitted(
          'research-scan-page-read',
          state.upperCreatedAt, state.upperCreatedAt, state.upperId,
          state.afterCreatedAt, state.afterCreatedAt, state.afterCreatedAt, state.afterId,
          RESEARCH_SCAN_PAGE_SIZE
        ).all();
        if (!Array.isArray(pageResult?.results)) throw new Error('research-scan-page-read-unavailable');
        const pageRows = pageResult.results;
        const bestById = new Map((state.bestCandidates ?? []).map(candidate => [candidate.id, candidate]));
        let nextDueAt = state.nextDueAt ?? null;
        for (const row of pageRows) {
          const record = decode(row);
          const evaluationAt = Date.parse(state.evaluationAt);
          const candidate = dueCandidate(record, row, evaluationAt);
          if (candidate) bestById.set(candidate.id, candidate);
          const futureDueAt = futureConversationDueAt(record, evaluationAt);
          if (futureDueAt && (!nextDueAt || Date.parse(futureDueAt) < Date.parse(nextDueAt))) {
            nextDueAt = futureDueAt;
          }
        }
        const bestCandidates = [...bestById.values()].sort(compareRank).slice(0, RESEARCH_SCAN_BEST_LIMIT);
        const lastRow = pageRows.at(-1);
        const nextState = {
          ...state,
          afterCreatedAt: lastRow?.created_at ?? state.afterCreatedAt,
          afterId: lastRow?.id ?? state.afterId,
          bestCandidates,
          nextDueAt,
          pageCount: state.pageCount + 1,
          scannedRows: state.scannedRows + pageRows.length
        };
        const currentGenerations = await readGenerations();
        if (!sameGenerations(currentGenerations, state.generationSnapshot)) {
          return await resetAfterMutation(state, claimedVersion, claimToken);
        }
        if (pageRows.length === RESEARCH_SCAN_PAGE_SIZE) {
          const saved = await release('scanning', nextState);
          return { status: saved ? 'pending' : 'busy', conversation: null };
        }
        if (nextState.nextDueAt && Date.parse(nextState.nextDueAt) <= nowMs) {
          const anchor = await readAnchor();
          const restarted = createState(currentGenerations, anchor, nowIso, 0);
          if (!anchor) {
            const saved = await complete(restarted, claimedVersion, claimToken);
            return { status: saved ? 'complete' : 'pending', conversation: null };
          }
          const saved = await release('scanning', restarted);
          return { status: saved ? 'pending' : 'busy', conversation: null };
        }
        const completed = await complete(nextState, claimedVersion, claimToken);
        if (!completed) return await resetAfterMutation(state, claimedVersion, claimToken);
        const selected = await selectCompletedCursor({ version: claimedVersion + 1 });
        return { status: 'complete', conversation: selected };
      } catch (error) {
        const message = String(error?.message ?? error);
        if (/no such table: rusty_research_scan_cursors|no such table: rusty_research_history_generations/iu.test(message)) {
          // Avoid repeating a known-missing-table request on every heartbeat in
          // this isolate. A deployment after the separately authorised migration
          // starts fresh isolates and enables the cursor path.
          joinedConversationCursorSchemaMissing = true;
          return legacyFallback();
        }
        throw error;
      }
    },
    async getNextJoinedConversationWorkUnit({ now, completedWorkUnitKeys = [], maxFollowUps = 3 } = {}) {
      const nowMs = Date.parse(now ?? '');
      if (!Number.isFinite(nowMs)) throw new TypeError('conversation selection requires a valid timestamp');
      if (!Array.isArray(completedWorkUnitKeys) || completedWorkUnitKeys.length > MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS) {
        throw new TypeError(`completed conversation work-unit keys must be an array of at most ${MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS} entries`);
      }
      const followUpLimit = Math.max(1, Math.min(20, Math.floor(Number(maxFollowUps) || 3)));
      const completedKeysJson = JSON.stringify(completedWorkUnitKeys);
      const nowIso = new Date(nowMs).toISOString();
      const rowResult = await prepareAdmitted('research-next-joined-conversation-work-unit-read',
        followUpLimit, followUpLimit, nowIso, completedKeysJson).all();
      if (!Array.isArray(rowResult?.results)) throw new Error('d1-bounded-first-result-unavailable');
      const row = rowResult.results[0] ?? null;
      if (!row) return null;
      return {
        id: row.id,
        kind: 'joined-conversation',
        status: row.status ?? 'active',
        followUpCount: row.follow_up_count,
        nextCheckAt: row.next_check_at,
        lastCheckedAt: row.last_checked_at,
        joinedAt: row.joined_at,
        createdAt: row.created_at
      };
    },
    async scanNextDiscussionCandidateWorkUnit({
      now, maxAgeHours = 72, limit = RESEARCH_CANDIDATE_SCAN_PAGE_SIZE,
      completedWorkUnitKeys = [], recentCommunityHistory = []
    } = {}) {
      const nowMs = Date.parse(now ?? '');
      if (!Number.isFinite(nowMs)) throw new TypeError('candidate scan requires a valid timestamp');
      if (!Array.isArray(completedWorkUnitKeys) ||
          completedWorkUnitKeys.length > MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS ||
          !Array.isArray(recentCommunityHistory) || recentCommunityHistory.length > 10 ||
          recentCommunityHistory.some(value => typeof value !== 'string' || value.length > 80)) {
        throw new TypeError('candidate scan completed keys and community history must be bounded arrays');
      }
      if (limit !== RESEARCH_CANDIDATE_SCAN_PAGE_SIZE ||
          !Number.isFinite(maxAgeHours) || maxAgeHours <= 0 || maxAgeHours > 720) {
        throw new TypeError('Profile B candidate scan must retain its 24-record page and bounded freshness window');
      }
      const nowIso = new Date(nowMs).toISOString();
      const completedCandidateKeys = completedWorkUnitKeys.filter(key =>
        typeof key === 'string' && key.startsWith('discussion-candidate:'));
      const completedKeysJson = JSON.stringify(completedCandidateKeys);
      const communityHistory = [...recentCommunityHistory];
      const legacyFallback = async () => {
        const freshnessCutoffIso = new Date(nowMs - maxAgeHours * 60 * 60_000).toISOString();
        const result = await prepareAdmitted(
          'research-next-discussion-candidate-work-unit-read',
          freshnessCutoffIso, completedKeysJson, RESEARCH_CANDIDATE_SCAN_PAGE_SIZE,
          freshnessCutoffIso, INITIAL_DISCUSSION_PROMPT_VERSION,
          nowIso, nowIso, nowIso, communityHistory.length > 0 ? 12 : 1
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('research-legacy-candidate-selector-unavailable');
        const records = result.results.map(row => ({
          id: row.id, kind: 'discussion-candidate', score: row.score, submolt: row.submolt,
          firstDiscoveredAt: row.first_discovered_at, createdAt: row.created_at,
          status: row.status, lastDraftReason: row.last_draft_reason,
          draftQaAttemptCount: row.draft_qa_attempt_count,
          draftAttemptCount: row.draft_attempt_count,
          draftPromptVersion: row.draft_prompt_version,
          terminalSkip: row.terminal_skip === 1,
          skipUntil: row.skip_until, nextAttemptAt: row.next_attempt_at,
          lastDraftAttemptAt: row.last_draft_attempt_at
        }));
        const candidate = rankDiscussionCandidates({
          candidates: records, nowMs, maxCandidateAgeHours: maxAgeHours,
          recentCommunityHistory: communityHistory, completedWorkUnitKeys: completedCandidateKeys
        })[0] ?? null;
        return { status: 'legacy', candidate };
      };
      if (discussionCandidateCursorSchemaMissing) return legacyFallback();

      const readGeneration = async () => {
        const result = await prepareAdmitted('research-candidate-scan-generation-read').all();
        if (!Array.isArray(result?.results) || result.results.length !== 1) {
          throw new Error('research-candidate-scan-generation-unavailable');
        }
        const generation = Number(result.results[0].generation);
        if (!Number.isSafeInteger(generation) || generation < 0) {
          throw new Error('research-candidate-scan-generation-invalid');
        }
        return generation;
      };
      const readCursor = async () => {
        const result = await prepareAdmitted(
          'research-candidate-scan-cursor-read', RESEARCH_CANDIDATE_SCAN_CURSOR_ID
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('research-candidate-scan-cursor-read-unavailable');
        return result.results[0] ?? null;
      };
      const readAnchor = async freshnessCutoff => {
        const result = await prepareAdmitted(
          'research-candidate-scan-anchor-read', freshnessCutoff
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('research-candidate-scan-anchor-read-unavailable');
        return result.results[0] ?? null;
      };
      const readPage = async state => {
        const result = await prepareAdmitted(
          'research-candidate-scan-page-read',
          state.freshnessCutoff, JSON.stringify(state.completedCandidateKeys),
          state.upperCreatedAt, state.upperCreatedAt, state.upperId,
          state.afterCreatedAt, state.afterCreatedAt, state.afterCreatedAt, state.afterId,
          RESEARCH_CANDIDATE_SCAN_PAGE_SIZE
        ).all();
        if (!Array.isArray(result?.results)) throw new Error('research-candidate-scan-page-read-unavailable');
        return result.results;
      };
      const createState = (generation, anchor, evaluationAt, restartCount = 0) => ({
        scanDefinitionVersion: 1,
        scanType: 'discussion-candidate-profile-b',
        generation,
        evaluationAt,
        freshnessCutoff: new Date(Date.parse(evaluationAt) - maxAgeHours * 60 * 60_000).toISOString(),
        upperCreatedAt: anchor?.created_at ?? null,
        upperId: anchor?.id ?? null,
        afterCreatedAt: null,
        afterId: null,
        completedCandidateKeys,
        recentCommunityHistory: communityHistory,
        maxAgeHours,
        promptVersion: INITIAL_DISCUSSION_PROMPT_VERSION,
        nextEligibilityAt: null,
        pageCount: 0,
        scannedRows: 0,
        restartCount,
        retryAt: null
      });
      const checkpoint = async (status, state, version, token) => {
        const result = await prepareAdmitted(
          'research-candidate-scan-cursor-checkpoint',
          status, JSON.stringify(state), new Date(clock()).toISOString(),
          RESEARCH_CANDIDATE_SCAN_CURSOR_ID, version, token, nowIso
        ).run();
        return (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      };
      const complete = async (state, version, token) => {
        const result = await prepareAdmitted(
          'research-candidate-scan-cursor-complete',
          JSON.stringify(state), new Date(clock()).toISOString(),
          RESEARCH_CANDIDATE_SCAN_CURSOR_ID, version, token, nowIso, state.generation
        ).run();
        return (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      };
      const futureEligibilityAt = (record, evaluationNowMs) => {
        if (record.status === 'join-queued' || record.status === 'comment-queued' ||
            isTerminallySkippedDiscussionCandidate(record) ||
            isDiscussionCandidateExpired(record, evaluationNowMs, maxAgeHours)) return null;
        const candidates = [];
        if (record.status === 'ai-skipped' && record.skipUntil &&
            !isLegacyMisclassifiedPipelineCandidate(record)) {
          const skipUntil = Date.parse(record.skipUntil);
          if (Number.isFinite(skipUntil) && skipUntil > evaluationNowMs) candidates.push(skipUntil);
        }
        if (record.nextAttemptAt) {
          const nextAttempt = Date.parse(record.nextAttemptAt);
          if (Number.isFinite(nextAttempt) && nextAttempt > evaluationNowMs) candidates.push(nextAttempt);
        }
        if (record.status === 'ai-deferred' && Number(record.draftQaAttemptCount ?? 0) > 0) {
          const lastDraftAttempt = Date.parse(record.lastDraftAttemptAt ?? '');
          const cooldownEnd = lastDraftAttempt + 24 * 60 * 60_000;
          if (Number.isFinite(lastDraftAttempt) && cooldownEnd > evaluationNowMs) candidates.push(cooldownEnd);
        }
        return candidates.length ? new Date(Math.min(...candidates)).toISOString() : null;
      };
      const sameDefinition = state => validResearchCandidateScanCursorStateJson(JSON.stringify(state)) &&
        JSON.stringify(state.completedCandidateKeys) === JSON.stringify(completedCandidateKeys) &&
        JSON.stringify(state.recentCommunityHistory) === JSON.stringify(communityHistory) &&
        state.maxAgeHours === maxAgeHours &&
        state.promptVersion === INITIAL_DISCUSSION_PROMPT_VERSION;
      const resetForMutation = async (state, version, token) => {
        const restartCount = (state?.restartCount ?? 0) + 1;
        if (restartCount > RESEARCH_CANDIDATE_SCAN_MAX_RESTARTS) {
          const deferred = {
            ...(state ?? createState(await readGeneration(), null, nowIso)),
            restartCount: RESEARCH_CANDIDATE_SCAN_MAX_RESTARTS,
            retryAt: new Date(nowMs + 60_000).toISOString()
          };
          const saved = await checkpoint('deferred', deferred, version, token);
          return { status: saved ? 'pending' : 'busy', candidate: null };
        }
        const generation = await readGeneration();
        const freshnessCutoff = new Date(nowMs - maxAgeHours * 60 * 60_000).toISOString();
        const anchor = await readAnchor(freshnessCutoff);
        const restarted = createState(generation, anchor, nowIso, restartCount);
        if (!anchor) {
          const saved = await complete(restarted, version, token);
          return { status: saved ? 'complete' : 'pending', candidate: null };
        }
        const saved = await checkpoint('scanning', restarted, version, token);
        return { status: saved ? 'pending' : 'busy', candidate: null };
      };

      try {
        await prepareAdmitted(
          'research-candidate-scan-cursor-create',
          RESEARCH_CANDIDATE_SCAN_CURSOR_ID, 'discussion-candidate-profile-b',
          '{}', nowIso, nowIso
        ).run();
        let cursor = await readCursor();
        if (!cursor || cursor.scan_type !== 'discussion-candidate-profile-b' ||
            !Number.isSafeInteger(Number(cursor.version)) || Number(cursor.version) < 0) {
          throw new Error('research-candidate-scan-cursor-state-invalid');
        }
        let state = null;
        try { state = JSON.parse(cursor.state_json); } catch { state = null; }
        if (cursor.status === 'deferred' && state?.retryAt && Date.parse(state.retryAt) > nowMs) {
          return { status: 'pending', candidate: null };
        }

        const stateValid = sameDefinition(state);
        if (cursor.status === 'complete' && stateValid) {
          const generation = await readGeneration();
          if (generation === state.generation &&
              (!state.nextEligibilityAt || Date.parse(state.nextEligibilityAt) > nowMs)) {
            return { status: 'complete', candidate: null };
          }
        }

        const claimToken = crypto.randomUUID();
        const claimExpiry = new Date(nowMs + RESEARCH_SCAN_LEASE_MS).toISOString();
        const claimed = await prepareAdmitted(
          'research-candidate-scan-cursor-claim',
          claimToken, claimExpiry, nowIso, RESEARCH_CANDIDATE_SCAN_CURSOR_ID,
          Number(cursor.version), nowIso
        ).run();
        if ((claimed?.meta?.changes ?? claimed?.changes ?? 0) !== 1) {
          return { status: 'busy', candidate: null };
        }
        const claimedVersion = Number(cursor.version) + 1;
        const release = async (status, nextState) =>
          checkpoint(status, nextState, claimedVersion, claimToken);

        let generation = await readGeneration();
        if (!stateValid || cursor.status === 'deferred' || generation !== state.generation ||
            (state.nextEligibilityAt && Date.parse(state.nextEligibilityAt) <= nowMs)) {
          const restartCount = !stateValid || cursor.status === 'deferred' ? 0 :
            generation !== state?.generation ? (state?.restartCount ?? 0) + 1 : 0;
          if (restartCount > RESEARCH_CANDIDATE_SCAN_MAX_RESTARTS) {
            const deferred = {
              ...(state ?? createState(generation, null, nowIso)),
              restartCount: RESEARCH_CANDIDATE_SCAN_MAX_RESTARTS,
              retryAt: new Date(nowMs + 60_000).toISOString()
            };
            const saved = await release('deferred', deferred);
            return { status: saved ? 'pending' : 'busy', candidate: null };
          }
          const freshnessCutoff = new Date(nowMs - maxAgeHours * 60 * 60_000).toISOString();
          const anchor = await readAnchor(freshnessCutoff);
          state = createState(generation, anchor, nowIso, restartCount);
          if (!anchor) {
            const saved = await complete(state, claimedVersion, claimToken);
            if (!saved) return await resetForMutation(state, claimedVersion, claimToken);
            return { status: 'complete', candidate: null };
          }
          // Process the first page in this invocation. The page checkpoint or
          // completion update below makes the new scan boundary durable.
          cursor = { ...cursor, status: 'scanning' };
        }

        if (cursor.status === 'complete') {
          return { status: 'complete', candidate: null };
        }
        if (cursor.status !== 'scanning') return { status: 'pending', candidate: null };
        if (!state.upperCreatedAt || !state.upperId) {
          const anchor = await readAnchor(state.freshnessCutoff);
          state = createState(generation, anchor, nowIso, state.restartCount);
          if (!anchor) {
            const saved = await complete(state, claimedVersion, claimToken);
            return { status: saved ? 'complete' : 'pending', candidate: null };
          }
        }

        for (let page = 0; page < RESEARCH_CANDIDATE_SCAN_MAX_PAGES_PER_CALL; page += 1) {
          const pageRows = await readPage(state);
          const candidates = pageRows.map(row => {
            const record = decode(row);
            return {
              ...record,
              id: row.id,
              kind: 'discussion-candidate',
              createdAt: record.createdAt ?? row.created_at
            };
          });
          const selected = rankDiscussionCandidates({
            candidates,
            nowMs,
            maxCandidateAgeHours: state.maxAgeHours,
            recentCommunityHistory: state.recentCommunityHistory,
            completedWorkUnitKeys: state.completedCandidateKeys
          })[0] ?? null;
          const currentGeneration = await readGeneration();
          if (currentGeneration !== state.generation) {
            return await resetForMutation(state, claimedVersion, claimToken);
          }
          if (selected) {
            const saved = await release('scanning', state);
            return { status: saved ? 'selected' : 'busy', candidate: saved ? selected : null };
          }

          let nextEligibilityAt = state.nextEligibilityAt;
          for (const candidate of candidates) {
            const futureAt = futureEligibilityAt(candidate, nowMs);
            if (futureAt && (!nextEligibilityAt || Date.parse(futureAt) < Date.parse(nextEligibilityAt))) {
              nextEligibilityAt = futureAt;
            }
          }
          const lastRow = pageRows.at(-1);
          const nextState = {
            ...state,
            afterCreatedAt: lastRow?.created_at ?? state.afterCreatedAt,
            afterId: lastRow?.id ?? state.afterId,
            nextEligibilityAt,
            pageCount: state.pageCount + 1,
            scannedRows: state.scannedRows + pageRows.length
          };
          if (pageRows.length < RESEARCH_CANDIDATE_SCAN_PAGE_SIZE) {
            const saved = await complete(nextState, claimedVersion, claimToken);
            if (saved) return { status: 'complete', candidate: null };
            return await resetForMutation(state, claimedVersion, claimToken);
          }
          state = nextState;
        }
        const saved = await release('scanning', state);
        return { status: saved ? 'pending' : 'busy', candidate: null };
      } catch (error) {
        const message = String(error?.message ?? error);
        if (/no such table: rusty_research_scan_cursors|no such table: rusty_research_history_generations/iu.test(message)) {
          discussionCandidateCursorSchemaMissing = true;
          return legacyFallback();
        }
        throw error;
      }
    },
    async getNextDiscussionCandidateWorkUnit({ now, maxAgeHours = 72, limit = 2000, completedWorkUnitKeys = [], recentCommunityHistory = [] } = {}) {
      const nowMs = Date.parse(now ?? '');
      if (!Number.isFinite(nowMs)) throw new TypeError('candidate selection requires a valid timestamp');
      if (!Array.isArray(completedWorkUnitKeys) || completedWorkUnitKeys.length > MAX_COMPLETED_RESEARCH_WORK_UNIT_KEYS ||
          !Array.isArray(recentCommunityHistory) || recentCommunityHistory.length > 10 ||
          recentCommunityHistory.some(value => typeof value !== 'string' || value.length > 80)) {
        throw new TypeError('completed candidate keys and recent community history must be bounded arrays');
      }
      const completedKeysJson = JSON.stringify(completedWorkUnitKeys);
      if (!Number.isInteger(limit) || limit < 1 || limit > 2000) {
        throw new TypeError('candidate selection limit must be between 1 and 2000');
      }
      if (!Number.isFinite(maxAgeHours) || maxAgeHours <= 0 || maxAgeHours > 720) {
        throw new TypeError('candidate selection requires a bounded freshness window');
      }
      const nowIso = new Date(nowMs).toISOString();
      const freshnessCutoffIso = new Date(nowMs - maxAgeHours * 60 * 60_000).toISOString();
      const candidateResult = await prepareAdmitted('research-next-discussion-candidate-work-unit-read',
        freshnessCutoffIso, completedKeysJson, limit, freshnessCutoffIso, INITIAL_DISCUSSION_PROMPT_VERSION,
        nowIso, nowIso, nowIso, recentCommunityHistory.length > 0 ? 12 : 1).all();
      const candidateRows = candidateResult.results ?? [];
      if (!candidateRows.length) return null;
      const lastSeen = new Map();
      recentCommunityHistory.forEach((community, index) => {
        const key = community.trim().replace(/^m\//iu, '').toLowerCase();
        if (key && !lastSeen.has(key)) lastSeen.set(key, index);
      });
      const communityRank = row => {
        const community = typeof row.submolt === 'string'
          ? row.submolt.trim().replace(/^m\//iu, '').toLowerCase() : '';
        return community ? (lastSeen.has(community) ? lastSeen.get(community) : Number.POSITIVE_INFINITY) : null;
      };
      candidateRows.sort((a, b) => {
        const rankA = communityRank(a), rankB = communityRank(b);
        if (rankA !== null && rankB !== null && rankA !== rankB) {
          if (rankA === Number.POSITIVE_INFINITY) return -1;
          if (rankB === Number.POSITIVE_INFINITY) return 1;
          return rankB - rankA;
        }
        return (Number(b.score) || 0) - (Number(a.score) || 0) ||
          (Date.parse(a.first_discovered_at ?? a.created_at ?? '') || 0) -
            (Date.parse(b.first_discovered_at ?? b.created_at ?? '') || 0) ||
          String(a.id).localeCompare(String(b.id));
      });
      const row = candidateRows[0];
      return {
        id: row.id, kind: 'discussion-candidate', score: row.score,
        ...(typeof row.submolt === 'string' && row.submolt.trim() ? { submolt: row.submolt } : {}),
        firstDiscoveredAt: row.first_discovered_at, createdAt: row.created_at,
        status: row.status, lastDraftReason: row.last_draft_reason,
        draftQaAttemptCount: row.draft_qa_attempt_count,
        draftAttemptCount: row.draft_attempt_count,
        draftPromptVersion: row.draft_prompt_version,
        terminalSkip: row.terminal_skip === 1,
        skipUntil: row.skip_until, nextAttemptAt: row.next_attempt_at,
        lastDraftAttemptAt: row.last_draft_attempt_at
      };
    },
    async listDiscussionCandidateWorkUnits({ limit = 2000 } = {}) {
      const bounded = Math.max(0, Math.min(2000, Math.floor(Number(limit) || 0)));
      if (bounded === 0) return [];
      const candidateResult = await prepareAdmitted('research-discussion-candidate-work-units-read', bounded).all();
      const rows = candidateResult.results ?? [];
      return rows.map(row => ({
        id: row.id,
        kind: 'discussion-candidate',
        score: row.score,
        submolt: row.submolt ?? null,
        firstDiscoveredAt: row.first_discovered_at,
        createdAt: row.created_at,
        status: row.status,
        lastDraftReason: row.last_draft_reason,
        draftQaAttemptCount: row.draft_qa_attempt_count,
        draftAttemptCount: row.draft_attempt_count,
        draftPromptVersion: row.draft_prompt_version,
        terminalSkip: row.terminal_skip === 1,
        skipUntil: row.skip_until,
        nextAttemptAt: row.next_attempt_at,
        lastDraftAttemptAt: row.last_draft_attempt_at
      }));
    },
    async completeDiscussionDiscovery({
      heartbeatId, workProfile, createdAt, nextScanAt,
      discussionCandidatesSaved = 0, sourceDiagnostics = [],
      subrequestBudgetSnapshot = null
    } = {}) {
      if (typeof heartbeatId !== 'string' || !heartbeatId.trim() || heartbeatId.length > 128 ||
          /[\u0000-\u001f]/u.test(heartbeatId) ||
          !['a', 'b', 'all'].includes(workProfile) ||
          !Number.isFinite(Date.parse(createdAt)) || !Number.isFinite(Date.parse(nextScanAt)) ||
          !Number.isInteger(discussionCandidatesSaved) || discussionCandidatesSaved < 0 ||
          !Array.isArray(sourceDiagnostics)) {
        throw new TypeError('valid completed discussion discovery details are required');
      }
      if (typeof db.batch !== 'function') {
        throw new TypeError('D1 atomic batch support is required to complete discussion discovery');
      }
      const normalizedHeartbeatId = heartbeatId.trim();
      const sourcePrefix = 'discussion-source:' + normalizedHeartbeatId + ':';
      const sourceUpperBound = sourcePrefix + '\uffff';
      const planId = 'discussion-source-plan:' + normalizedHeartbeatId;
      await assertDiscussionCheckpointCandidateWindow(sourcePrefix, sourceUpperBound);
      const id = 'discussion-discovery-finalized:' + normalizedHeartbeatId;
      if (id.length > 160) throw new RangeError('discussion discovery finalization ID exceeds the D1 record ID limit');
      const value = new Date(nextScanAt).toISOString();
      const updatedAt = clock();
      const record = {
        id,
        kind: 'discussion-discovery-finalized',
        lane: 'owner_other',
        subjectId: normalizedHeartbeatId,
        createdAt: new Date(createdAt).toISOString(),
        updatedAt,
        heartbeatId: normalizedHeartbeatId,
        workProfile,
        discussionCandidatesSaved,
        sourceDiagnostics,
        subrequestBudgetSnapshot
      };
      await batchAdmitted([
        {
          queryId: 'research-finalization-record-upsert',
          values: [
            id, record.kind, record.lane, record.subjectId, record.createdAt,
            updatedAt, JSON.stringify(record)
          ]
        },
        {
          queryId: 'research-finalization-schedule-upsert',
          values: ['discussions', value]
        },
        {
          queryId: 'research-finalization-source-cleanup',
          values: [sourcePrefix, sourceUpperBound]
        },
        {
          queryId: 'research-finalization-plan-cleanup',
          values: ['discussion-discovery-plan', planId]
        }
      ]);
      invalidateRecordCache();
      updateRecordCache(record);
      return record;
    },
    async deleteDiscussionDiscoveryCheckpoints(heartbeatId) {
      if (typeof heartbeatId !== 'string' || !heartbeatId.trim() ||
          heartbeatId.length > 128 || /[\u0000-\u001f]/u.test(heartbeatId)) {
        throw new TypeError('valid discussion discovery heartbeat ID is required');
      }
      const prefix = 'discussion-source:' + heartbeatId.trim() + ':';
      const upperBound = prefix + '\uffff';
      const planId = 'discussion-source-plan:' + heartbeatId.trim();
      await assertDiscussionCheckpointCandidateWindow(prefix, upperBound);
      const sourceResult = await prepareAdmitted(
        'research-finalization-source-cleanup', prefix, upperBound
      ).run();
      const planResult = await prepareAdmitted(
        'research-finalization-plan-cleanup', 'discussion-discovery-plan', planId
      ).run();
      invalidateRecordCache();
      return (sourceResult?.meta?.changes ?? sourceResult?.changes ?? 0) +
        (planResult?.meta?.changes ?? planResult?.changes ?? 0);
    },
    async getResearchRecord(id) {
      if (typeof id !== 'string' || !id.trim() || id.length > 160 || /[\u0000-\u001f]/u.test(id)) {
        throw new TypeError('valid research record ID is required');
      }
      const row = await readResearchRecordById(id);
      return decode(row);
    },
    async createResearchRecordIfAbsent(record) {
      if (!record?.id || !record?.kind || !record?.createdAt) {
        throw new TypeError('research record id, kind and createdAt are required');
      }
      if (typeof record.id !== 'string' || record.id.length > 160 ||
          /[\u0000-\u001f]/u.test(record.id)) {
        throw new TypeError('research record id must be a bounded safe string');
      }
      const updatedAt = clock();
      const saved = { ...record, updatedAt };
      const result = await prepareAdmitted(
        'research-record-create-if-absent',
        record.id, record.kind, record.lane ?? 'owner_other', record.subjectId ?? null,
        record.createdAt, updatedAt, JSON.stringify(saved)
      ).run();
      const created = (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      if (created) updateRecordCache(saved);
      const current = created ? saved : await readResearchRecordById(record.id);
      return Object.freeze({
        created,
        record: created ? saved : decode(current)
      });
    },
    async claimDeferredResearchRecordRetry(record) {
      if (!record?.id || !record?.kind || !record?.createdAt ||
          typeof record.requestHeartbeatId !== 'string' || !record.requestHeartbeatId.trim()) {
        throw new TypeError('a deferred research retry requires a durable record and heartbeat ID');
      }
      if (typeof record.id !== 'string' || record.id.length > 160 ||
          /[\u0000-\u001f]/u.test(record.id)) {
        throw new TypeError('research record id must be a bounded safe string');
      }
      const updatedAt = clock();
      const saved = { ...record, updatedAt };
      const result = await prepareAdmitted(
        'research-deferred-retry-claim',
        updatedAt, JSON.stringify(saved), record.id, record.requestHeartbeatId
      ).run();
      const claimed = (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      const current = claimed ? saved : await readResearchRecordById(record.id);
      const resolved = claimed ? saved : decode(current);
      if (resolved) updateRecordCache(resolved);
      return Object.freeze({ claimed, record: resolved });
    },
    async saveResearchRecord(record) {
      if (!record?.id || !record?.kind || !record?.createdAt) throw new TypeError('research record id, kind and createdAt are required');
      const updatedAt = clock();
      const saved = { ...record, updatedAt };
      await prepareAdmitted('research-record-upsert', record.id, record.kind, record.lane ?? 'owner_other', record.subjectId ?? null, record.createdAt, updatedAt, JSON.stringify(saved)).run();
      // Keep already-loaded bounded research views coherent in memory. Clearing
      // every view after each save forces repeated D1 history reads inside one
      // research cycle; the cache already has isolate-local freshness limits.
      updateRecordCache(saved);
      return saved;
    },
    async claimVoteDecision(record) {
      if (!record?.id || record.kind !== 'vote-decision' || !record.subjectId ||
          !record.createdAt || !['up', 'down'].includes(record.direction) ||
          !['post', 'comment'].includes(record.targetType)) {
        throw new TypeError('valid vote decision record is required');
      }
      const updatedAt = clock();
      const saved = { ...record, status: 'pending', updatedAt };
      const result = await prepareAdmitted(
        'research-vote-decision-claim',
        record.id, 'vote-decision', 'moltbook', record.subjectId, record.createdAt,
        updatedAt, JSON.stringify(saved)
      ).run();
      const claimed = (result?.meta?.changes ?? result?.changes ?? 0) === 1;
      if (claimed) updateRecordCache(saved);
      return claimed;
    },
    async claimResearchRecord(id, expectedUpdatedAt, claimedRecord) {
      if (!id || !expectedUpdatedAt || claimedRecord?.id !== id || claimedRecord?.status !== 'in_progress') {
        throw new TypeError('valid research task claim is required');
      }
      const updatedAt = clock();
      const result = await prepareAdmitted(
        'research-task-claim',
        updatedAt, JSON.stringify({ ...claimedRecord, updatedAt }), id,
        expectedUpdatedAt, 'research-task', claimedRecord.claimedAt
      ).run();
      const changes = result?.meta?.changes ?? result?.changes ?? 0;
      const saved = { ...claimedRecord, updatedAt };
      if (changes === 1) updateRecordCache(saved);
      return changes === 1 ? saved : null;
    },
    async updateClaimedResearchRecord(id, claimToken, updatedRecord) {
      if (!id || !claimToken || updatedRecord?.id !== id) throw new TypeError('valid claimed research task update is required');
      const updatedAt = clock();
      const result = await prepareAdmitted(
        'research-task-update-claimed',
        updatedAt, JSON.stringify({ ...updatedRecord, updatedAt }), id,
        'research-task', claimToken, updatedRecord.updatedAt
      ).run();
      const changes = result?.meta?.changes ?? result?.changes ?? 0;
      const saved = { ...updatedRecord, updatedAt };
      if (changes === 1) updateRecordCache(saved);
      return changes === 1 ? saved : null;
    },
    async listResearchRecords({ kind, lane, limit = 500 } = {}) {
      const bounded = Math.max(0, Math.min(2000, Math.floor(limit)));
      if (bounded === 0) return [];
      const key = JSON.stringify([kind ?? null, lane ?? null]);
      let cached = recordCache.get(key);
      if (!cached || (!cached.complete && cached.limit < bounded)) {
        const fetchLimit = Math.max(bounded, cached?.limit ?? 0);
        let result;
        if (kind && lane) {
          // The deployed kind/created index bounds the source scan. The
          // lane predicate is applied only inside this finite window; if the
          // source kind itself exceeds the ceiling, fail closed rather than
          // silently omit older matching lane records.
          result = await prepareAdmitted(
            'research-records-by-kind-lane-read', kind, lane, fetchLimit
          ).all();
          if (!Array.isArray(result?.results)) {
            throw new Error('d1-bounded-first-result-unavailable');
          }
          const windowRows = result.results;
          const candidateCount = Number(windowRows[0]?.candidate_count ?? 0);
          if (candidateCount > 2000) {
            throw new RangeError('research-record-kind-history-overflow');
          }
          const rows = windowRows.filter(row => typeof row.payload_json === 'string');
          result = rows;
        } else {
          const queryId = kind
            ? 'research-records-by-kind-read'
            : lane ? 'research-records-by-lane-read' : 'research-records-read';
          const values = kind ? [kind, fetchLimit]
            : lane ? [lane, fetchLimit] : [fetchLimit];
          const admitted = await prepareAdmitted(queryId, ...values).all();
          if (!Array.isArray(admitted?.results)) {
            throw new Error('d1-bounded-first-result-unavailable');
          }
          result = admitted.results;
        }
        const records = result.map(decode);
        cached = {
          records, limit: fetchLimit, complete: records.length < fetchLimit,
          kind: kind ?? null, lane: lane ?? null
        };
        recordCache.set(key, cached);
      }
      return cached.records.slice(0, bounded);
    },
    async saveLearningRecord(record) {
      if (!record?.id || !record?.postId || !record?.observedAt || !Number.isFinite(record.score)) throw new TypeError('learning record id, postId, observedAt and score are required');
      await prepareAdmitted('research-learning-record-save', record.id, record.postId, record.observedAt, record.score, JSON.stringify(record)).run();
      return record;
    },
    async listLearningRecords({ limit = 500 } = {}) {
      const bounded = Math.max(0, Math.min(2000, Math.floor(limit)));
      const result = await prepareAdmitted('research-learning-records-read', bounded).all();
      if (!Array.isArray(result?.results)) throw new Error('d1-bounded-first-result-unavailable');
      const rows = result.results;
      return rows.map(decode);
    },
    async setSchedule(name, nextAt) {
      if (!name || !Number.isFinite(Date.parse(nextAt))) throw new TypeError('valid schedule name and nextAt are required');
      const value = new Date(nextAt).toISOString();
      await prepareAdmitted('research-schedule-by-name-update', name, value).run();
      return value;
    },
    async getSchedule(name) {
      const result = await prepareAdmitted('research-schedule-by-name-read', name).all();
      if (!Array.isArray(result?.results)) throw new Error('d1-bounded-first-result-unavailable');
      const row = result.results[0] ?? null;
      return row?.next_at ?? null;
    },
  });
}
