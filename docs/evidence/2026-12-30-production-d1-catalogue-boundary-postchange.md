# Production D1 catalogue-boundary audit — post-change review

**Recorded:** 2026-12-30T19:32:10.136Z UTC  
**PR:** #1611  
**Reviewed branch code commit:** `874f647e1fd0e6e9ad8a3ce0ca36178d28ff4fb5`

## Reviewed production metered-wrapper call sites

- `src/persistence/d1-heartbeat-runtime.js`: combines heartbeat, community-action and research query entries before constructing the metered wrapper.
- `src/worker/index.js`: constructs the preflight wrapper with the daily-governor catalogue and the fixed operation-mode preflight entry.
- `src/worker/research-workflow-instance.js`: now uses the daily-governor catalogue for both Workflow-step account-wide snapshot reads and reservation settlement.

No other `createMeteredD1Database()` production call site was found in the reviewed Worker source files.

## Repository helper review

- Heartbeat repository helper fallbacks call the local combined heartbeat/research catalogue before provider prepare. The one fixed research-record save path explicitly validates the same catalogue entry before preparing its constant SQL.
- Research repository fallback prepares every member only after all batch specifications have passed local catalogue admission.
- Community-action repository validates through its local catalogue before provider prepare.
- Daily-governor repository validates through its local catalogue before provider prepare; the Workflow wrapper additionally applies the same catalogue at the metered boundary.
- The metered wrapper blocks raw statement access and rejects unadmitted members of a batch when a catalogue is supplied. Its production call sites reviewed above now supply the appropriate catalogue.

This is a source-level inventory of the reviewed paths, not a live production observation and not a proof that no hidden caller exists outside the reviewed source set.

## CPU and release

Exact code commit `874f647e1fd0e6e9ad8a3ce0ca36178d28ff4fb5` has successful watchdog, first-pass writing regression and offline CPU profile results. Source CI and fast PR feedback were cancelled during branch advancement; their retries are being tracked separately and are not counted as passes.

Offline profiles are Node test profiles, not Cloudflare CPU measurements. Production CPU effectiveness remains unproven until an authorised deployment is followed by natural heartbeat and direct Workflow-step observations.

No live Cloudflare call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
