CREATE TABLE "d1_migrations"(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT UNIQUE,applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL);

CREATE TABLE rusty_community_action_reservations (
  idempotency_key TEXT PRIMARY KEY, day_utc TEXT NOT NULL,
  bucket TEXT NOT NULL CHECK (bucket IN ('follow', 'ordinary_comment')),
  action_type TEXT NOT NULL CHECK (action_type IN ('follow-agent', 'thread-participation')),
  amount INTEGER NOT NULL DEFAULT 1 CHECK (amount = 1),
  status TEXT NOT NULL CHECK (status IN ('pending', 'uncertain', 'settled', 'released')),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, settled_at TEXT,
  CHECK ((action_type = 'follow-agent' AND bucket = 'follow') OR
         (action_type = 'thread-participation' AND bucket = 'ordinary_comment'))
);

CREATE TABLE rusty_learning_records (
  id TEXT PRIMARY KEY, post_id TEXT NOT NULL UNIQUE, observed_at TEXT NOT NULL,
  score REAL NOT NULL, payload_json TEXT NOT NULL
);

CREATE TABLE rusty_research_records (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, lane TEXT NOT NULL, subject_id TEXT,
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL, payload_json TEXT NOT NULL
);

CREATE TABLE rusty_research_schedules (name TEXT PRIMARY KEY, next_at TEXT NOT NULL);

CREATE TABLE rusty_runtime_records (
  record_type TEXT NOT NULL, record_id TEXT NOT NULL, idempotency_key TEXT,
  parent_id TEXT, secondary_key TEXT, tertiary_key TEXT, attempt_number INTEGER,
  state TEXT, priority INTEGER, scheduled_at TEXT, next_attempt_at TEXT,
  day_utc TEXT, bucket TEXT, amount REAL, created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL, payload_json TEXT NOT NULL,
  PRIMARY KEY (record_type, record_id)
);

CREATE TABLE rusty_usage_reservations (
  id TEXT PRIMARY KEY, bucket TEXT NOT NULL, chain_json TEXT NOT NULL,
  estimate REAL NOT NULL CHECK (estimate > 0), actual REAL, job_id TEXT NOT NULL,
  day_utc TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'unknown', 'settled', 'released')),
  created_at TEXT NOT NULL, updated_at TEXT NOT NULL
, usage_source TEXT CHECK (usage_source IS NULL OR usage_source IN ('measured', 'estimated')));

CREATE TABLE temp_stage88_worker_bundle (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage89_worker_bundle (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage90_worker_bundle (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage91_worker_bundle (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage92_worker_bundle (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage93_gzip_chunks (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage93_worker_bundle (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE TABLE temp_stage94_gzip_chunks (part_index INTEGER PRIMARY KEY, data TEXT NOT NULL);

CREATE INDEX idx_rusty_community_budget_day_bucket_status
  ON rusty_community_action_reservations(day_utc, bucket, status);

CREATE INDEX idx_rusty_learning_observed ON rusty_learning_records(observed_at DESC);

CREATE INDEX idx_rusty_post_slots_day_schedule ON rusty_runtime_records(day_utc, scheduled_at, record_id) WHERE record_type = 'post_slot';

CREATE INDEX idx_rusty_research_kind_created ON rusty_research_records(kind, created_at DESC);

CREATE INDEX idx_rusty_research_lane_created ON rusty_research_records(lane, created_at DESC);

CREATE INDEX idx_rusty_runtime_day_bucket
 ON rusty_runtime_records(record_type, day_utc, bucket, state);

CREATE UNIQUE INDEX idx_rusty_runtime_idempotency
 ON rusty_runtime_records(record_type, idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE INDEX idx_rusty_runtime_jobs_due
 ON rusty_runtime_records(record_type, state, priority, scheduled_at, next_attempt_at)
 WHERE record_type = 'job';

CREATE INDEX idx_rusty_runtime_parent
 ON rusty_runtime_records(record_type, parent_id, attempt_number);

CREATE UNIQUE INDEX idx_rusty_runtime_secondary
 ON rusty_runtime_records(record_type, secondary_key) WHERE secondary_key IS NOT NULL;

CREATE UNIQUE INDEX idx_rusty_runtime_tertiary
 ON rusty_runtime_records(record_type, tertiary_key) WHERE tertiary_key IS NOT NULL;

CREATE INDEX idx_rusty_usage_day_bucket_status
 ON rusty_usage_reservations(day_utc, bucket, status);

CREATE INDEX idx_rusty_usage_day_status
 ON rusty_usage_reservations(day_utc, status);
