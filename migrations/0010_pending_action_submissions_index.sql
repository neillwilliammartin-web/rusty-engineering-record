-- Bound the pending public-action scan to the exact states selected by
-- listPendingPublicActionSubmissions. The partial index also preserves the
-- created_at/record_id order used by the bounded LIMIT 2000 query.
CREATE INDEX IF NOT EXISTS idx_rusty_runtime_pending_action_submissions
  ON rusty_runtime_records(created_at ASC, record_id ASC)
  WHERE record_type = 'action_submission'
    AND state IN ('prepared', 'started', 'receipt-saved');
