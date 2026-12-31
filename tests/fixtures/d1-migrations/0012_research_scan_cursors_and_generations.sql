-- Composite tie-breaker indexes keep bounded history reads in index order.
-- Replace their shorter prefix indexes to avoid retaining redundant write/storage cost.
DROP INDEX IF EXISTS idx_rusty_research_lane_created;
CREATE INDEX IF NOT EXISTS idx_rusty_research_lane_created_id
  ON rusty_research_records(lane, created_at DESC, id DESC);
DROP INDEX IF EXISTS idx_rusty_learning_observed;
CREATE INDEX IF NOT EXISTS idx_rusty_learning_observed_id
  ON rusty_learning_records(observed_at DESC, id DESC);

-- Durable, bounded paging for joined-conversation and Profile B discussion-candidate selection.
-- Mutation generations cover every insert/update/delete to blocker/history records,
-- including writes made outside the research repository.
CREATE TABLE IF NOT EXISTS rusty_research_scan_cursors (
  cursor_id TEXT PRIMARY KEY,
  scan_type TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 0 CHECK (version >= 0),
  status TEXT NOT NULL CHECK (status IN ('scanning', 'complete', 'deferred')),
  claim_token TEXT,
  claim_expires_at TEXT,
  state_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rusty_research_history_generations (
  kind TEXT PRIMARY KEY,
  generation INTEGER NOT NULL CHECK (generation >= 0)
);

INSERT OR IGNORE INTO rusty_research_history_generations (kind, generation) VALUES
  ('joined-discussion', 0),
  ('joined-conversation', 0),
  ('muted-discussion', 0),
  ('discussion-candidate', 0);

CREATE TRIGGER IF NOT EXISTS rusty_research_history_generation_insert
AFTER INSERT ON rusty_research_records
WHEN NEW.kind IN ('joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate')
BEGIN
  INSERT INTO rusty_research_history_generations (kind, generation)
  VALUES (NEW.kind, 1)
  ON CONFLICT(kind) DO UPDATE SET generation = generation + 1;
END;

CREATE TRIGGER IF NOT EXISTS rusty_research_history_generation_update_same_kind
AFTER UPDATE ON rusty_research_records
WHEN NEW.kind = OLD.kind
  AND NEW.kind IN ('joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate')
BEGIN
  INSERT INTO rusty_research_history_generations (kind, generation)
  VALUES (NEW.kind, 1)
  ON CONFLICT(kind) DO UPDATE SET generation = generation + 1;
END;

CREATE TRIGGER IF NOT EXISTS rusty_research_history_generation_update_kind_change
AFTER UPDATE ON rusty_research_records
WHEN NEW.kind IS NOT OLD.kind
BEGIN
  INSERT INTO rusty_research_history_generations (kind, generation)
  SELECT OLD.kind, 1
  WHERE OLD.kind IN ('joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate')
  ON CONFLICT(kind) DO UPDATE SET generation = generation + 1;

  INSERT INTO rusty_research_history_generations (kind, generation)
  SELECT NEW.kind, 1
  WHERE NEW.kind IN ('joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate')
  ON CONFLICT(kind) DO UPDATE SET generation = generation + 1;
END;

CREATE TRIGGER IF NOT EXISTS rusty_research_history_generation_delete
AFTER DELETE ON rusty_research_records
WHEN OLD.kind IN ('joined-discussion', 'joined-conversation', 'muted-discussion', 'discussion-candidate')
BEGIN
  INSERT INTO rusty_research_history_generations (kind, generation)
  VALUES (OLD.kind, 1)
  ON CONFLICT(kind) DO UPDATE SET generation = generation + 1;
END;
