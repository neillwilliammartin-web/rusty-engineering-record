# Heartbeat research-record D1 admission — pre-change review

**Review timestamp:** 2026-12-30T13:54:51.954Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Existing behaviour

The heartbeat repository's `saveResearchRecord` method prepared a fixed seven-binding INSERT/UPSERT directly through `db.prepare`. It was not part of the closed D1 query catalogue, so the provider prepare boundary did not enforce a stable query ID or validate its binding shape.

The standard heartbeat runtime already creates a metered D1 wrapper with `createD1HeartbeatReservationQueryCatalogue()`. Extending that catalogue allows the production wrapper to reject malformed bindings before provider prepare. Direct repository test fixtures use a raw SQLite-backed D1 adapter, so the repository also needs a local catalogue validation fallback for those fixtures; the fallback must validate first and then prepare the catalogue's exact SQL, never caller-supplied SQL.

## Planned safe change

- Add one exact SQL template and stable ID, `heartbeat-research-record-save`.
- Validate exactly seven bindings: non-empty id/kind/lane, nullable string subject ID, valid created/updated timestamps, and a JSON object payload.
- Use `prepareAdmitted` when the production metered wrapper supplies it.
- For direct test adapters only, locally admit the same ID and values before preparing the exact catalogue SQL.
- Preserve the existing INSERT/UPSERT semantics, change-count confirmation and returned record.
- Add a regression asserting invalid subject ID bindings produce zero provider prepare calls.

No production D1, Cloudflare or Moltbook operation is required or permitted for this slice.

---

# Heartbeat research-record D1 admission — post-change record

**Change timestamps:** 2026-12-30T13:55:20.059Z and 2026-12-30T13:55:30.340Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added exact SQL constant `HEARTBEAT_RESEARCH_RECORD_SAVE_SQL`.
- Added catalogue ID `heartbeat-research-record-save` with seven-binding validation.
- Production metered D1 uses `prepareAdmitted`, so validation occurs before provider `prepare`.
- Direct repository test adapters use the same local catalogue admission before preparing the exact SQL constant.
- Preserved the prior UPSERT SQL, values, change-count check and return value.
- Replaced the durability test with a regression that supplies an invalid object subject ID and asserts zero provider prepare calls, then verifies a valid write still succeeds exactly once.

## Validation state

The code and test changes are committed in the branch. CI for the new head has not yet been polled at the time this record is written. No test pass is claimed until exact-head workflow results are available.

## Safety

No live Cloudflare call, production D1 operation, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook action was performed. PR #1611 remains draft and unmerged. The universal D1 SQL admission blocker remains open because community-action and research repositories still have unadmitted query paths.
