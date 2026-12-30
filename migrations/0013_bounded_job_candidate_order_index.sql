-- Keep the heartbeat's open/due job candidate set on a finite ordered partial index.
-- The matching reader applies a MAX+1 sentinel before filtering candidate rows.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_job_candidates_order
  ON rusty_runtime_records(
    priority ASC,
    COALESCE(scheduled_at, created_at) ASC,
    record_id ASC
  )
  WHERE record_type = 'job'
    AND (
      state IN ('queued', 'deferred', 'running', 'held')
      OR (
        state = 'completed'
        AND json_extract(payload_json, '$.kind') = 'thread-participation'
      )
    );
