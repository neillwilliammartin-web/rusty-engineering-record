# D1 SQL entry-point inventory — source-only audit

**Recorded:** 2026-12-30T13:10:46.168Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed source head:** `f55191d45f37e2fd7cf199d8a6d9a169d5691c57`

## Scope and method

Enumerated the repository source tree at the reviewed commit and inspected D1-specific persistence/research modules plus Worker entry points. Searched 15 relevant JavaScript modules for `env.DB`, `db.prepare`, `db.batch`, `db.exec`, D1 repository constructors and metering wrappers.

Reviewed:
- `src/persistence/d1-daily-governor.js`
- `src/persistence/d1-heartbeat-repository.js`
- `src/persistence/d1-heartbeat-runtime.js`
- `src/persistence/d1-resource-errors.js`
- `src/persistence/d1-usage-meter.js`
- `src/persistence/research-record-retry.js`
- `src/research/d1-community-action-budget.js`
- `src/research/d1-research-repository.js`
- `src/worker/d1-metered-workflow-step.js`
- `src/worker/index.js`
- `src/worker/research-workflow-coordinator.js`
- `src/worker/research-workflow-entrypoint.js`
- `src/worker/research-workflow-instance.js`
- `src/worker/research-workflow-worker.js`
- `src/worker/runtime-factory.js`

## Path findings

- Operation-mode preflight wraps `env.DB` with `createMeteredD1Database` before its query and passes the same meter onward through the scheduled handler.
- `runtime-factory.js` passes the raw binding as a constructor argument only. `createD1HeartbeatRuntime` immediately wraps it, then supplies that wrapped database to the heartbeat, research and community-action repositories.
- The daily governor receives the already metered preflight database.
- The durable Workflow step path constructs metered wrappers around `env.DB` for its D1 work.
- Repository-level direct `prepare` and `batch` calls therefore route through the metered wrapper in the inspected standard Worker/Workflow paths. This inventory found no separate unwrapped `env.DB` execution path in the inspected modules.

## Enforcement gap remains

The wrapper's metering is not admission control. Its underlying D1 `all`, `run`, `first`, `batch` and `exec` operations run before metadata is recorded. Unknown metadata is also detected only after execution. A result `LIMIT` alone does not prove a bounded candidate scan, as shown by the research kind+lane issue fixed separately.

A safe universal pre-execution guard needs a complete policy for each executable SQL shape, including bound values, operation type, finite candidate/index proof, and batch membership. Unknown SQL must be denied before the underlying statement is prepared/executed; any query with a LIMIT but no scan proof must remain denied. Do not infer safety from a query's result limit alone. The guard must preserve existing result ordering, eligibility and idempotency semantics.

## Next offline work

1. Build an inventory of executable SQL shapes from all repository call sites, including dynamically composed but finite SQL variants.
2. Classify point lookups/updates with schema-backed unique or bounded keys separately from range/list queries.
3. For each range/list query, prove a finite candidate window or a schema-backed index/key bound. Where proof is absent, either add a safe source-level candidate window with MAX+1 overflow rejection or leave it denied pending a separate migration/design.
4. Design a fail-closed wrapper that delays underlying D1 execution until the exact SQL shape and bound values pass policy admission. Cover `all`, `run`, `first`, `batch`, `exec`, `raw` and `withSession`; no method may fall through to the raw binding.
5. Add tests that assert the underlying fake D1 method is never called for unknown/unbounded SQL, including mixed batches and missing/invalid bind values.

No code or schema was changed in this inventory. No Cloudflare API call, production D1 query/write/migration, deployment, Cron/Workflow mutation or Moltbook public action was performed.
