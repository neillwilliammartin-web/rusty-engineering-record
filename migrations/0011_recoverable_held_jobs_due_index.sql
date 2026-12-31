-- Support the bounded held-job recovery selector used by the heartbeat.
-- Keep the index partial so only held jobs add write amplification.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_held_jobs_due
  ON rusty_runtime_records(
    record_type,
    state,
    priority,
    COALESCE(scheduled_at, created_at),
    record_id
  )
  WHERE record_type = 'job' AND state = 'held';
