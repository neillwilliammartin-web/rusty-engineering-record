# Research learning-record read admission — pre-change record

**Recorded:** 2026-12-30T14:56:08.619Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Existing behaviour reviewed

- `listLearningRecords` reads `payload_json` from `rusty_learning_records`, ordered by `observed_at DESC, id DESC`, with a caller-derived LIMIT clamped to 0–2,000.
- The deployed schema in `migrations/0001_research_history.sql` defines `id` as the primary key, `post_id` as unique, and the `idx_rusty_learning_observed(observed_at DESC)` index.
- The repository currently uses the generic `all(sql, ...values)` helper for this read, so the SQL is not admitted through the shared closed query catalogue before provider prepare.

## Intended narrow change

Add one exact query ID for this unchanged SQL and admit only one integer LIMIT from 0 through 2,000. Keep result decoding, ordering, and limit clamping unchanged. Add provider-call-counter coverage for invalid limits and a real SQLite query-plan regression against the deployed schema.

## Safety

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. This is source-only work on draft PR #1611.
