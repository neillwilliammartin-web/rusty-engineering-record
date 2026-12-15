CREATE TABLE IF NOT EXISTS rusty_research_records (
  id TEXT PRIMARY KEY,
  kind TEXT NOT NULL,
  lane TEXT NOT NULL,
  subject_id TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  payload_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rusty_research_kind_created ON rusty_research_records(kind, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rusty_research_lane_created ON rusty_research_records(lane, created_at DESC);
CREATE TABLE IF NOT EXISTS rusty_learning_records (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL UNIQUE,
  observed_at TEXT NOT NULL,
  score REAL NOT NULL,
  payload_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rusty_learning_observed ON rusty_learning_records(observed_at DESC);
CREATE TABLE IF NOT EXISTS rusty_research_schedules (
  name TEXT PRIMARY KEY,
  next_at TEXT NOT NULL
);
