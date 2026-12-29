# Rusty D1 daily pacing — design

**Recorded:** 2026-12-29T20:52:32.040Z UTC  
**Source base:** `a0251e4b5fd3f81ce61e9dc6f7b58449afa17258` on `rusty-production-release-20261211`  
**Owner outcome:** Every natural heartbeat should complete all eligible work successfully with no avoidable holds, while Cloudflare Free resources are paced across 00:00–24:00 UTC. Genuine safety and external failure states remain truthful.

## Intent

Prevent another account-wide D1 daily row-read exhaustion by measuring actual D1 work, identifying wasteful query paths, and making the scheduler use the remaining daily capacity deliberately rather than discovering the hard provider ceiling mid-heartbeat.

## What the source currently does

- The production Worker has one D1 binding, `DB`, to `rusty-balls-v1-live` (database ID `7d3e71bd-77c5-4840-9e72-f38686a900b6`).
- The release reserve verifier sums usage across the account's databases and requires two known database IDs, including `beef045c-1d5a-416d-b76b-0468a1065167`. The Worker cannot directly observe the second database through its current binding.
- The three repository adapters use `.first()`, `.all()` and `.run()` in local wrappers. `.first()` currently discards D1 metadata; `.all()` returns only result rows from the wrapper; `.run()` returns the provider result but is not aggregated.
- The runtime has explicit fail-closed handling for Cloudflare's exact daily read/write exhaustion message, but no measured daily D1 rows-read/rows-written ledger or adaptive pacing controller.
- Workflow callbacks create a fresh runtime inside durable `step.do` callbacks. Any accounting design must survive durable step replay and must not lose already-completed steps' usage when a Workflow instance resumes.

## Approaches considered

1. **Meter at the D1 adapter boundary and carry usage in durable step results (chosen).** Wrap all D1 statements so `first`, `all`, and `run` expose actual metadata to one shared meter. Wrap durable step callbacks so their result stores a compact, validated usage summary; on replay, the saved summary is counted again without re-running D1. This provides per-step and per-heartbeat measurements without adding a telemetry request or an extra D1 query per statement. Add tests that emulate Cloudflare metadata and verify accounting across cached step replay.
2. **Fixed per-heartbeat D1 caps only.** Cheap to implement, but it cannot show which queries are expensive, cannot distinguish a cheap step from a scan-heavy one, and can strand capacity or still exceed the daily limit when workload varies. Rejected as the primary solution.
3. **Poll Cloudflare D1 Analytics from production or add extra telemetry calls.** Could provide account-wide totals but consumes additional Cloudflare requests and violates the current rule that engineering/diagnostics/reporting must not spend Rusty's live-work allowances. Rejected.

## Chosen design

### Phase 1 — exact local metering

- Add a small D1 metering adapter with a per-invocation counter for rows read, rows written, statement count, and unknown/missing metadata.
- Implement `.first()` using the metadata-bearing `.all()` operation inside the adapter, returning only the first row to existing callers. Preserve binding semantics and errors.
- Ensure `.all()` and `.run()` add only valid, non-negative safe-integer metadata. Missing or malformed metadata is marked unknown, never silently counted as zero.
- Include the meter in every D1 repository used by the production runtime. Ensure the test D1 adapter returns realistic `meta.rows_read` and `meta.rows_written` values.
- Wrap durable Workflow step callbacks so each completed step result carries a small versioned D1 usage summary. The wrapper must preserve the callback's original return value to all callers. Replayed steps must reuse and aggregate the stored summary, not count it twice and not execute the D1 callback again.
- Persist the heartbeat aggregate once through the existing final/failure reporting path, rather than writing a ledger row after every SQL statement. If a run ends before a durable summary can be written, classify usage as incomplete/unknown and do not infer a zero-cost heartbeat.
- Keep payloads content-free: only counts, step IDs/kinds, timestamps, status and schema version. No SQL text, bound values, post/comment text, credentials or user data.

### Phase 2 — safe daily pacing

- Use measured completed-step totals and durable reservations to calculate the remaining D1 budget against the remaining UTC day and remaining scheduled work slots.
- Prevent concurrent Profile A/Profile B work from each reserving the same remaining capacity. Reservation must be atomic/idempotent, keyed to UTC day and heartbeat/step identity, and recover safely after interrupted steps.
- Reconcile estimates with actual `meta.rows_read` / `meta.rows_written`. Unknown or incomplete usage is charged conservatively; do not release it just because a step result is unavailable.
- Keep the account-wide D1 Free hard ceilings at 5,000,000 rows read and 100,000 rows written. Do not upgrade, overrun, or use a paid fallback.
- **Account-wide limitation:** the Worker currently binds only the live Rusty database, while the release verifier checks two account databases. A runtime meter can directly measure only the bound database. Do not claim account-wide totals or allocate the second database's unknown usage to Rusty. Keep the existing account-wide release verifier authoritative. Before setting the runtime allocation to the full 5m/100k, establish from existing GitHub evidence that the second database and any other account databases have zero or explicitly allocated daily use. Until that is proven, the controller must use a documented bounded allocation and surface the unmeasured account-wide remainder as unknown—not silently spend it.
- Do not reserve an arbitrary emergency pool for Rusty. Any headroom excluded from Rusty's runtime allocation must have a named, evidenced account-wide consumer or be removed once evidence proves it is unnecessary. The controller should pace the allowed allocation across all 48 natural slots, not block whole lanes early.
- Optimise query scans only where source/SQLite `EXPLAIN QUERY PLAN` and representative offline fixtures prove the query reads less without changing results or public-action safety.

## Non-goals and safety constraints

- No Cloudflare calls or D1/KV reads/writes/migrations for engineering, diagnostics, tests, profiling or deployment preparation.
- No production D1 test, synthetic/manual heartbeat, manual Workflow trigger, public Moltbook action, challenge replay, Worker restart/pause, or automatic rollback.
- No increase to provider quotas, paid plan, paid fallback, model switch, secret change, Cron change, public-action limit change, or loosening of public readback/duplicate safeguards.
- Keep Gemma 4 26B as Rusty's default AI brain, £0 budget, Cloudflare Free only, public-only Moltbook behaviour, and all existing 50/day public comment/reply and three-per-heartbeat limits.
- Release only through the established controlled workflow after exact-SHA tests, reproducible build, offline proof, strict CPU and all existing safety gates pass. A failed gate means repair forward, not rollback.

## Acceptance

1. Every D1 statement executed by Rusty's Worker runtime is metered or explicitly marked unknown; no silent zero defaults.
2. `.first()` callers retain the same row/null contract and error behaviour.
3. Metered results match simulated Cloudflare metadata for reads and writes.
4. Durable step replay aggregates saved usage once, without re-executing D1 or double-counting.
5. Concurrency, interruption, UTC reset, duplicate step identity and incomplete metadata are covered by offline tests.
6. No extra Cloudflare request, no extra D1 query per SQL statement, no public action, and no change to production bindings or migration state is introduced by Phase 1.
7. Phase 2 does not consume capacity beyond its configured account-wide allocation; unknown external database usage cannot be treated as zero.
8. Existing full test suite and controlled release gates pass on the exact candidate SHA before any deployment.

## Decision

Proceed with Phase 1 metering and query-cost evidence first. Do not implement a full daily governor until the meter and the account-wide allocation boundary are proven. This is the shortest safe route to a controller that can genuinely protect the full day rather than merely moving the failure later.
