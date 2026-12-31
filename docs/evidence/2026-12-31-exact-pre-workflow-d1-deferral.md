# Exact pre-Workflow D1 deferrals — release-verifier evidence

**Event date:** 2026-12-31 UTC  
**Evidence read back:** Cloudflare Workers Observability query and direct Workflow instance GETs completed around 09:15 UTC.  
**Affected slots:** 05:15, 06:15, 07:15, 07:45 and 08:45 UTC  
**Worker:** `rusty-moltbook-live`  
**Worker version:** `d9035d8e-8cb4-4d2d-844d-a649979ecad5`  
**Workflow:** `rusty-research-workflow`

## Finding

A bounded Workers Observability query across the natural 05:00–09:15 UTC window returned exactly five `rusty-worker-step-batch-finished` records with the same explicit pre-Workflow D1 deferral:

- Status: `d1-budget-deferred`
- Reason: `d1-account-usage-snapshot-stale`
- Error code: `RST-RES-006`
- Preflight: `true`
- Ran: `false`
- Workflow step count: `0`
- Public writes: `0`
- Cron: `15,45 * * * *`

Each record was paired by its exact request ID with a successful scheduled Worker invocation on version `d9035d8e-8cb4-4d2d-844d-a649979ecad5`. CPU samples were 7–8 ms for the five deferrals. None was a missing or failed Cron invocation.

## Exact records

| Slot (UTC) | Event timestamp | Event ID | Request ID | Scheduled time (ms) |
|---|---|---|---|---:|
| 05:15 | 05:15:47.939 | `01MB58D5V30000000000000007` | `316ccda1f459a78f9ed0802de11e7b9f` | 1798694146000 |
| 06:15 | 06:15:47.166 | `01MB5BV0PY0000000000000007` | `82fe81cee2e2a417a63159e198f2f20b` | 1798697746000 |
| 07:15 | 07:15:47.957 | `01MB5F8X3N0000000000000007` | `5f5f28421b83fab5c078807666c3c052` | 1798701346000 |
| 07:45 | 07:45:47.204 | `01MB5GZT640000000000000007` | `a873a0ebc741cecc5077f83277fc7ab0` | 1798703146000 |
| 08:45 | 08:45:47.919 | `01MB5MDPGF0000000000000007` | `b5d1211a96099192fccb686f37f0cb68` | 1798706746000 |

For every ID below, a direct read-only GET to the exact Workflow instance endpoint returned HTTP 404, Cloudflare code `10400`, message `workflows.api.error.instance.not_found`:

- `rusty-online-20261231051500000`
- `rusty-online-20261231061500000`
- `rusty-online-20261231071500000`
- `rusty-online-20261231074500000`
- `rusty-online-20261231084500000`

The Workflow list for 05:00–09:15 returned only the three separately known errored instances at 05:45, 06:45 and 08:15. It contained none of these five deferral IDs.

## Release-verifier treatment

The allowlist contains only these five immutable, independently verified records. The committed evidence records each exact Worker version, Cron, scheduled timestamp, event timestamp, event ID, request ID, status, reason, error code, preflight flag, ran flag, zero-step count, zero public writes and exact Workflow 404 result. At release time, the verifier recognises only the exact listed instance IDs, requires the matching natural Cron slot in scheduled CPU history, and rejects any Workflow analytics event for a deferred ID. The static event metadata is retained as the audit basis; the release script does not re-query the historical Observability event fields.

- The natural Cron invocation remains mandatory and must be present in scheduled CPU history.
- A Workflow analytics event for a deferred ID is contradictory and remains a hard failure.
- Every other missing Workflow instance remains a hard release blocker unless it independently matches the existing exact historical-error allowlist.
- Missing Workflow CPU remains **unavailable**, never a CPU PASS.
- D1 freshness checks remain fail-closed. This evidence does not weaken or bypass the stale-snapshot guard.

## Audit scope

Read-only Cloudflare checks only. No D1 query/write, migration, Worker mutation, Workflow mutation, Cron change, synthetic heartbeat, challenge replay or public Moltbook action was performed.
