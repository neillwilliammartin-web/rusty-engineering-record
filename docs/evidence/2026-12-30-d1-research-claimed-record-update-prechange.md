# Research task claimed-record update — pre-change audit

**Recorded:** 2026-12-30T17:21:14.716Z UTC  
**Reviewed head:** `36bdc6897e2df7ed309d8de2c4dee558887cafe6`

## Existing behaviour

`updateClaimedResearchRecord(id, claimToken, updatedRecord)` currently issues a generic D1 `run(sql, ...values)` call for an UPDATE on `rusty_research_records`. The compare-and-swap predicates require matching record ID, kind `research-task`, status `in_progress`, claim token, and an unexpired claim (`claimExpiresAt > updatedRecord.updatedAt`). It writes a new `updatedAt` and the serialised updated record, updates the in-memory cache only when exactly one row changes, and returns the saved record or null.

## Planned change

Move this exact UPDATE to a dedicated query-catalogue entry and `prepareAdmitted`, with a strict six-binding validator. Preserve the existing SQL predicate, timestamp semantics, result/cache behaviour, and one-shot operation. Add provider-boundary tests proving invalid bindings fail before prepare and valid bindings prepare/run exactly once. No public or production activity is involved.

## Safety

Source-only change; no live Cloudflare, D1, Worker, Moltbook or synthetic heartbeat actions.
