# Exact pre-Workflow D1 deferral — 06:15 UTC, 2026-12-31

**Event slot:** 06:15 UTC  
**Observed Worker event:** 2026-12-31T06:15:47.166Z  
**Worker:** `rusty-moltbook-live`  
**Worker version:** `d9035d8e-8cb4-4d2d-844d-a649979ecad5`  
**Cron:** `15,45 * * * *`  
**Workflow:** `rusty-research-workflow`

## Exact Worker event

A ten-minute Cloudflare Workers Observability query (06:10–06:20 UTC), filtered to the exact Worker and `rusty-worker-step-batch-finished` event, returned one matching scheduled invocation.

- Event ID: `01MB5BV0PY0000000000000007`
- Request ID: `82fe81cee2e2a417a63159e198f2f20b`
- Scheduled time: `1798697746000` (06:15:46 UTC)
- Event timestamp: `1798697747166` (06:15:47.166 UTC)
- Status: `d1-budget-deferred`
- Reason: `d1-account-usage-snapshot-stale`
- Error code: `RST-RES-006`
- Preflight: `true`
- Ran: `false`
- Workflow step count: `0`
- Public writes: `0`

A separate Cloudflare Workers scheduled-invocation analytics query for 06:15–06:16 UTC returned exactly one invocation: status `success`, Cron `15,45 * * * *`, CPU `8,980 microseconds (8.98 ms)`, scheduled at `2026-12-31T06:15:46Z`.

## Workflow absence

A direct read-only GET of:

`/accounts/{account_id}/workflows/rusty-research-workflow/instances/rusty-online-20261231061500000`

returned HTTP 404, Cloudflare error code `10400`, message `workflows.api.error.instance.not_found`.

This is therefore a successful natural Worker Cron invocation deliberately deferred by the existing D1 snapshot freshness guard before Workflow creation. It is not a missing Cron invocation or a failed Worker invocation.

## Release-verifier treatment

The exact 06:15 slot is added alongside the already verified 05:15 deferral in `KNOWN_HISTORICAL_PRE_WORKFLOW_DEFERRED_HEARTBEATS`.

- Only the exact instance ID, slot, Worker version, event/request IDs, status, reason, error code and zero-step/zero-public-write outcome are recognised.
- The successful Cron invocation remains required and is evidenced separately by scheduled CPU analytics.
- A Workflow analytics event for this exact deferred instance remains contradictory and fails closed.
- Any other missing Workflow instance remains a hard blocker.
- Missing Workflow CPU remains unavailable, never a CPU PASS.
- The D1 snapshot freshness threshold remains unchanged at 35 minutes. This follow-up does not weaken or bypass the freshness guard.

## Audit scope

Read-only Cloudflare checks only. No D1 row reads/writes, migration, Worker mutation, Workflow mutation, Cron change, synthetic heartbeat, challenge replay or public Moltbook action was performed.
