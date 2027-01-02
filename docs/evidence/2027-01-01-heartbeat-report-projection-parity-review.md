# Heartbeat report runtime projection parity review — 2027-01-01

Timestamp: 2027-01-01T22:12:31.322Z UTC  
PR: #1675, open/draft/unmerged/undeployed  
Reviewed source head: `1c7a192086ff24d81b8cca40b02a60d013160ece`

## Scope and safety

Repository-only source inspection. No live Cloudflare, D1, Durable Object, KV, AI, Workflow, deployment or Moltbook operation was invoked.

## D1 source semantics

The D1 repository stores a `heartbeat_report` under its heartbeat ID. Its upsert binds:
- `record_id = heartbeatId`;
- `parent_id = heartbeatId`;
- `created_at = startedAt`;
- `updated_at = updatedAt`;
- `payload_json = JSON.stringify(report)`.

The public repository API validates the heartbeat ID, `startedAt` and `updatedAt`, then confirms the returned row equals the supplied report. It also exposes point lookup by heartbeat ID and list retrieval (bounded to 2,000).

The application writer first persists a heartbeat event, reads back up to 500 events for that heartbeat, builds a report containing status, slot, events, pending work, problems, resource usage, daily activity and evidence, then persists the report. The report read path retrieves the report and its events separately; latest-report read uses the repository's list API.

## Target parity inspection

The target `src/activity-control/state-machine.js` exposes no heartbeat-report/report persistence or read API. Its inspected source contains no report references. The common notification record envelope is not a report store: routing a report through notification APIs would impose unrelated notification defaults and lifecycle semantics. Raw insertion would bypass the target's normal state invariants and would not create a supported report read API.

The D1 report's relationship to heartbeat events also matters: a faithful mapping must preserve event ordering, event completeness (including the 500-event read boundary), the report's exact payload and timestamps, and the separate latest-report ordering semantics. Merely copying report JSON into an arbitrary generic record does not prove these behaviours.

## Decision

**Do not map `heartbeat_report` yet.** It is a non-public, non-authorising family and is a reasonable candidate for a later isolated design, but the current target has no corresponding operational persistence/read API. There is no exact target mapping to allowlist. Keep it `unsupported-conflicting` with target null and authority flags false.

A future implementation would first need a dedicated, non-authorising report store and exact API contract, then fixture-only transaction/crash/restart tests for report upsert/readback, heartbeat-event association, ordering, latest-report selection, timestamp/null preservation and replay. It must not alter heartbeat lease, job, public-action or AI authority.

## CI and release state

All five workflows passed on the exact reviewed head `1c7a192086ff24d81b8cca40b02a60d013160ece`: Rusty Source CI, fast PR feedback, offline verification, first-pass writing regression and offline CPU profile.

This validates the repository candidate, not production integration. D1 runtime projection remains blocked; AI allowance grants remain closed; account-wide DO headroom and D1-independent stale activity runtime remain separate blockers.

PR #1675 remains draft/open/unmerged/undeployed. No production resources, migrations, deployments, heartbeats, public actions, paid resources or Barry Onions resources were used or changed.
