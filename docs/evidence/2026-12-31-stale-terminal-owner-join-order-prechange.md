# Stale terminal-owner intent join order — pre-change audit

**Recorded:** 2026-12-31T03:14:30Z UTC  
**PR:** #1611  
**Reviewed head:** `7924d7ddda231b9cb18d52fb93896fb1dcf9382c`

## Finding

The exact-head offline suite showed the terminal uncertain-owner branch still had a type-only primary-index lookup for `action_intent`. Its input is a subquery capped at 2,000 terminal jobs, but SQLite could choose the intent table as the join driver and search only on `record_type=?`. That does not prove the work is bounded by the selected owners.

The current-run queued/deferred branch is different and intentionally uses the created-at range index from the current heartbeat start; the public-write cap bounds that branch. The final action-row expansion already uses explicit `CROSS JOIN` order and exact primary-key access.

## Planned correction

Use explicit `CROSS JOIN` order for the terminal job, intent and outcome lookups. Force the runtime-record primary-key index for intent/outcome and move identity predicates into the WHERE clause. Preserve the latest-attempt correlated lookup via `idx_rusty_runtime_parent`, uncertainty/readback conditions, and the 2,000/2,001 overflow sentinels.

Strengthen the regression to reject a type-only primary-index search for the `intent` alias while retaining the minimum two exact intent primary-key accesses and the current-run created-at range assertion.

## Safety

Repository-only SQL/test/evidence update. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.
