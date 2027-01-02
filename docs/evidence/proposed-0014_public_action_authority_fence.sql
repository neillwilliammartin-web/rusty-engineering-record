-- One-way public-action authority fence schema and dormant enforcement triggers.
-- Installing this migration does NOT activate the fence: the singleton row is
-- deliberately absent. Activation is a separate cutover operation after the
-- old Worker/Workflow drain and pre-fence started-send reconciliation are proven.

CREATE TABLE IF NOT EXISTS rusty_public_action_authority_fence (
  fence_id INTEGER PRIMARY KEY CHECK (fence_id = 1),
  generation TEXT NOT NULL CHECK (length(trim(generation)) > 0),
  activated_at TEXT NOT NULL
);

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_block_submission_insert
BEFORE INSERT ON rusty_runtime_records
WHEN NEW.record_type = 'action_submission'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-authority-fenced');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_block_submission_start
BEFORE UPDATE OF record_type, state ON rusty_runtime_records
WHEN EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
  AND NEW.record_type = 'action_submission'
  AND (
    OLD.record_type <> 'action_submission'
    OR (OLD.state IS NOT 'started' AND NEW.state = 'started')
  )
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-authority-fenced');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_preserve_submission_evidence
BEFORE DELETE ON rusty_runtime_records
WHEN OLD.record_type = 'action_submission'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-evidence-protected');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_preserve_submission_identity
BEFORE UPDATE OF record_type ON rusty_runtime_records
WHEN OLD.record_type = 'action_submission'
  AND NEW.record_type <> 'action_submission'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-identity-protected');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_restrict_existing_submission_updates
BEFORE UPDATE ON rusty_runtime_records
WHEN OLD.record_type = 'action_submission'
  AND NEW.record_type = 'action_submission'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
  AND NOT (OLD.state = 'prepared' AND NEW.state = 'started')
  AND (
    NOT (
      (OLD.state = 'started' AND NEW.state IN ('receipt-saved', 'readback-saved'))
      OR (OLD.state = 'receipt-saved' AND NEW.state = 'readback-saved')
      OR (OLD.state = 'prepared' AND NEW.state = 'readback-saved')
    )
    OR NEW.record_id IS NOT OLD.record_id
    OR NEW.idempotency_key IS NOT OLD.idempotency_key
    OR NEW.parent_id IS NOT OLD.parent_id
    OR NEW.secondary_key IS NOT OLD.secondary_key
    OR NEW.tertiary_key IS NOT OLD.tertiary_key
    OR NEW.attempt_number IS NOT OLD.attempt_number
    OR NEW.priority IS NOT OLD.priority
    OR NEW.scheduled_at IS NOT OLD.scheduled_at
    OR NEW.next_attempt_at IS NOT OLD.next_attempt_at
    OR NEW.day_utc IS NOT OLD.day_utc
    OR NEW.bucket IS NOT OLD.bucket
    OR NEW.amount IS NOT OLD.amount
    OR NEW.created_at IS NOT OLD.created_at
    OR json_valid(OLD.payload_json) <> 1
    OR json_valid(NEW.payload_json) <> 1
    OR (
      NEW.state = 'receipt-saved'
      AND (
        json_type(NEW.payload_json, '$.receipt') IS NOT 'object'
        OR json_extract(NEW.payload_json, '$.receiptSavedAt') IS NULL
      )
    )
    OR (
      NEW.state = 'readback-saved'
      AND (
        json_extract(NEW.payload_json, '$.completedAt') IS NULL
        OR json_extract(NEW.payload_json, '$.resolutionState') NOT IN ('visible', 'not-visible')
        OR NOT EXISTS (
          SELECT 1 FROM rusty_runtime_records AS outcome
          WHERE outcome.record_type = 'action_outcome'
            AND outcome.record_id = NEW.record_id
            AND json_extract(outcome.payload_json, '$.resolution.state') =
                json_extract(NEW.payload_json, '$.resolutionState')
            AND (
              OLD.state <> 'prepared'
              OR json_extract(outcome.payload_json, '$.transportOutcome') IN ('not-sent', 'disabled')
            )
        )
      )
    )
    OR json_remove(OLD.payload_json,
         '$.state', '$.receipt', '$.receiptSavedAt', '$.resolutionState', '$.completedAt')
       IS NOT
       json_remove(NEW.payload_json,
         '$.state', '$.receipt', '$.receiptSavedAt', '$.resolutionState', '$.completedAt')
  )
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-submission-transition-protected');
END;



