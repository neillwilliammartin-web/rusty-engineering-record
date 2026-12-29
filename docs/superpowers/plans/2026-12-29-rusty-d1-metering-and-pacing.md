# Rusty D1 metering and daily-pacing foundation — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Measure the D1 rows read and written by every genuine Rusty Workflow step, preserve those measurements through durable replay, and establish reliable offline evidence for reducing and pacing database work across the UTC day.

**Architecture:** A small adapter wraps the Worker-bound D1 binding and records provider metadata from `.all()`, `.run()`, `.batch()`, `.exec()` and `.withSession()`; `.first()` is implemented through the metadata-bearing `.all()` path while preserving its caller-facing result. The Cron operation-mode preflight uses the same meter and passes its snapshot in the Workflow payload. A durable-step proxy stores a versioned, content-free usage summary alongside each step's result, then unwraps the original result for existing callers and aggregates the saved summary on replay. The aggregate is included in the existing content-free PostHog heartbeat summary; no extra Cloudflare request or D1 query is added per statement.

**Tech Stack:** JavaScript ES modules, Cloudflare D1 API, Cloudflare Workflows, Node built-in test runner, SQLite test fixtures.

**Spec:** `docs/superpowers/specs/2026-12-29-rusty-d1-daily-pacing-design.md`

## Global Constraints

- £0 budget; Cloudflare Free only; Gemma 4 26B remains Rusty's default AI brain.
- Engineering, diagnostics, tests, profiling and deployment preparation use GitHub/local resources only; no Cloudflare calls or D1/KV reads, writes or migrations for engineering.
- No synthetic/manual heartbeat, manual Workflow trigger, public Moltbook action, challenge replay, Worker restart/pause, or automatic rollback.
- No extra Cloudflare request, no extra D1 query per SQL statement, and no content-bearing telemetry.
- Preserve the 5,000,000 daily D1 rows-read and 100,000 rows-written provider ceilings; do not claim account-wide totals from the one currently bound database.
- Preserve the existing account-wide release verifier and all release gates; do not raise or remove its limits.
- Preserve public-action, duplicate-prevention, readback, challenge, Profile A/B, and 50/day comment/reply safeguards.
- Do not alter production bindings, migrations, secrets, model, Cron, or Worker settings in this plan.
- Keep all audit timestamps in UTC and preserve all original branch refs.

## Review Focus

- D1 `.first()` with an optional column argument must return the same value/null shape as before.
- D1 metadata may be missing, malformed, zero, or larger than JavaScript's safe integer range; never silently convert unknown to zero.
- A failed D1 statement may have consumed reads even though it returned no metadata; mark the usage interval incomplete/unknown.
- A durable Workflow step may be replayed from stored output; its usage must be counted once without rerunning the callback.
- A Workflow callback may throw after some successful D1 operations; keep the partial measured usage and mark the failed operation's cost unknown.
- D1 batches must count each returned statement's metadata exactly once and preserve the original batch result.
- Test-only D1 adapters must model provider metadata rather than making production code rely on SQLite-only behaviour.

---

### Task 1: D1 usage meter and metadata-preserving adapter

**Files:**
- Create: `src/persistence/d1-usage-meter.js`
- Create: `tests/persistence/d1-usage-meter.test.js`
- Modify: `tests/helpers/d1.js`

**Interfaces:**
- Produce `createD1UsageMeter()`, returning `recordResult(result)`, `recordUnknown()`, `addSnapshot(snapshot)`, `snapshot()`, and `reset()`.
- Produce `createMeteredD1Database(db, meter)`, preserving the D1 database interface used by Rusty.
- Snapshot fields: `version`, `rowsRead`, `rowsWritten`, `queryCount`, `unknownMetadataCount`, and `status` (`complete` or `unknown`).

- [x] **Step 1: Write failing meter tests.** Cover valid metadata, zero metadata, missing fields, negative/fractional/unsafe values, and aggregation.
- [x] **Step 2: Run RED.** `node --test tests/persistence/d1-usage-meter.test.js`. Expected: tests fail because the module does not exist.
- [x] **Step 3: Write failing adapter tests.** Cover `.all()`, `.run()`, `.first()` with and without a column argument, null results, bind chaining, errors and batch results.
- [x] **Step 4: Run RED.** Same targeted command. Expected: adapter tests fail for the missing implementation.
- [x] **Step 5: Implement the smallest adapter.** `.first()` uses the metadata-bearing `.all()` method and returns the first row or selected column; `.all()` and `.run()` preserve provider result shape; `.batch()` records each result once. Mark metadata unknown when a statement throws or the provider omits/invalidates counters.
- [x] **Step 6: Update the SQLite D1 test helper.** Add deterministic metadata for rows read/written and batch statements; keep the helper's existing result contract.
- [x] **Step 7: Run targeted and full tests.** `node --test tests/persistence/d1-usage-meter.test.js`, then `npm test`. Expected: targeted tests green and full suite reports zero failures.
- [x] **Step 8: Commit.** Included in the single candidate PR #1587.

