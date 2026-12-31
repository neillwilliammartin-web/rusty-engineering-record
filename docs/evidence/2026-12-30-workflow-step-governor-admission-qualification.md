# Workflow-step governor admission — audit qualification

**Recorded:** 2026-12-30T19:30:32.698Z UTC  
**PR:** #1611  
**Reviewed code commit:** `874f647e1fd0e6e9ad8a3ce0ca36178d28ff4fb5`

## Qualification to the pre-change finding

The prior pre-change audit correctly observed that the two Workflow-step wrappers called `createMeteredD1Database()` without passing a query catalogue. However, it overstated the consequence: `createD1DailyGovernor()` already applies its own local daily-governor catalogue in `prepareAdmitted()` before it calls the database wrapper's `prepare()`. The governor's exact SQL and binding checks therefore already ran before provider prepare on these paths.

The new shared wrapper in `research-workflow-instance.js` adds the same daily-governor catalogue at the metered database boundary as defence in depth. It does not close a previously demonstrated unvalidated governor query path. This distinction is important and supersedes the stronger wording in `workflow-step-governor-admission-prechange.md` and `workflow-step-governor-admission-postchange.md`.

## Current boundary

- Worker preflight: metered wrapper receives the daily-governor catalogue.
- Workflow-step snapshot and settlement: now also receive the daily-governor catalogue.
- Governor repository: retains its own local exact SQL/binding validation before preparing any statement.
- Other heartbeat, research and community repositories: use their local or shared query catalogues before preparing statements; the production runtime also supplies a combined catalogue to the metered wrapper.

The extra Workflow-step wrapper catalogue is retained as defence in depth. It does not change SQL, bindings, accounting or reservation behaviour.

## Validation and CPU

The code-bearing commit's source CI run was cancelled after the branch advanced; do not count it as passing. The watchdog, first-pass writing regression and offline CPU profile are separate checks, with the offline profile still running at the last check. Re-fetch exact-head workflow results before claiming a complete green set.

Offline Node test profiles do not establish Cloudflare CPU milliseconds. Production CPU acceptance remains unproven until an authorised Worker deployment is followed by natural heartbeat and direct Workflow-step observations.
