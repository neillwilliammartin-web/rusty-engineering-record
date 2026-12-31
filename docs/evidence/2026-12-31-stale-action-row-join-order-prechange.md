# Stale action-row latest-intent join order — pre-change audit

**Recorded:** 2026-12-31T03:12:10.272Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact head:** `f0eac62a431aa498fbd9688a856685e2ecceda7c`

## Evidence

The exact-head Rusty source CI and fast-feedback runs both fail the stale recovery query-plan regression. The local SQLite plan shows:

- The terminal uncertain-owner path fetches its intent by the exact runtime-record primary key.
- The queued/deferred current-run source uses the `idx_rusty_runtime_type_created_id` created-at range. This path is intentionally limited to intents created since the current heartbeat began; the heartbeat's maximum of three public writes bounds this current-run source.
- The final `action_rows` expansion materializes latest intent IDs, but SQLite reorders the ordinary JOIN and scans action-intent records by record type before probing the materialized IDs. Its plan reports `SEARCH intent USING INDEX sqlite_autoindex_rusty_runtime_records_1 (record_type=?)`, not an exact `record_type + record_id` lookup. That is still an all-history scan and does not satisfy the intended bound.

## Planned correction

- Keep the bounded `latest_action_intents` CTE and its `idx_rusty_runtime_parent` one-row lookup per owner.
- Make `latest_action_intents` the outer loop with an explicit `CROSS JOIN` to the runtime intent table forced through `sqlite_autoindex_rusty_runtime_records_1`. This prevents SQLite from reversing the join and scanning all action intents.
- Retain the current-run created-at range as a separate, explicitly tested path; do not misclassify it as an unbounded history scan.
- Strengthen the plan assertion to require exact primary-key lookups for terminal and action-row paths and reject a primary-key index search constrained only by record type.

## Safety

Offline query-plan correction only. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