### Task 2: Integrate metering with the production D1 repositories

**Files:**
- Modify: `src/worker/runtime-factory.js`
- Modify: `src/persistence/d1-heartbeat-runtime.js`
- Modify: `src/worker/index.js` and `src/worker/scheduled-handler.js` (shared preflight meter)
- Modify: `src/persistence/d1-heartbeat-repository.js`
- Modify: `src/research/d1-research-repository.js`
- Modify: `src/research/d1-community-action-budget.js`
- Modify: `tests/persistence/d1-heartbeat-repository.test.js`
- Modify: `tests/research/d1-research-repository.test.js`
- Modify: `tests/research/d1-community-action-budget.test.js`
- Modify: `tests/worker/runtime-factory.test.js`
- Modify: `tests/persistence/d1-heartbeat-runtime.test.js`

**Interfaces:**
- One per-step meter is passed through the runtime factory; createD1HeartbeatRuntime wraps the DB binding once and passes the same metered wrapper to the heartbeat, research and community-action-budget repositories.
- Runtime exposes a read-only `getD1UsageSnapshot()` method; existing repository contracts and return values remain unchanged.

- [x] **Step 1: Write failing integration tests** proving that a runtime's snapshot includes reads/writes from all three repository families and does not double-count shared wrapper calls.
- [x] **Step 2: Run RED.** `node --test tests/worker/runtime-factory.test.js tests/persistence/d1-heartbeat-repository.test.js tests/research/d1-research-repository.test.js tests/research/d1-community-action-budget.test.js`. Expected: the new snapshot assertions fail.
- [x] **Step 3: Integrate the single metered binding.** Do not wrap a repository independently or create multiple counters.
- [x] **Step 4: Run targeted and full tests.** Expected: all new assertions pass and `npm test` has zero failures.
- [x] **Step 5: Commit.** Included in the single candidate PR #1587.

### Task 3: Preserve usage across durable Workflow step execution and replay

**Files:**
- Create: `src/worker/d1-metered-workflow-step.js`
- Create: `tests/worker/d1-metered-workflow-step.test.js`
- Modify: `src/worker/research-workflow-instance.js`, `src/worker/index.js` and `src/worker/scheduled-handler.js`
- Modify: `src/worker/posthog-telemetry.js` and `tests/worker/posthog-telemetry.test.js`
- Modify: `tests/worker/research-workflow-instance.test.js`, `tests/worker/index.test.js`, `tests/worker/scheduled-handler.test.js`, `tests/worker/workflow-scheduled-launcher.test.js` and `tests/worker/deployment-config.test.js`

**Interfaces:**
- `createD1MeteredWorkflowStep(step, stepMeter, heartbeatMeter)` proxies `step.do(...args)`, wraps only the callback's durable return value in a versioned internal envelope, and unwraps it before returning to existing callers. A per-step meter isolates each callback; a separate aggregate meter collects the saved snapshots.
- A replayed envelope contributes its saved usage summary exactly once to the current aggregate; the callback is not executed again.
- Failed callbacks preserve measured prior statements and mark the current step incomplete/unknown.
- The runtime factory receives the per-step meter as a non-enumerable option; the D1 runtime wraps only DB, leaving every other environment binding unchanged. The Cron preflight snapshot is validated and seeded into the heartbeat aggregate before Workflow steps run.

- [x] **Step 1: Write failing step-proxy tests.** Cover first execution, replay, zero-query steps, callback failure, malformed/legacy stored values, options and 2-argument/3-argument `step.do` signatures.
- [x] **Step 2: Run RED.** `node --test tests/worker/d1-metered-workflow-step.test.js`. Expected: module-not-found or missing-contract failures.
- [x] **Step 3: Implement the step proxy.** Preserve original return values and Cloudflare retry/timeout options; never expose internal envelope objects to business logic.
- [x] **Step 4: Integrate once at the Workflow instance boundary.** All coordinator calls, final reporting and failure reporting use the same metered environment and step proxy.
- [x] **Step 5: Add regression tests** showing a previously completed D1 step is replayed from its stored result and counted once, with no second D1 execution.
- [x] **Step 6: Run targeted and full tests.** Expected: targeted tests and `npm test` pass with zero failures.
- [x] **Step 7: Commit.** Included in the single candidate PR #1587.

### Implementation rulings recorded during Tasks 2–3

