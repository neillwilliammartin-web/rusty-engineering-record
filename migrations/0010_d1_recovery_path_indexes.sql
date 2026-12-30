-- Narrow the two remaining recovery scans that still used only the broad
-- record_type index. These partial indexes cover the exact states consumed by
-- the held-job recovery and pending public-action submission paths.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_held_jobs_due
  ON rusty_runtime_records(
    record_type, state, priority ASC,
    COALESCE(scheduled_at, created_at) ASC, record_id ASC
  )
  WHERE record_type = 'job' AND state = 'held';

CREATE INDEX IF NOT EXISTS idx_rusty_runtime_pending_action_submissions
  ON rusty_runtime_records(record_type, state, created_at ASC, record_id ASC)
  WHERE record_type = 'action_submission'
    AND state IN ('prepared', 'started', 'receipt-saved');
