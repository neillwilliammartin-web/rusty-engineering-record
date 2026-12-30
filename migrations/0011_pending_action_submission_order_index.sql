-- Keep the pending public-action recovery scan ordered by created_at while
-- excluding completed submissions from the index entirely.
DROP INDEX IF EXISTS idx_rusty_runtime_pending_action_submissions;
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_pending_action_submissions
  ON rusty_runtime_records(record_type, created_at ASC, record_id ASC)
  WHERE record_type = 'action_submission'
    AND state IN ('prepared', 'started', 'receipt-saved');
