-- Bound recovery lookups for an outstanding D1 usage reservation by owning job.
-- Settled/released history is excluded; the index also supplies the exact newest-first order.
CREATE INDEX IF NOT EXISTS idx_rusty_usage_pending_job_bucket_created
  ON rusty_usage_reservations(job_id, bucket, created_at DESC, id DESC)
  WHERE status IN ('pending', 'unknown');
