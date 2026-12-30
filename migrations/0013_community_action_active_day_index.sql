-- Exclude released attempts from the daily community budget aggregate.
-- The reservation writer enforces amount=1 and the daily 3-follow / 50-comment
-- caps atomically, so active rows have a strict per-day upper bound.
CREATE INDEX IF NOT EXISTS idx_rusty_community_active_day_bucket_status
  ON rusty_community_action_reservations(day_utc,bucket,status)
  WHERE status IN ('settled','pending','uncertain');
