-- Durable daily caps for selective follows and ordinary discussion comments.
-- A single conditional INSERT reserves capacity atomically in SQLite/D1.
CREATE TABLE IF NOT EXISTS rusty_community_action_reservations (
  idempotency_key TEXT PRIMARY KEY,
  day_utc TEXT NOT NULL,
  bucket TEXT NOT NULL CHECK (bucket IN ('follow', 'ordinary_comment')),
  action_type TEXT NOT NULL CHECK (action_type IN ('follow-agent', 'thread-participation')),
  amount INTEGER NOT NULL DEFAULT 1 CHECK (amount = 1),
  status TEXT NOT NULL CHECK (status IN ('pending', 'uncertain', 'settled', 'released')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  settled_at TEXT,
  CHECK ((action_type = 'follow-agent' AND bucket = 'follow') OR
         (action_type = 'thread-participation' AND bucket = 'ordinary_comment'))
);
CREATE INDEX IF NOT EXISTS idx_rusty_community_budget_day_bucket_status
  ON rusty_community_action_reservations(day_utc, bucket, status);
