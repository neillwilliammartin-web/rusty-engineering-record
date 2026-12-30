-- Keep all bounded research-history listing shapes on an ordered index.
-- kind-only calls use the existing kind/created/id index; kind+lane calls use
-- the more selective composite below; unfiltered calls use created/id.
CREATE INDEX IF NOT EXISTS idx_rusty_research_kind_lane_created_id
  ON rusty_research_records(kind, lane, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_rusty_research_created_id
  ON rusty_research_records(created_at DESC, id DESC);

-- The new index extends the observed_at prefix with the stable ID tie-breaker,
-- so the older single-column index is redundant and would add write cost.
CREATE INDEX IF NOT EXISTS idx_rusty_learning_observed_id
  ON rusty_learning_records(observed_at DESC, id DESC);
DROP INDEX IF EXISTS idx_rusty_learning_observed;
