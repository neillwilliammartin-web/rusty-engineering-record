# Discussion checkpoint delete admission — pre-change record

**Recorded:** 2026-12-30T15:08:17.150Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611  
**Pre-change head:** `e0ad35bff87909de0384268542a837db133d8636`

## Existing behaviour reviewed

- `deleteDiscussionDiscoveryCheckpoints` validates the heartbeat ID, derives a source-ID prefix and upper bound, then runs the already-admitted bounded candidate-window read.
- It currently sends two exact DELETE statements through the generic `run(sql, ...values)` helper:
  - `DELETE FROM rusty_research_records WHERE id >= ? AND id < ?`
  - `DELETE FROM rusty_research_records WHERE kind = ? AND id = ?`
- The exact SQL constants and catalogue entries already exist as `research-finalization-source-cleanup` and `research-finalization-plan-cleanup`. Their validators constrain the source prefix/upper bound and the discovery-plan kind/ID.
- The finalisation batch already uses these same admitted entries. This change will bring the standalone cleanup method onto the same admission path without changing the query shapes or deletion order.
- Existing integration coverage proves the prefix range removes only the matching heartbeat's source rows and its plan row, while leaving neighbouring heartbeat IDs intact; the 2,001-row sentinel blocks deletion.

## Intended narrow change

Replace only the two generic `run()` calls with `prepareAdmitted(queryId, ...bindings).run()`. Add a provider-call test proving the method prepares the bounded read and the two exact admitted DELETE statements in order, and that malformed binding variants are rejected before provider prepare. Preserve the existing SQLite integration and overflow tests.

## Safety

Source-only work on draft PR #1611. No live Cloudflare call, production D1 query/write/migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed.
