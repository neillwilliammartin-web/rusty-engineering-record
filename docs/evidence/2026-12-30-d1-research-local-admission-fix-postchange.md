# Research local catalogue adapter correction — post-change record

**Recorded:** 2026-12-30T14:12:07.574Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Correction

The local repository fallback now treats `createD1QueryCatalogue().admit(queryId, values)` as the SQL string it actually returns, then prepares that exact string and binds the already validated values. It no longer expects an `{sql, values}` object.

This fixes the failure found by the offline CPU profile's full-heartbeat/fake-D1 stage in the checkpoint deletion and finalisation tests. The production metered wrapper already used the SQL-string return contract and was not the source of this particular failure.

## Validation

The failing workflow is not a pass. Fresh CI for this correction is pending; no test or CI pass is claimed until exact-head checks complete.

## Safety

No production D1, Cloudflare, Worker, migration, synthetic heartbeat, challenge replay or public Moltbook action. PR #1611 remains draft and unmerged.
