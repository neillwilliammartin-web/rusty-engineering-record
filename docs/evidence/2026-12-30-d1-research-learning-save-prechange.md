# Research learning-record save admission — pre-change record

**Recorded:** 2026-12-30T14:57:40.776Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Existing behaviour reviewed

- `saveLearningRecord` writes one row to `rusty_learning_records` using a five-binding INSERT.
- The deployed schema in `migrations/0001_research_history.sql` defines `id` as primary key, `post_id` as UNIQUE, `observed_at` as NOT NULL, `score` as REAL NOT NULL and `payload_json` as NOT NULL.
- The repository currently routes this write through generic `run(sql, ...values)`, so the SQL is not admitted through the shared closed catalogue before provider prepare.

## Intended narrow change

Add one exact query ID for the unchanged INSERT. Validate the five bindings and their identity against the serialized record before provider prepare; preserve primary-key and unique-post conflict behaviour and the repository's return value. Add a provider-call-counter regression for malformed payload/bindings and a valid write integration test.

## Safety

No live Cloudflare call, production D1 query, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. This is source-only work on draft PR #1611.