-- An outcome is not independent send authority. After activation it may be
-- created only for a pre-fence submission marker, and an existing outcome
-- cannot be replaced through INSERT OR REPLACE / UPSERT.
CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_authorise_action_outcome_insert
BEFORE INSERT ON rusty_runtime_records
WHEN NEW.record_type = 'action_outcome'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
  AND (
    EXISTS (
      SELECT 1 FROM rusty_runtime_records AS existing
      WHERE existing.record_type = 'action_outcome'
        AND existing.record_id = NEW.record_id
    )
    OR json_valid(NEW.payload_json) <> 1
    OR json_type(NEW.payload_json) IS NOT 'object'
    OR json_type(NEW.payload_json, '$._history') IS NOT 'array'
    OR json_array_length(NEW.payload_json, '$._history') <> 1
    OR json_extract(NEW.payload_json, '$._history[0].sequence') IS NOT 1
    OR json_extract(NEW.payload_json, '$._history[0].recordedAt') IS NULL
    OR NOT EXISTS (
      SELECT 1 FROM rusty_runtime_records AS submission
      WHERE submission.record_type = 'action_submission'
        AND submission.record_id = NEW.record_id
        AND (
          submission.state IN ('started', 'receipt-saved')
          OR (
            submission.state = 'prepared'
            AND json_extract(NEW.payload_json, '$.transportOutcome') IN ('not-sent', 'disabled')
            AND json_extract(NEW.payload_json, '$.resolution.state') = 'not-visible'
          )
        )
    )
    OR EXISTS (
      SELECT 1 FROM json_each(NEW.payload_json) AS current
      WHERE current.key <> '_history'
        AND NOT EXISTS (
          SELECT 1
          FROM json_each(NEW.payload_json, '$._history[0]') AS latest
          WHERE latest.key = current.key
            AND latest.value IS current.value
        )
    )
    OR EXISTS (
      SELECT 1
      FROM json_each(NEW.payload_json, '$._history[0]') AS latest
      WHERE NOT EXISTS (
        SELECT 1 FROM json_each(NEW.payload_json) AS current
        WHERE current.key <> '_history'
          AND current.key = latest.key
          AND current.value IS latest.value
      )
    )
  )
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-outcome-not-authorised');
END;

