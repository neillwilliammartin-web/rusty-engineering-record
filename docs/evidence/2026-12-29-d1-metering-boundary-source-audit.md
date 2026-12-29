# D1 metering boundary source audit

**Recorded:** 2026-12-29T22:36:46.253Z UTC  
**Candidate:** PR #1587, branch `fix/rusty-d1-daily-pacing-20261229`, source base `a5ec405c6a25f6565e9f90a66c4fb4f4f8a00756`.

## Scope

Read-only source audit of the Worker D1 entry points after Phase 1 metering. This checks whether a production Worker path can use the bound D1 database without passing through the metered adapter. No Cloudflare, D1, KV, Worker, Workflow or Moltbook operation was performed.

## Findings

- `src/worker/index.js`: `readOperationModePreflight` obtains `env.DB`, wraps it with `createMeteredD1Database`, and executes the preflight statement through that wrapper.
- `src/worker/scheduled-handler.js`: creates the preflight meter, passes it through the runtime options, and carries its snapshot into the Workflow launch/result paths. If the preflight path records no statement, it explicitly marks the usage unknown rather than claiming zero.
- `src/worker/runtime-factory.js`: validates the bound `env.DB` and passes it into `createD1HeartbeatRuntime`; it does not execute a direct query at that boundary.
- `src/persistence/d1-heartbeat-runtime.js`: wraps the binding once with `createMeteredD1Database` and shares that wrapper among the heartbeat, research and community-action-budget repositories.
- `src/worker/research-workflow-instance.js`: creates per-step and heartbeat aggregate meters and passes the per-step meter through runtime options. The workflow coordinator/entrypoint/worker modules inspected contain no direct `.DB` query access.
- The runtime meter is therefore scoped to the Worker-bound database only. It cannot measure the second account database or any other account database not bound to this Worker.

## Decision

No source change is justified by this boundary audit. It provides a source-level coverage map, not proof that every future adapter or newly added Worker path is metered. Any new direct D1 binding use must be reviewed against this map and covered by a regression.

Phase 2 remains blocked from allocating the full account-wide 5,000,000 rows-read / 100,000 rows-written ceiling to Rusty: the second database's current usage is not measured, and the 2026-12-08 historical partial-day figures are not a safe daily upper bound. Do not infer account-wide zero from the Worker meter.

## Safety

No live Cloudflare query, D1/KV operation, migration, production deployment, synthetic heartbeat, manual Workflow trigger or public Moltbook action.
