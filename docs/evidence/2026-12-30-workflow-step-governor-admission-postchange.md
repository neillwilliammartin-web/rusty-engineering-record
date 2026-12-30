# Workflow-step D1 governor admission wiring — post-change record

**Recorded:** 2026-12-30T19:29:55.203Z UTC  
**PR:** #1611  
**Code-bearing commit:** `874f647e1fd0e6e9ad8a3ce0ca36178d28ff4fb5`

## Change

- Added one shared helper that constructs the metered D1 wrapper with the daily-governor query catalogue.
- Routed both Workflow-step governor paths through it:
  - account-wide snapshot refresh before a step;
  - settlement of the heartbeat reservation after a step.
- The scheduled Worker preflight already used the same daily-governor catalogue and remains unchanged.
- The existing catalogue binding tests in `tests/persistence/d1-daily-governor.test.js` cover rejection before provider prepare.

## Exact-head validation state

At the time of this record, all five PR workflows had been created for exact head `874f647e1fd0e6e9ad8a3ce0ca36178d28ff4fb5` and were queued or pending:
- Rusty source CI: queued.
- Rusty fast PR feedback: pending.
- Independent Cron wake watchdog: pending.
- First-pass writing regression: queued.
- Offline candidate CPU profile: queued.

No result is counted as passing until it completes successfully for this exact head.

## CPU and release boundary

This source correction closes a query-admission gap in Workflow-step governor reads/writes. It does not establish production CPU improvement. Cloudflare CPU effectiveness still requires an authorised production deployment and observation of natural heartbeats and direct Workflow-step CPU measurements. The under-10-ms acceptance threshold remains unproven.

No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed. PR #1611 remains draft, open, unmerged and undeployed.
