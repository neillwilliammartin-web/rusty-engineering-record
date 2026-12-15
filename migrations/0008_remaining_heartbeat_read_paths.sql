-- Cover the remaining heartbeat hot paths that were still scanning history.
-- This migration is separate from Worker deployment and must be applied only
-- after the next UTC D1 daily-read reset, with a single controlled migration.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_heartbeat_parent_created
  ON rusty_runtime_records(parent_id, created_at ASC, record_id ASC)
  WHERE record_type = 'heartbeat_event';

CREATE INDEX IF NOT EXISTS idx_rusty_runtime_action_parent_created
  ON rusty_runtime_records(parent_id, created_at ASC, record_id ASC)
  WHERE record_type = 'action_intent';

CREATE INDEX IF NOT EXISTS idx_rusty_runtime_jobs_state_created
  ON rusty_runtime_records(record_type, state, created_at ASC, record_id ASC)
  WHERE record_type = 'job' AND state = 'running';

CREATE INDEX IF NOT EXISTS idx_rusty_runtime_pending_notifications
  ON rusty_runtime_records(record_type, state, created_at ASC, record_id ASC)
  WHERE record_type = 'notification' AND state = 'pending';

CREATE INDEX IF NOT EXISTS idx_rusty_runtime_notification_retry_cursor
  ON rusty_runtime_records(record_type, updated_at ASC, record_id ASC)
  WHERE record_type = 'notification_comment_page_cursor'
    AND json_extract(payload_json, '$.retry') = 1;

CREATE INDEX IF NOT EXISTS idx_rusty_usage_pending_created
  ON rusty_usage_reservations(created_at ASC, id ASC)
  WHERE status IN ('pending', 'unknown');

CREATE INDEX IF NOT EXISTS idx_rusty_community_pending_created
  ON rusty_community_action_reservations(created_at ASC, idempotency_key ASC)
  WHERE status IN ('pending', 'uncertain');

-- Budget reservations are checked by UTC day before every new reservation.
-- These indexes prevent the guard from rescanning all historical reservations.
CREATE INDEX IF NOT EXISTS idx_rusty_usage_day_status
  ON rusty_usage_reservations(day_utc, status);

CREATE INDEX IF NOT EXISTS idx_rusty_usage_day_bucket_status
  ON rusty_usage_reservations(day_utc, bucket, status);

CREATE INDEX IF NOT EXISTS idx_rusty_community_day_bucket_status
  ON rusty_community_action_reservations(day_utc, bucket, status);
