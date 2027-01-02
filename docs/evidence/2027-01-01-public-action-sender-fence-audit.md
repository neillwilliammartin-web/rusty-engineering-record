# Public-action sender and legacy Workflow fence audit — 1 January 2027

**Candidate:** PR #1675, branch `feat/d1-query-cost-observability-20261231`  
**Scope:** source-level audit of the current public-action send path and the first regression test for the local D1 handoff fence.  
**Disposition:** offline evidence only; this is not a production fence or cutover approval.

## Send-path map found in the candidate

1. **Scheduled legacy path:** `scheduled-handler.js` retains a non-Workflow fallback when `RUSTY_WORKFLOW_REQUIRED` is not true. Its heartbeat engine path reaches `submitPublicActionWorkUnit()`.
2. **Durable Workflow path:** `public-action-workflow-coordinator.js` runs `runPublicActionSubmissionStep()`, which calls the same `submitPublicActionWorkUnit()` helper after reloading and validating the exact job, intent, reservation and submission marker.
3. **Shared durable send gate:** `heartbeat-engine.js` helper `submitPublicActionWorkUnit()` calls `savePublicActionPreparation()`, then `beginPublicActionSubmission()`. It invokes `platform.submit()` only when the atomic start result is exactly `started`. An `already-started` result is GET-only recovery; receipt-saved/readback-saved states return without transport.
4. **Transport adapter:** the candidate's `MoltbookHeartbeatPlatform.submit()` is the identified HTTP POST adapter. The workflow coordinator itself does not call the platform POST directly.
5. **Notification workflow:** the inspected notification coordinator handles inbox reads, event persistence and reply drafting. It does not contain a direct `platform.submit()` call; public reply submission is handed back through the shared public-action workflow coordinator.

## Why the fence must cover both routes

The legacy scheduled fallback is still present in source. It cannot be treated as retired merely because the normal production configuration is expected to require Workflows. The production fence must reject the shared preparation/start marker at the D1 boundary so a legacy Cron execution and a durable Workflow execution are both unable to start a new send after cutover.

The local-only SQL fixture already rejects new submission inserts and prepared→started transitions. The application helper's ordering gives the required no-send property: if the fence rejects preparation, the helper exits before it can call `beginPublicActionSubmission()` or `platform.submit()`.

## New regression test

Added `legacy public submission cannot reach transport when the D1 handoff fence rejects preparation` to `tests/unit/heartbeat-engine.test.js`.

It simulates the local fence rejecting `savePublicActionPreparation()` and asserts:
- only the preparation attempt occurred;
- the start-marker method was not called;
- the transport adapter was not called;
- no receipt was written.

The existing `tests/persistence/d1-public-action-authority-fence.test.js` and repository fence tests remain the SQL-level proof that the fixture triggers reject preparation and start transitions while preserving already-started receipt/readback completion.

## Still not proven

- This is a source-level call-path audit, not yet a complete repository-wide proof that every deployed Worker/Workflow binding and every historical entrypoint is covered.
- Production configuration and deployed Workflow inventory must be read back at cutover; do not assume the legacy route is absent.
- The fence exists only in local fixture SQL. A separately reviewed production migration with measured D1 trigger cost is still required.
- Already-started submissions must be inventoried and reconciled using GET/readback only before fence activation.
- Old Workflow retries, continuation instances, scheduled handlers and any independently deployed old Worker versions must be fenced or retired before the final snapshot.
- The final fence → drain → final snapshot → seed import → immutable acknowledgement ordering remains unimplemented.
- No D1→DO production import or action authority transfer is approved by this audit.

## Safety boundary

No production D1/KV/DO/AI/Workflow reads or writes, migration, fence activation, Worker deployment, heartbeat, public Moltbook action or paid resource was used. No Barry Onions resource was touched. PR #1675 remains draft and unmerged.
