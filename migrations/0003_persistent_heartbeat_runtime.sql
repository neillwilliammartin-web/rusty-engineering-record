-- Complete durable store for the Rusty heartbeat. Public actions remain intents
-- until confirmed; unknown outcomes retain their resource reservation.
CREATE TABLE IF NOT EXISTS rusty_runtime_records (
  record_type TEXT NOT NULL,
  record_id TEXT NOT NULL,
  idempotency_key TEXT,
  parent_id TEXT,
  secondary_key TEXT,
  tertiary_key TEXT,
  attempt_number INTEGER,
  state TEXT,
  priority INTEGER,
  scheduled_at TEXT,
  next_attempt_at TEXT,
  day_utc TEXT,
  bucket TEXT,
  amount REAL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  PRIMARY KEY (record_type, record_id)
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_rusty_runtime_idempotency
  ON rusty_runtime_records(record_type, idempotency_key)
  WHERE idempotency_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_rusty_runtime_secondary
  ON rusty_runtime_records(record_type, secondary_key)
  WHERE secondary_key IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_rusty_runtime_tertiary
  ON rusty_runtime_records(record_type, tertiary_key)
  WHERE tertiary_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_jobs_due
  ON rusty_runtime_records(record_type, state, priority, scheduled_at, next_attempt_at)
  WHERE record_type = 'job';
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_parent
  ON rusty_runtime_records(record_type, parent_id, attempt_number);
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_day_bucket
  ON rusty_runtime_records(record_type, day_utc, bucket, state);

CREATE TABLE IF NOT EXISTS rusty_usage_reservations (
  id TEXT PRIMARY KEY,
  bucket TEXT NOT NULL,
  chain_json TEXT NOT NULL,
  estimate REAL NOT NULL CHECK (estimate > 0),
  actual REAL,
  job_id TEXT NOT NULL,
  day_utc TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'unknown', 'settled', 'released')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  usage_source TEXT CHECK (usage_source IS NULL OR usage_source IN ('measured', 'estimated'))
);
CREATE INDEX IF NOT EXISTS idx_rusty_usage_day_bucket_status
  ON rusty_usage_reservations(day_utc, bucket, status);
CREATE INDEX IF NOT EXISTS idx_rusty_usage_day_status
  ON rusty_usage_reservations(day_utc, status);
