# Workflow-step D1 governor admission wiring — post-change record

**Recorded:** 2026-12-30T19:30:52.566Z UTC  
**PR:** #1611  
**Reviewed code head:** `65e0d43a329378b0b69614399940daada4bc5e4a`

## Change verified

- Both Workflow-step governor paths now use the shared `createMeteredD1GovernorDatabase()` helper.
- The helper creates the metered D1 wrapper with the exact `createD1DailyGovernorQueryCatalogueEntries()` catalogue.
- The step governor's ordinary `prepare(sql).bind(...)` path therefore validates exact SQL and the complete binding set before the underlying provider `prepare()`.
- The per-step meter, aggregate meter, governor reservations and existing budget decisions are unchanged.
- Added a provider-boundary regression proving invalid bindings and altered SQL are rejected before provider prepare, while the exact daily-governor query prepares once.

## Validation

This code/test state is committed. Exact-head Source CI and offline CPU-profile results must still be checked after the workflow runs finish. No all-green claim is made here.

## Production boundary

No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed. Production CPU effectiveness still requires a separately authorised deployment and natural Cron/Workflow observations.
