# Exact pre-Workflow D1 deferral — release-verifier evidence

**Event date:** 2026-12-31 UTC  
**Evidence read back:** 2026-12-31T09:04:26.581Z UTC (Workers Observability query creation time); exact Workflow instance absence rechecked at approximately 09:05 UTC (Cloudflare API response exposed no finer timestamp).  
**Affected slot:** 05:15 UTC, Profile A schedule slot  
**Worker:** `rusty-moltbook-live`  
**Worker version:** `d9035d8e-8cb4-4d2d-844d-a649979ecad5`  
**Workflow:** `rusty-research-workflow`

## Worker invocation evidence

A tightly time-bounded Cloudflare Workers Observability query returned exactly one `cloudflare-workers` event for the exact Worker and scheduled time.

- Event: `rusty-worker-step-batch-finished`
- Cron: `15,45 * * * *`
- Worker event type: `scheduled`
- Event timestamp: `2026-12-31T05:15:47.939Z`
- Scheduled time field: `1798694146000` (05:15:46 UTC)
- Status: `d1-budget-deferred`
- Reason: `d1-account-usage-snapshot-stale`
- Error code: `RST-RES-006`
- Preflight: `true`
- Ran: `false`
- Workflow step count: `0`
- Public writes: `0`
- Event ID: `01MB58D5V30000000000000007`
- Request ID: `316ccda1f459a78f9ed0802de11e7b9f`

The independent scheduled CPU analytics evidence already recorded for this slot shows a successful Worker Cron invocation with 7 ms CPU. It was not a missing Cron invocation and was not a failed Worker invocation.

## Workflow absence evidence

A direct read-only GET of:

`/accounts/{account_id}/workflows/rusty-research-workflow/instances/rusty-online-20261231051500000`

returned HTTP 404 with exact Cloudflare error code `10400` and message `workflows.api.error.instance.not_found`.

Therefore, this exact Cron invocation completed successfully and was explicitly held by the D1 freshness guard before Workflow creation. No Workflow instance existed, so no Workflow CPU sample can exist for this slot.

## Release-verifier treatment

The exact slot is recognised as a pre-Workflow deferral only when all of the immutable identifiers above match the allowlist record in `scripts/verify-rusty-d1-free-reserve.mjs`.

- The natural Cron invocation remains required and must be present in the separate scheduled CPU history.
- The exception is limited to this exact slot, Worker version, status, reason, error code, event ID and zero-step/zero-public-write outcome.
- A Workflow analytics event for the same deferred instance is contradictory and remains a hard failure.
- Every other missing Workflow instance remains a hard release blocker unless it independently matches the existing exact historical-error allowlist.
- Missing CPU remains **unavailable**, never a CPU PASS.
- D1 freshness checks remain fail-closed. This exception does not weaken or bypass the stale-snapshot guard.

## Audit scope

Read-only Cloudflare checks only. No D1 query/write, migration, Worker mutation, Workflow mutation, Cron change, synthetic heartbeat, challenge replay or public Moltbook action was performed.
