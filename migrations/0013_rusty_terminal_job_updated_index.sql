-- Bound terminal-job stale-recovery candidates by their update time.
-- The partial index excludes all non-terminal jobs and supports the exact
-- updated_at range and deterministic newest-first ordering used by recovery.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_terminal_jobs_updated
  ON rusty_runtime_records(updated_at DESC, record_id DESC)
  WHERE record_type = 'job' AND state IN ('held', 'completed', 'failed');
