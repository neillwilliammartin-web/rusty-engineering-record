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
    OR (
      COALESCE(json_extract(OLD.payload_json, '$.kind'), '') NOT IN (
        'post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation'
      )
      AND json_extract(NEW.payload_json, '$.kind') IN (
        'post', 'ordinary-comment', 'notification-reply', 'follow-agent', 'thread-participation'
      )
    )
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
