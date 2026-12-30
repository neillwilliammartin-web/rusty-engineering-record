# Workflow-step D1 governor admission wiring — pre-change audit

**Recorded:** 2026-12-30T19:29:23.085Z UTC  
**PR:** #1611  
**Reviewed head:** `9af451d5890ac308591d48f65dc87adb9cba54f6`

## Finding

The scheduled Worker preflight path in `src/worker/index.js` constructs a metered D1 wrapper with a query catalogue containing `createD1DailyGovernorQueryCatalogueEntries()`. The natural Workflow path does not currently do the same:

- `settleD1GovernorReservation()` in `src/worker/research-workflow-instance.js` creates `createMeteredD1Database(env.DB, stepMeter)` without a query catalogue.
- The `beforeStep` account-wide snapshot check creates another `createMeteredD1Database(input.env.DB, stepMeter)` without a query catalogue.

The governor repository uses `db.prepare(sql)`. Without a catalogue, those calls are metered but are not checked against the governor's exact SQL and binding validators. This leaves the Workflow-step pre-check and settlement paths weaker than the Worker preflight path.

## Planned correction

- Reuse `createD1QueryCatalogue(createD1DailyGovernorQueryCatalogueEntries())` for both Workflow-step governor wrappers.
- Keep the existing step meter and all governor query semantics unchanged.
- Add/extend tests to exercise the daily-governor query catalogue through the metered wrapper and ensure invalid bindings are rejected before provider prepare.
- Re-run exact-head source CI, fast feedback, watchdog and offline CPU profile.

This does not change the account-wide allowance, governor decisions, reservation lifecycle, heartbeat schedule or CPU instrumentation.

## Safety

No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake or public Moltbook action was performed. The live CPU fix still requires a separately authorised production deployment and natural heartbeat/Workflow observations.
