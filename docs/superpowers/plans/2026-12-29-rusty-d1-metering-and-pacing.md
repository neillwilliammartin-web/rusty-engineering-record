# Rusty D1 metering and daily-pacing foundation — implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Measure the D1 rows read and written by every genuine Rusty Workflow step, preserve those measurements through durable replay, and establish reliable offline evidence for reducing and pacing database work across the UTC day.

**Architecture:** A small adapter wraps the single production D1 binding and records provider metadata from `.all()`, `.run()`, and `.batch()`; `.first()` is implemented through the metadata-bearing `.all()` path while preserving its caller-facing result. A durable-step proxy stores a versioned, content-free usage summary alongside each step's result, then unwraps the original result for existing callers and aggregates the saved summary on replay. No extra Cloudflare request or D1 query is added per statement.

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
- Produce `createD1UsageMeter()`, returning `recordResult(result)`, `recordUnknown()`, `snapshot()`, and `reset()`.
- Produce `createMeteredD1Database(db, meter)`, preserving the D1 database interface used by Rusty.
- Snapshot fields: `version`, `rowsRead`, `rowsWritten`, `queryCount`, `unknownMetadataCount`, and `status` (`complete` or `unknown`).

- [ ] **Step 1: Write failing meter tests.** Cover valid metadata, zero metadata, missing fields, negative/fractional/unsafe values, and aggregation.
- [ ] **Step 2: Run RED.** `node --test tests/persistence/d1-usage-meter.test.js`. Expected: tests fail because the module does not exist.
- [ ] **Step 3: Write failing adapter tests.** Cover `.all()`, `.run()`, `.first()` with and without a column argument, null results, bind chaining, errors and batch results.
- [ ] **Step 4: Run RED.** Same targeted command. Expected: adapter tests fail for the missing implementation.
- [ ] **Step 5: Implement the smallest adapter.** `.first()` uses the metadata-bearing `.all()` method and returns the first row or selected column; `.all()` and `.run()` preserve provider result shape; `.batch()` records each result once. Mark metadata unknown when a statement throws or the provider omits/invalidates counters.
- [ ] **Step 6: Update the SQLite D1 test helper.** Add deterministic metadata for rows read/written and batch statements; keep the helper's existing result contract.
- [ ] **Step 7: Run targeted and full tests.** `node --test tests/persistence/d1-usage-meter.test.js`, then `npm test`. Expected: targeted tests green and full suite reports zero failures.
- [ ] **Step 8: Commit.** `feat: add exact D1 usage metering adapter`.

### Task 2: Integrate metering with the production D1 repositories

**Files:**
- Modify: `src/worker/runtime-factory.js`
- Modify: `src/persistence/d1-heartbeat-runtime.js`
- Modify: `src/persistence/d1-heartbeat-repository.js`
- Modify: `src/research/d1-research-repository.js`
- Modify: `src/research/d1-community-action-budget.js`
- Modify: `tests/persistence/d1-heartbeat-repository.test.js`
- Modify: `tests/research/d1-research-repository.test.js`
- Modify: `tests/research/d1-community-action-budget.test.js`
- Modify: `tests/worker/runtime-factory.test.js`

**Interfaces:**
- Runtime factory creates one meter and one metered DB wrapper for each runtime instance and passes that same wrapper to every D1 repository.
- Runtime exposes a read-only `getD1UsageSnapshot()` method; existing repository contracts and return values remain unchanged.

- [ ] **Step 1: Write failing integration tests** proving that a runtime's snapshot includes reads/writes from all three repository families and does not double-count shared wrapper calls.
- [ ] **Step 2: Run RED.** `node --test tests/worker/runtime-factory.test.js tests/persistence/d1-heartbeat-repository.test.js tests/research/d1-research-repository.test.js tests/research/d1-community-action-budget.test.js`. Expected: the new snapshot assertions fail.
- [ ] **Step 3: Integrate the single metered binding.** Do not wrap a repository independently or create multiple counters.
- [ ] **Step 4: Run targeted and full tests.** Expected: all new assertions pass and `npm test` has zero failures.
- [ ] **Step 5: Commit.** `feat: meter D1 usage across Rusty repositories`.

### Task 3: Preserve usage across durable Workflow step execution and replay

**Files:**
- Create: `src/worker/d1-metered-workflow-step.js`
- Create: `tests/worker/d1-metered-workflow-step.test.js`
- Modify: `src/worker/research-workflow-instance.js`
- Modify: `src/worker/research-workflow-entrypoint.js`
- Modify: `tests/worker/research-workflow-instance.test.js`
- Modify: `tests/worker/research-workflow-entrypoint.test.js`

**Interfaces:**
- `createD1MeteredWorkflowStep(step, meter)` proxies `step.do(...args)`, wraps only the callback's durable return value in a versioned internal envelope, and unwraps it before returning to existing callers.
- A replayed envelope contributes its saved usage summary exactly once to the current aggregate; the callback is not executed again.
- Failed callbacks preserve measured prior statements and mark the current step incomplete/unknown.
- The runtime receives a proxied environment whose `DB` binding is the metered adapter. Other environment bindings are forwarded unchanged.

- [ ] **Step 1: Write failing step-proxy tests.** Cover first execution, replay, zero-query steps, callback failure, malformed/legacy stored values, options and 2-argument/3-argument `step.do` signatures.
- [ ] **Step 2: Run RED.** `node --test tests/worker/d1-metered-workflow-step.test.js`. Expected: module-not-found or missing-contract failures.
- [ ] **Step 3: Implement the step proxy.** Preserve original return values and Cloudflare retry/timeout options; never expose internal envelope objects to business logic.
- [ ] **Step 4: Integrate once at the Workflow instance boundary.** All coordinator calls, final reporting and failure reporting use the same metered environment and step proxy.
- [ ] **Step 5: Add regression tests** showing a previously completed D1 step is replayed from its stored result and counted once, with no second D1 execution.
- [ ] **Step 6: Run targeted and full tests.** Expected: targeted tests and `npm test` pass with zero failures.
- [ ] **Step 7: Commit.** `feat: preserve D1 usage across durable Workflow steps`.

### Task 4: Offline D1 query-cost and account-allocation evidence

**Files:**
- Create: `docs/incidents/RUSTY-20261229-D1-DAILY-READ-EXHAUSTION.md`
- Modify: `tests/persistence/d1-heartbeat-repository.test.js`
- Modify: `tests/research/d1-research-repository.test.js`
- Modify: `tests/persistence/d1-heartbeat-runtime.test.js`
- Modify: `WORK-RESUME-STATE.md` (only the latest checkpoint section; append a timestamped entry)
- Modify: `CURRENT-STATUS.md` (prepend a concise timestamped current snapshot)

- [ ] **Step 1: Add representative offline SQLite fixtures** for the high-volume runtime/research record paths identified in the incident. Do not use production data or credentials.
- [ ] **Step 2: Record `EXPLAIN QUERY PLAN` evidence** for the exact bounded queries and assert expected indexes are used with no full-table sort where the index should satisfy ordering.
- [ ] **Step 3: Add tests** that reject accidental unbounded history scans on the hot paths while preserving exact results and ordering.
- [ ] **Step 4: Run targeted tests** for all modified D1 repositories and runtime.
- [ ] **Step 5: Run full suite.** `npm test`. Expected: zero failures.
- [ ] **Step 6: Commit.** `test: prove D1 heartbeat query scan bounds offline`.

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
