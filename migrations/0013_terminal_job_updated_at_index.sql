-- Bound stale recovery to terminal jobs updated during the expired heartbeat.
-- The partial index keeps completed/held/failed history out of unrelated job paths.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_terminal_jobs_updated
  ON rusty_runtime_records(updated_at ASC, record_id ASC)
  WHERE record_type = 'job'
    AND state IN ('held', 'completed', 'failed');
