-- Bound the hot read paths used by the live heartbeat and research loop.
-- These indexes prevent small LIMIT queries from scanning the full history tables.
CREATE INDEX IF NOT EXISTS idx_rusty_research_created_id
  ON rusty_research_records(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS idx_rusty_research_kind_created_id
  ON rusty_research_records(kind, created_at DESC, id DESC);
-- The new index extends the old (kind, created_at) prefix with the stable ID
-- tie-breaker, so the older index is redundant and would add write cost.
DROP INDEX IF EXISTS idx_rusty_research_kind_created;
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_type_created_id
  ON rusty_runtime_records(record_type, created_at DESC, record_id DESC);
-- The heartbeat queue orders every job by priority and due time, including
-- held recovery work. A state-partial index cannot serve its OR/recovery query.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_jobs_priority_due
  ON rusty_runtime_records(
    record_type, priority ASC, COALESCE(scheduled_at, created_at) ASC, record_id ASC
  )
  WHERE record_type = 'job';
-- Public-action history uses the record_type/created_at index for ordered limited reads;
-- the allowed-kind predicate is intentionally evaluated in the same bounded SQL query.