-- Outcome history may only grow by one exact append, preserving every
-- previously recorded entry. The current top-level outcome must equal the
-- appended final history entry. This prevents rewriting a previous accepted
-- or uncertain transport as not-sent to unlock a prepared no-send closure.
CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_preserve_action_outcome_history
BEFORE UPDATE ON rusty_runtime_records
WHEN OLD.record_type = 'action_outcome'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
  AND (
    NEW.record_type IS NOT OLD.record_type
    OR NEW.record_id IS NOT OLD.record_id
    OR NEW.idempotency_key IS NOT OLD.idempotency_key
    OR NEW.parent_id IS NOT OLD.parent_id
    OR NEW.secondary_key IS NOT OLD.secondary_key
    OR NEW.tertiary_key IS NOT OLD.tertiary_key
    OR NEW.attempt_number IS NOT OLD.attempt_number
    OR NEW.state IS NOT OLD.state
    OR NEW.priority IS NOT OLD.priority
    OR NEW.scheduled_at IS NOT OLD.scheduled_at
    OR NEW.next_attempt_at IS NOT OLD.next_attempt_at
    OR NEW.day_utc IS NOT OLD.day_utc
    OR NEW.bucket IS NOT OLD.bucket
    OR NEW.amount IS NOT OLD.amount
    OR NEW.created_at IS NOT OLD.created_at
    OR json_valid(OLD.payload_json) <> 1
    OR json_valid(NEW.payload_json) <> 1
    OR json_type(OLD.payload_json, '$._history') IS NOT 'array'
    OR json_type(NEW.payload_json, '$._history') IS NOT 'array'
    OR json_array_length(NEW.payload_json, '$._history') <>
       json_array_length(OLD.payload_json, '$._history') + 1
    OR json_extract(NEW.payload_json, '$._history[' ||
       (json_array_length(NEW.payload_json, '$._history') - 1) || '].sequence') IS NOT
       (json_array_length(OLD.payload_json, '$._history') + 1)
    OR json_extract(NEW.payload_json, '$._history[' ||
       (json_array_length(NEW.payload_json, '$._history') - 1) || '].recordedAt') IS NULL
    OR EXISTS (
      SELECT 1
      FROM json_each(OLD.payload_json, '$._history') AS previous
      WHERE json_extract(NEW.payload_json, '$._history[' || previous.key || ']') IS NOT previous.value
    )
    OR EXISTS (
      SELECT 1 FROM json_each(NEW.payload_json) AS current
      WHERE current.key <> '_history'
        AND NOT EXISTS (
          SELECT 1
          FROM json_each(NEW.payload_json, '$._history[' ||
            (json_array_length(NEW.payload_json, '$._history') - 1) || ']') AS latest
          WHERE latest.key = current.key
            AND latest.value IS current.value
        )
    )
    OR EXISTS (
      SELECT 1
      FROM json_each(NEW.payload_json, '$._history[' ||
        (json_array_length(NEW.payload_json, '$._history') - 1) || ']') AS latest
      WHERE NOT EXISTS (
        SELECT 1 FROM json_each(NEW.payload_json) AS current
        WHERE current.key <> '_history'
          AND current.key = latest.key
          AND current.value IS latest.value
      )
    )
    OR NOT EXISTS (
      SELECT 1 FROM rusty_runtime_records AS submission
      WHERE submission.record_type = 'action_submission'
        AND submission.record_id = OLD.record_id
        AND (
          submission.state IN ('started', 'receipt-saved')
          OR (
            submission.state = 'prepared'
            AND json_extract(NEW.payload_json, '$.transportOutcome') IN ('not-sent', 'disabled')
            AND json_extract(NEW.payload_json, '$.resolution.state') = 'not-visible'
          )
          OR (
            submission.state = 'readback-saved'
            AND json_extract(submission.payload_json, '$.resolutionState') =
                json_extract(NEW.payload_json, '$.resolution.state')
          )
        )
    )
  )
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-outcome-history-protected');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_preserve_action_outcome
BEFORE DELETE ON rusty_runtime_records
WHEN OLD.record_type = 'action_outcome'
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-outcome-protected');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_reject_replacement
BEFORE INSERT ON rusty_public_action_authority_fence
WHEN EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-fence-already-activated');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_immutable_update
BEFORE UPDATE ON rusty_public_action_authority_fence
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-fence-immutable');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_immutable_delete
BEFORE DELETE ON rusty_public_action_authority_fence
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-fence-immutable');
END;

-- After activation, no D1-backed public-action job may newly enter running,
-- regardless of whether an old sender uses submission markers. This closes the
-- direct legacy path for posts, ordinary comments, notification replies, follows
-- and thread participation. Jobs already running before activation may persist
-- same-state recovery progress; all such instances/sends must be drained or
-- quarantined before activation because this trigger cannot cancel an in-flight POST.
CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_block_public_action_insert
BEFORE INSERT ON rusty_runtime_records
WHEN NEW.record_type = 'job'
  AND NEW.state = 'running'
  AND json_extract(NEW.payload_json, '$.kind') IN (
    'post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation'
  )
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-authority-fenced-public-action');
END;

CREATE TRIGGER IF NOT EXISTS rusty_public_action_fence_block_public_action_start
BEFORE UPDATE OF record_type, state, payload_json ON rusty_runtime_records
WHEN NEW.record_type = 'job'
  AND (
    OLD.record_type IS NOT 'job'
    OR OLD.state IS NOT 'running'
    OR json_extract(OLD.payload_json, '$.kind') IS NOT json_extract(NEW.payload_json, '$.kind')
  )
  AND NEW.state = 'running'
  AND (
    json_extract(OLD.payload_json, '$.kind') IN (
      'post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation'
    )
    OR json_extract(NEW.payload_json, '$.kind') IN (
      'post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation'
    )
  )
  AND EXISTS (SELECT 1 FROM rusty_public_action_authority_fence WHERE fence_id = 1)
BEGIN
  SELECT RAISE(ABORT, 'rusty-public-action-authority-fenced-public-action');
END;
