# Community reconciliation and snapshot admission — pre-change record

**Recorded:** 2026-12-30T14:00:43.743Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Reviewed source head:** `81fc54ef9054055c4acfb7848c22f5a7060e9887`

## Finding

The community repository has already admitted its two bounded reservation-window reads, but two additional read paths still call `db.prepare(sql)` directly:
- reconciliation reads rows by a JSON list of reservation keys after a bounded input normalisation step;
- the community budget snapshot uses two indexed CTE candidate windows (4 follow rows and 51 ordinary-comment rows).

The deployed migration defines `idx_rusty_community_budget_day_bucket_status(day_utc, bucket, status)`. The snapshot must preserve its exact predicates, CTEs, MAX+1 sentinels and result handling. The reconciliation read must preserve its JSON-key lookup and mapping semantics.

## Intended change

Give each read a stable catalogue ID and exact SQL template. Validate the two canonical UTC-day bindings for the snapshot, and validate the reconciliation JSON key-list binding as a JSON array of at most 2,000 non-empty strings. Route both through the existing `prepareAdmitted` boundary. Add invalid-binding tests proving zero provider prepare calls.

## Safety

Offline source/test changes only. No live D1, Cloudflare API, Worker, migration, heartbeat or Moltbook operation.
