-- Bound daily post-slot reads to the requested date and preserve scheduled order.
CREATE INDEX IF NOT EXISTS idx_rusty_post_slots_day_schedule
  ON rusty_runtime_records(day_utc, scheduled_at, record_id)
  WHERE record_type = 'post_slot';
