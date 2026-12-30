# Community idempotency read admission — pre-change record

**Recorded:** 2026-12-30T14:07:02.571Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Scope

The community repository's remaining generic `firstBounded` call is the reservation idempotency lookup by unique key. Although the lookup is logically one-row, its SQL is currently prepared through the generic helper rather than the closed catalogue.

## Intended change

Use an exact query-catalogue entry with a non-empty bounded key validator and an explicit `LIMIT 1`, then route the lookup through `prepareAdmitted` and retain its existing decoded-row/null result.

## Safety

Source-only candidate change. No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation.
