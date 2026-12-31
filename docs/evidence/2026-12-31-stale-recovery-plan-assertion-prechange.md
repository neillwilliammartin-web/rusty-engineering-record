# Stale recovery plan assertion — pre-change audit

**Recorded:** 2026-12-31T03:13:49.824Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact head:** `a01a0ef24adf15e96f26ee1d1718516197ecfafc`

## Finding

The latest stale-recovery query plan now materializes `latest_action_intents`, scans that bounded CTE, and performs an exact runtime-record primary-key lookup for each intent. The source plan has the intended bounded owner-to-intent direction.

The remaining test failure is an obsolete assertion that requires a literal `SCAN action_owners` plan step. SQLite's materialized CTE plan instead reports `SCAN latest_action_intents`; its input is the bounded `action_owners` CTE. The same exact plan also shows the queued/deferred current-run created-at range, three parent/attempt seeks, two exact intent primary-key reads, and primary-key owner/outcome reads.

## Planned correction

Change only the plan assertion: require the bounded `latest_action_intents` CTE scan rather than a literal `action_owners` scan. Keep all existing index, primary-key, current-run range and no-full-scan assertions. Do not change the SQL or loosen the cost proof.

## Safety

Test-only correction. No production D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
