# D1 ID-list read bounds — source patch and regression evidence

**Recorded:** 2026-12-31T01:46:05.479Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Source head:** `0c1d096c0f52cd168d42d55e7a66751a96a88fad`

## Change

Added explicit SQL result caps to five ID-list reads whose existing binding validators already limit the number of unique requested IDs:

| Query | Existing validated input cap | SQL cap | Lookup basis |
|---|---:|---:|---|
| `heartbeat-jobs-by-ids-read` | 90 IDs | 90 rows | Runtime record composite primary key |
| `heartbeat-notifications-by-ids-read` | 90 IDs | 90 rows | Runtime record composite primary key |
| `heartbeat-notification-comment-page-states-by-ids-read` | 90 IDs | 90 rows | Runtime record composite primary key |
| `heartbeat-events-by-ids-read` | 2,000 IDs | 2,000 rows | Runtime record composite primary key |
| `community-reconciliation-read` | 2,000 unique keys | 2,000 rows | Community reservation primary key |

These limits do not increase any existing input allowance. They make the intended output bound explicit. The unique key/primary-key lookup plus unique bounded ID array is the finite source-access proof; the SQL LIMIT is an additional result guard.

Regression tests now assert the SQL ends with the matching cap for the heartbeat notification, notification cursor, job, event and community reconciliation shapes. Existing invalid-binding tests continue to prove over-cap and malformed inputs are rejected before provider prepare.

## Scope and remaining work

This is a narrow improvement, not completion of universal D1 cost admission. It does not yet attach an explicit rows-read/rows-written cost contract to all 128 catalogue entries, and it does not prove every remaining query's index scan, join fan-out or write cardinality. Aggregate/history queries still need their own documented source bounds and query-plan proof. Any query without a defensible pre-execution bound remains a release blocker.

Account-wide Insights reporting remains estimate-only because Cloudflare does not document a completeness watermark or maximum reporting delay. Migration 0012 is merged to main but has not been applied to production D1.

## Safety

No live Cloudflare/D1 operation, production query, migration, deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
