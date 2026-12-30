# Research task claim — pre-change record

**Recorded:** 2026-12-30T16:28:55.953Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Reviewed head:** `663501520cb3c7c37dc1d33928afc12b4849693c`

## Existing behaviour reviewed

`createD1ResearchRepository().claimResearchRecord(id, expectedUpdatedAt, claimedRecord)` performs a conditional UPDATE on `rusty_research_records`. It binds six values: current update timestamp, serialized claimed payload, record ID, expected previous update timestamp, fixed kind `research-task`, and the claim timestamp used by the expiry predicate. The conditional update preserves compare-and-swap behaviour: only a queued task or an expired in-progress claim can be claimed. The in-memory cache is updated only when D1 reports exactly one changed row.

The method currently calls the generic `run(sql, ...values)` helper, which prepares the provider statement before catalogue admission. The existing task-queue integration test in `tests/research/d1-repository.test.js` exercises the claim and subsequent update while checking that the local cache remains coherent.

## Intended narrow change

Add one exact catalogue entry for this UPDATE with six-binding validation and payload-to-binding identity checks. Change only `claimResearchRecord` to use `prepareAdmitted(...).run()`. Add provider-boundary coverage proving invalid binding combinations are rejected before provider prepare and valid bindings prepare/run the exact statement once. Preserve the SQL predicate, binding order, compare-and-swap semantics, cache update rule and return value.

## Safety

Source-only work on draft PR #1611. No live Cloudflare API call, production D1 query/write/migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed.
