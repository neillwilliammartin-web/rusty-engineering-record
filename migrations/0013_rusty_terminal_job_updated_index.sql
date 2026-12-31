-- Index terminal jobs by their state-transition timestamp so stale-run
-- recovery can inspect only rows updated during the expired heartbeat.
-- This is deliberately partial: queued/running jobs are served by their
-- existing state-specific paths.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_terminal_jobs_updated
  ON rusty_runtime_records(updated_at DESC, record_id DESC)
  WHERE record_type = 'job'
    AND state IN ('held', 'completed', 'failed');
