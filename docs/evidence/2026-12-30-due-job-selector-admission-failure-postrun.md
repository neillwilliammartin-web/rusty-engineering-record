# Due-job selector admission failure — post-run evidence

**Recorded:** 2026-12-30T19:24:35.739Z UTC  
**PR:** #1611  
**Failing CPU-profile workflow:** `52822740958`  
**Job:** `profile-isolated-components` (`163512331028`)

## Observed failure

The candidate offline CPU-profile job completed its Node tests with failures. The runtime traces point to `listDueJobs()` and `d1-usage-meter.js` rejecting the dynamically assembled SQL with `d1-sql-not-admitted`.

The three due-job query variants are still using the generic `all(sql,...values)` helper. The separate open-job binding mismatch is no longer the reported error. The failure is therefore a distinct unresolved admission gap, not evidence from a deployed Worker or a Cloudflare CPU measurement.

## Required next work

Register exact SQL templates for fresh due jobs, full recovery due jobs and higher-priority recovery due jobs. Preserve the five readback-recovery reasons, five timestamps, seventeen recovery reasons, optional priority boundary, 500-result maximum, 5,001-row candidate CTE and existing recovery ordering. Add provider-boundary tests for all three exact SQL/binding variants.

The dynamic usage-reservation INSERT remains a separate unresolved generic write and must be handled independently.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
