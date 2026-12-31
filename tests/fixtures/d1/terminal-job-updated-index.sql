-- Test-only mirror of production migration 0013.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_terminal_jobs_updated
  ON rusty_runtime_records(updated_at DESC, record_id DESC)
  WHERE record_type = 'job'
    AND state IN ('held', 'completed', 'failed');
