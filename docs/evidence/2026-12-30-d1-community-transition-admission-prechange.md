# Community reservation transition admission — pre-change record

**Recorded:** 2026-12-30T14:05:45.622Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Scope

Review the D1 community-action repository's status-transition writes before adding query-catalogue admission. The target operations are marking a reservation uncertain, reconciling uncertain/settled keys, settling a visible reservation, and releasing a reservation after confirmed public absence.

## Observed state

These operations still use the repository's generic `run(sql, ...values)` helper, which calls `db.prepare(sql)` before any query-catalogue validation. Existing reads for reservation lookup and the snapshot/window paths are separately bounded or catalogue-admitted. The status-transition writes are therefore not covered by the closed catalogue.

## Intended change

Add exact SQL catalogue entries and binding validators for the four fixed transition statements. Route each through the existing `prepareAdmitted` helper so the production metered wrapper rejects invalid IDs/bindings before provider prepare, while direct test adapters validate the same exact SQL locally.

## Safety and validation boundary

No production D1, Cloudflare, Worker, migration, synthetic heartbeat, challenge replay, or public Moltbook operation is involved. This is source-only candidate work. No test or CI result is claimed for this pre-change record.