1. **Wrap the D1 binding inside createD1HeartbeatRuntime, not by proxying the whole Worker environment.** The per-step meter is passed through the runtime factory and the D1 runtime wraps DB once for all three repository families. This keeps non-D1 environment bindings unchanged and prevents independent repository meters. Residual risk: any future direct D1 path outside the runtime/preflight wrappers could escape measurement; source audit and adapter tests are required when adding a new D1 path.
2. **Use separate per-step and heartbeat aggregate meters.** The per-step meter is reset at the start of each durable callback; the aggregate meter adds each completed or replayed step snapshot exactly once. This prevents counter leakage between steps and preserves replay accounting. The current Workflow call paths are sequential; do not share one resettable meter across concurrently running step callbacks.
3. **Keep the existing Workflow entrypoint and PostHog request.** The entrypoint already forwards the full result/error to the existing summary reporter, so adding content-free D1 counters in that reporter avoids a second event or request. The Cron preflight snapshot is carried in the existing Workflow payload; no D1 query is added for accounting.
4. **Legacy Workflow results without a metering envelope are unknown, not zero.** This avoids claiming zero-cost for a step that was completed before metering was deployed.
5. **RED evidence and exact-head validation.** Early candidate runs exposed missing runtime snapshot integration and an unmetered community-adapter test fixture; both were corrected. The current exact head has a full passing suite and offline release proofs.
5. **No D1 migration was added.** All accounting is in memory during a step and carried in the existing Workflow result; Phase 2 must separately design a concurrency-safe daily ledger.

---

### Task 4: Offline D1 query-cost and account-allocation evidence

**Files:**
- Create: `docs/incidents/RUSTY-20261229-D1-DAILY-READ-EXHAUSTION.md`
- Modify: `tests/persistence/d1-heartbeat-repository.test.js`
- Modify: `tests/research/d1-research-repository.test.js`
- Modify: `tests/persistence/d1-heartbeat-runtime.test.js`
- Modify: `WORK-RESUME-STATE.md` (only the latest checkpoint section; append a timestamped entry)
- Modify: `CURRENT-STATUS.md` (prepend a concise timestamped current snapshot)

- [x] **Step 1: Add representative offline SQLite fixtures** for the high-volume runtime/research record paths identified in the incident. No production data or credentials.
- [x] **Step 2: Record `EXPLAIN QUERY PLAN` evidence** for exact bounded queries and assert expected indexes are used without a temporary full ordering sort where the index should satisfy ordering.
- [x] **Step 3: Add tests** that preserve exact results/order and verify index-backed bounded paths, including full mixed-state due-job lane ordering and the 10,000-row community-budget aggregate/reservation path. Where a scan remains unbounded for correctness reasons, record the workload/write-cost trade-off and prohibit unsafe early limits rather than pretending it is bounded.
- [x] **Step 4: Run targeted tests** for the modified D1 repositories and runtime. Exact-head Source CI targeted regressions passed.
- [x] **Step 5: Run full suite.** Exact tested source head 97c73db9b2236b524f339ea09624b45cf3cc3265 passed 2,612/2,612 offline tests and all five workflows (Source CI, fast feedback, offline verification, first-pass writing and offline CPU profile). Exact acceptance proof, reproducible build/archive and isolated dry-runs also passed.
- [x] **Step 6: Commit.** Evidence and test work committed on the PR #1587 candidate branch.

**Task 4 evidence boundary:** the offline source/query-plan review is complete for the reviewed hot paths, including explicit documentation of five residual scans that remain unbounded by row count (public-comment qualification, the dynamic 72-hour candidate range, broad held-job recovery, pending public-action submission selection and pending usage-reservation recovery lookup). Existing differential and write/storage evidence does not justify unsafe early caps or new indexes. SQLite VM steps and source plans are not D1 rows_read, production latency or billed-usage measurements. The incident record explicitly records the lack of current production usage attribution. Phase 2 account-wide reconciliation remains separate and blocked.

## Phase 2 — separate follow-on design, not part of this PR

Do not introduce a daily governor in this PR. First prove metering and query costs. Then create a separate design and candidate for:
- a concurrency-safe, idempotent daily reservation ledger;
- per-step cost estimation and actual settlement;
- UTC reset and interrupted-step recovery;
- adaptive allocation across 48 natural slots;
- accurate classification of unknown usage and account-wide unbound databases.

The Worker currently binds only one of the two databases included in the account-wide release verifier. A runtime-only counter for the bound DB is not an account-wide counter. Do not claim a 5m/100k allocation is safe until the second database's usage is accounted for.

## Final verification and release

- Run all exact-head Source CI, fast feedback, first-pass writing and offline CPU profile checks.
- Verify reproducible build and all exact-SHA release evidence.
- Preserve the strict below-11-ms Cron/per-step CPU rule and every existing release gate.
- No Cloudflare control-plane calls or D1/KV usage are permitted for engineering, diagnostics or tests; the normal controlled release process alone handles promotion.
- Do not merge or deploy if any exact-head check is pending, cancelled, missing or failed.
- Do not claim daily pacing is solved by metering alone. Phase 1 is complete only when measurements are durable and accurate; Phase 2 is required to actively allocate the daily budget.
