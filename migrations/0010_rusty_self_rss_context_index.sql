-- Bound the high-selectivity Rusty-owned RSS history lookup used for writing context.
-- Keep this index partial: only records queried by kind='rss-item' and lane='rusty_self'
-- are stored, and the exact literal query is pinned to this index in the repository.
CREATE INDEX IF NOT EXISTS idx_rusty_research_rss_self_created
  ON rusty_research_records(created_at DESC, id DESC)
  WHERE kind = 'rss-item' AND lane = 'rusty_self';
