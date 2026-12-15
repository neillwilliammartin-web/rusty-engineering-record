-- Bound the hot read paths used by the live heartbeat and research loop.
-- These indexes prevent small LIMIT queries from scanning the full history tables.
CREATE INDEX IF NOT EXISTS idx_rusty_research_created_id
  ON rusty_research_records(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_rusty_research_kind_created_id
  ON rusty_research_records(kind, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_rusty_research_updated_kind
  ON rusty_research_records(updated_at DESC, kind);

CREATE INDEX IF NOT EXISTS idx_rusty_runtime_created_type
  ON rusty_runtime_records(created_at DESC, record_type);
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_type_created_id
  ON rusty_runtime_records(record_type, created_at DESC, record_id DESC);
-- State is deliberately in the partial predicate, not the leading key:
-- listOpenJobs spans queued + deferred together and orders globally by priority/due time.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_job_open_due
  ON rusty_runtime_records(
    record_type, priority ASC, COALESCE(scheduled_at, created_at) ASC, record_id ASC
  )
  WHERE record_type = 'job' AND state IN ('queued', 'deferred');
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_action_intent_kind_created
  ON rusty_runtime_records(
    json_extract(payload_json, '$.intent.kind'), created_at DESC, record_id DESC
  )
  WHERE record_type = 'action_intent';
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_heartbeat_id_created
  ON rusty_runtime_records(
    json_extract(payload_json, '$.heartbeatId'), created_at DESC
  )
  WHERE record_type = 'heartbeat_event';
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_record_id_type
  ON rusty_runtime_records(record_id, record_type);
